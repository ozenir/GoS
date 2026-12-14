#!/usr/bin/env node
/**
 * Verificador visual das aulas: abre cada etapa no navegador, como na apresentação,
 * e aponta o que o aluno veria errado no quadro:
 *   - rolagem: a etapa não cabe numa tela;
 *   - corte: texto de fórmula que passa da caixa dela (letras cortadas em cima ou embaixo);
 *   - sobreposição: linhas de uma derivação encostando uma na outra, rótulos de figura
 *     encavalados ou saindo da figura.
 *
 * Uso (com o sistema rodando — npm run build && npm start):
 *   node scripts/verificar-quadros.mjs                          # todas as aulas
 *   node scripts/verificar-quadros.mjs <id-da-aula> [<id> ...]  # só estas
 * Opções (variáveis de ambiente): QI_URL (padrão http://127.0.0.1:8787),
 *   QI_TEMAS (padrão "paper:hand,chalkboard:classic" — tema:fonte da matemática).
 * Precisa do Playwright com o Chromium (npm i -D playwright && npx playwright install chromium).
 * Sai com 1 se encontrou algum problema.
 */
const URL = process.env.QI_URL ?? "http://127.0.0.1:8787";
const TEMAS = (process.env.QI_TEMAS ?? "paper:hand,chalkboard:classic").split(",").map((t) => t.split(":"));

import { createRequire } from "node:module";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  try {
    ({ chromium } = createRequire(import.meta.url)("playwright")); // instalação global (NODE_PATH)
  } catch {
    console.error("Este verificador precisa do Playwright: npm i -D playwright && npx playwright install chromium");
    process.exit(2);
  }
}

const all = await (await fetch(`${URL}/api/lessons`)).json();
const ids = process.argv.slice(2);
const lessons = all.filter((l) => l.status === "ready" && (!ids.length || ids.includes(l.id)));

/** Roda dentro da página: problemas da etapa mostrada. */
function inspect() {
  const out = [];
  const main = document.querySelector("main");
  const board = main?.querySelector(".qi-board");
  if (!board) return ["quadro não encontrado"];
  const textRects = (root) => {
    const rects = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const b of r.getClientRects()) if (b.width > 0.5 && b.height > 0.5) rects.push(b);
    }
    return rects;
  };
  const snippet = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
  // 1. rolagem
  for (const el of main.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (/(auto|scroll)/.test(cs.overflowY) && el.clientHeight > 200 && el.scrollHeight > el.clientHeight + 4) {
      out.push(`rolagem: o quadro passa ${el.scrollHeight - el.clientHeight}px da tela`);
    }
  }
  // 2. corte nas fórmulas (a caixa delas corta na vertical)
  for (const box of board.querySelectorAll(".qi-display")) {
    const c = box.getBoundingClientRect();
    const katex = box.querySelector(".katex-html") ?? box;
    // altura real das letras: a do texto menos a folga da fonte (o "line-height" das letras do KaTeX)
    for (const r of textRects(katex)) {
      const pad = r.height * 0.18;
      if (r.top + pad < c.top - 0.5 || r.bottom - pad > c.bottom + 0.5) {
        out.push(`corte: fórmula "${snippet(box)}" sai ${Math.round(Math.max(c.top - r.top - pad, r.bottom - pad - c.bottom))}px da caixa`);
        break;
      }
    }
  }
  // 3a. linhas de derivação encostadas
  for (const grid of board.querySelectorAll("[data-der-math]")) {
    const next = grid.parentElement?.nextElementSibling?.querySelector?.("[data-der-math]");
    if (!next) continue;
    const a = textRects(grid), b = textRects(next);
    const ink = (r) => ({ left: r.left, right: r.right, top: r.top + r.height * 0.18, bottom: r.bottom - r.height * 0.18 });
    const hit = a.some((r1) => b.some((r2) => {
      const p = ink(r1), q = ink(r2);
      return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5;
    }));
    if (hit) out.push(`sobreposição: linhas "${snippet(grid)}" e "${snippet(next)}" se encostam`);
  }
  // 3b. rótulos de figuras
  for (const fig of board.querySelectorAll("figure")) {
    // a margem que o layout reserva para rótulos (no desenho, dentro da figura) pode "vazar" pela
    // borda da figura (margens colapsam); ela conta como parte da figura
    const r0 = fig.getBoundingClientRect();
    const inner = fig.firstElementChild ? getComputedStyle(fig.firstElementChild) : null;
    const f = { left: r0.left, right: r0.right, top: r0.top - (parseFloat(inner?.marginTop) || 0), bottom: r0.bottom + (parseFloat(inner?.marginBottom) || 0) };
    const labels = [...fig.querySelectorAll(".qi-lbl")].map((el) => ({ el, r: el.getBoundingClientRect() })).filter((x) => x.r.width > 0);
    for (const { el, r } of labels) {
      if (r.left < f.left - 2 || r.right > f.right + 2 || r.top < f.top - 2 || r.bottom > f.bottom + 2) out.push(`corte: rótulo "${snippet(el)}" sai da figura`);
    }
    // rótulo de ângulo (α, 60°...) precisa ficar dentro da abertura do ângulo
    for (const { el, r } of labels) {
      const w = el.dataset.wedge?.split(",").map(Number);
      if (!w || w.length !== 5 || w[4] < 0.6) continue; // ângulo estreito: o rótulo pode ficar ao lado
      const b = el.parentElement.getBoundingClientRect();
      const vx = b.left + (w[0] / 100) * b.width, vy = b.top + (w[1] / 100) * b.height;
      let t = Math.atan2((r.top + r.bottom) / 2 - vy, (r.left + r.right) / 2 - vx) - w[3];
      while (t < 0) t += 2 * Math.PI;
      while (t >= 2 * Math.PI) t -= 2 * Math.PI;
      if (t > w[4] + 0.05 && 2 * Math.PI - t > 0.05) out.push(`posição: rótulo de ângulo "${snippet(el)}" fora da abertura do ângulo`);
    }
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      const p = labels[i].r, q = labels[j].r;
      const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
      if (w > 2 && h > 2) out.push(`sobreposição: rótulos "${snippet(labels[i].el)}" e "${snippet(labels[j].el)}"`);
    }
  }
  return [...new Set(out)];
}

const browser = await chromium.launch();
let total = 0;
for (const [theme, math] of TEMAS) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([t, m]) => {
    const k = "qi:present";
    const prev = JSON.parse(localStorage.getItem(k) || "{}");
    localStorage.setItem(k, JSON.stringify({ ...prev, theme: t, math: m }));
  }, [theme, math]);
  const page = await ctx.newPage();
  for (const l of lessons) {
    await page.goto(`${URL}/aulas/${l.id}`);
    await page.waitForSelector("main .qi-board");
    await page.waitForTimeout(800);
    for (let i = 1; i <= l.stepCount; i++) {
      await page.keyboard.press("a");
      await page.waitForTimeout(450);
      for (const p of await page.evaluate(inspect)) {
        total++;
        console.log(`[${theme}/${math}] ${l.id} · etapa ${i}: ${p}`);
      }
      if (i < l.stepCount) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(350); }
    }
  }
  await ctx.close();
}
await browser.close();
console.log(total ? `\n${total} problema(s) em ${lessons.length} aula(s).` : `Nenhum problema em ${lessons.length} aula(s).`);
process.exit(total ? 1 : 0);
