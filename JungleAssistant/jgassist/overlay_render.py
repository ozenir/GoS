"""Desenha o painel por cima do jogo como uma imagem (Pillow).

Tudo é desenhado em 2x e reduzido no fim: bordas arredondadas, emblemas e textos ficam
lisos em qualquer escala. Ícones de itens e campeões vêm de `Assets` (Data Dragon);
enquanto não chegam, aparece um marcador com as iniciais.
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFont

SS = 2                      # super-amostragem
KEY = (1, 1, 1)             # cor que vira transparente na janela (cantos)

BG = (13, 15, 20)
CARD = (21, 25, 33)
CARD_HI = (28, 33, 44)
LINE = (38, 44, 58)
TEXT = (233, 236, 242)
MUTED = (125, 133, 151)
DIM = (86, 93, 110)
ACCENT = (61, 220, 151)
GOLD = (200, 170, 110)
GOLD_DK = (120, 98, 58)

GRADE_COLORS = [(61, 220, 151), (91, 209, 201), (245, 176, 65), (255, 107, 107)]
TIP_COLORS = {
    "antiheal": (255, 107, 107), "magic_heavy": (122, 162, 255), "physical_heavy": (245, 176, 65),
    "tanks": (160, 170, 186), "shields": (91, 192, 240), "suppression": (195, 139, 255),
    "assassins": (255, 138, 92), "auto_attack": (240, 200, 90), "stealth": (61, 220, 151),
}
TIER_COLORS = {
    "IRON": ((122, 106, 98), (70, 60, 56)), "BRONZE": ((191, 128, 92), (110, 66, 44)),
    "SILVER": ((178, 192, 204), (100, 112, 124)), "GOLD": ((236, 190, 92), (150, 104, 36)),
    "PLATINUM": ((84, 200, 186), (30, 110, 104)), "EMERALD": ((64, 214, 128), (20, 120, 70)),
    "DIAMOND": ((132, 160, 255), (66, 80, 190)), "MASTER": ((196, 110, 240), (110, 46, 160)),
    "GRANDMASTER": ((240, 96, 84), (150, 36, 36)), "CHALLENGER": ((250, 214, 120), (70, 150, 210)),
}
TIER_LETTER = {"IRON": "F", "BRONZE": "B", "SILVER": "P", "GOLD": "O", "PLATINUM": "PL", "EMERALD": "E",
               "DIAMOND": "D", "MASTER": "M", "GRANDMASTER": "GM", "CHALLENGER": "C"}

# Exemplo para o botão "Mostrar prévia" (fora da partida).
PREVIEW = {
    "clock": "14:32",
    "builds": [
        {"situation": "antiheal", "title": "Anticura",
         "reason": [{"id": "Soraka", "name": "Soraka"}, {"id": "Aatrox", "name": "Aatrox"}],
         "items": [{"id": 3033, "name": "Lembrete Mortal", "cost": 3000},
                   {"id": 3123, "name": "Chamado do Carrasco", "cost": 800}]},
        {"situation": "tanks", "title": "Tanques",
         "reason": [{"id": "Malphite", "name": "Malphite"}, {"id": "Ornn", "name": "Ornn"}],
         "items": [{"id": 3036, "name": "Lembranças do Lorde Dominik", "cost": 3000},
                   {"id": 3071, "name": "Cutelo Negro", "cost": 3000}]},
    ],
    "rank": [
        {"champion": "Zed", "champion_id": "Zed", "role": "mid", "tier": "DIAMOND", "text": "Diamante 2",
         "wr": 0.6, "games": 140},
        {"champion": "Darius", "champion_id": "Darius", "role": "top", "tier": "EMERALD", "text": "Esmeralda 3",
         "wr": 0.55, "games": 22},
        {"champion": "Lee Sin", "champion_id": "LeeSin", "role": "jungler", "tier": "PLATINUM",
         "text": "Platina 1", "wr": 0.47, "games": 58},
        {"champion": "Caitlyn", "champion_id": "Caitlyn", "role": "atirador", "tier": "GOLD", "text": "Ouro 2",
         "wr": 0.51, "games": 201},
        {"champion": "Lux", "champion_id": "Lux", "role": "suporte", "tier": None, "text": "", "wr": None,
         "games": 0},
    ],
    "rank_avg": "média Esmeralda 4 · nós Platina 2",
    "economy": {"gpm": 392, "grade": 1, "grade_text": "bom", "cuts": [420, 370, 320],
                "compare": "+600 em itens vs Lee Sin",
                "first_item": {"id": 3071, "name": "Cutelo Negro", "time": "9:42", "grade": 1, "grade_text": "bom"}},
    "jungler": {"champion": "Lee Sin", "champion_id": "LeeSin",
                "text": "Visto no rio de baixo, perto do mid, há 12 segundos. Nível 7, você 7."},
}


def trim(data: dict, cfg: dict) -> dict:
    """Aplica as escolhas do usuário (quantas dicas de build mostrar)."""
    data = dict(data)
    data["builds"] = list(data.get("builds") or [])[: int(cfg.get("max_builds", 2))]
    return data


def has_content(data: dict, cfg: dict) -> bool:
    eco = data.get("economy") or {}
    return any((
        cfg.get("show_builds", True) and data.get("builds"),
        cfg.get("show_rank", True) and data.get("rank"),
        cfg.get("show_economy", True) and (eco.get("gpm") is not None or eco.get("first_item")),
        cfg.get("show_jungler", True) and (data.get("jungler") or {}).get("text"),
    ))


# --------------------------------------------------------------------------- fontes
_FONT_CACHE: dict = {}
if sys.platform == "win32":
    _FONT_DIR = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts")
    _FONTS = {"regular": ["segoeui.ttf"], "semibold": ["seguisb.ttf", "segoeuib.ttf"],
              "bold": ["segoeuib.ttf"]}
else:
    _FONT_DIR = ""
    _FONTS = {
        "regular": ["/usr/share/fonts/opentype/inter/Inter-Regular.otf",
                    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],
        "semibold": ["/usr/share/fonts/opentype/inter/Inter-SemiBold.otf",
                     "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
        "bold": ["/usr/share/fonts/opentype/inter/Inter-Bold.otf",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
    }


def font(size: float, weight: str = "regular"):
    px = max(6, int(round(size)))
    key = (px, weight)
    if key in _FONT_CACHE:
        return _FONT_CACHE[key]
    f = None
    for name in _FONTS.get(weight, []) + _FONTS["regular"]:
        path = os.path.join(_FONT_DIR, name) if _FONT_DIR else name
        try:
            f = ImageFont.truetype(path, px)
            break
        except OSError:
            continue
    if f is None:
        try:
            f = ImageFont.load_default(px)
        except TypeError:
            f = ImageFont.load_default()
    _FONT_CACHE[key] = f
    return f


# --------------------------------------------------------------------------- peças
def rounded_icon(img, size: int, radius: int, circle: bool = False):
    """Ícone redimensionado com cantos arredondados (ou redondo)."""
    icon = img.convert("RGBA").resize((size, size), Image.LANCZOS)
    if circle:
        # Ícones de campeão têm borda: corta um pouco para o círculo ficar limpo.
        crop = int(size * 0.08)
        icon = img.convert("RGBA").resize((size + 2 * crop, size + 2 * crop), Image.LANCZOS).crop(
            (crop, crop, crop + size, crop + size))
    mask = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(mask)
    if circle:
        d.ellipse((0, 0, size - 1, size - 1), fill=255)
    else:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(icon, (0, 0), mask)
    return out


def placeholder(size: int, text: str, radius: int, circle: bool = False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    box = (0, 0, size - 1, size - 1)
    if circle:
        d.ellipse(box, fill=CARD_HI, outline=LINE, width=max(1, size // 24))
    else:
        d.rounded_rectangle(box, radius=radius, fill=CARD_HI, outline=LINE, width=max(1, size // 24))
    initials = "".join(w[0] for w in (text or "?").split()[:2]).upper() or "?"
    f = font(size * 0.36, "bold")
    d.text((size / 2, size / 2), initials, font=f, fill=MUTED, anchor="mm")
    return img


def rank_badge(tier: str | None, size: int):
    """Emblema de elo desenhado (cores do elo). Sem elo: emblema cinza com traço."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    light, dark = TIER_COLORS.get(tier or "", ((90, 96, 110), (50, 54, 64)))
    s = size
    shield = [(s * .5, s * .02), (s * .92, s * .2), (s * .86, s * .66), (s * .5, s * .98),
              (s * .14, s * .66), (s * .08, s * .2)]
    d.polygon(shield, fill=dark)
    inner = [(s * .5, s * .1), (s * .82, s * .25), (s * .77, s * .62), (s * .5, s * .88),
             (s * .23, s * .62), (s * .18, s * .25)]
    # Degradê de cima (claro) para baixo (escuro) dentro do escudo.
    grad = Image.new("RGBA", (size, size))
    gd = ImageDraw.Draw(grad)
    for y in range(size):
        t = y / max(1, size - 1)
        col = tuple(int(light[i] * (1 - t) + dark[i] * t) for i in range(3)) + (255,)
        gd.line([(0, y), (size, y)], fill=col)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).polygon(inner, fill=255)
    img.paste(grad, (0, 0), mask)
    d.line(shield + [shield[0]], fill=light, width=max(1, size // 16), joint="curve")
    letter = TIER_LETTER.get(tier or "", "–")
    f = font(s * (0.36 if len(letter) == 1 else 0.28), "bold")
    d.text((s * .5, s * .48), letter, font=f, fill=(255, 255, 255), anchor="mm")
    return img


def chip(d, x, y, text, color, size, pad=6, filled=False):
    """Selo com texto. Devolve a largura."""
    f = font(size, "bold")
    w = d.textlength(text, font=f) + pad * 2
    h = size * 1.75
    bg = tuple(int(c * 0.22 + b * 0.78) for c, b in zip(color, CARD)) if not filled else color
    d.rounded_rectangle((x, y, x + w, y + h), radius=h / 2, fill=bg)
    d.text((x + w / 2, y + h / 2), text, font=f, fill=color if not filled else BG, anchor="mm")
    return w


def wrap(d, text, f, width) -> list[str]:
    words, lines, cur = (text or "").split(), [], ""
    for w in words:
        test = f"{cur} {w}".strip()
        if d.textlength(test, font=f) <= width or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def ellipsize(d, text, f, width) -> str:
    if d.textlength(text, font=f) <= width:
        return text
    while text and d.textlength(text + "…", font=f) > width:
        text = text[:-1]
    return text + "…"


# --------------------------------------------------------------------------- painel
class _Canvas:
    """Desenha numa imagem alta e corta no fim (a altura depende do conteúdo)."""

    def __init__(self, width, scale):
        self.k = scale * SS
        self.w = int(width * self.k)
        self.img = Image.new("RGBA", (self.w, int(1400 * self.k)), BG + (255,))
        self.d = ImageDraw.Draw(self.img)
        self.y = 0.0

    def u(self, v):            # unidades de desenho -> pixels
        return v * self.k


def _icon(assets, kind, key, name, size, radius, circle=False):
    img = None
    if assets is not None and key:
        img = assets.item(key) if kind == "item" else assets.champion(key)
    if img is None:
        return placeholder(size, name or str(key), radius, circle)
    return rounded_icon(img, size, radius, circle)


def render(data: dict, assets=None, scale: float = 1.0, cfg: dict | None = None):
    cfg = cfg or {}
    c = _Canvas(300, scale)
    u, d = c.u, c.d
    pad = u(12)
    inner_w = c.w - 2 * pad

    # Cabeçalho
    c.y = u(10)
    logo = u(18)
    d.ellipse((pad, c.y, pad + logo, c.y + logo), fill=ACCENT)
    d.text((pad + logo / 2, c.y + logo / 2), "JG", font=font(u(7.5), "bold"), fill=BG, anchor="mm")
    d.text((pad + logo + u(7), c.y + logo / 2), "ASSISTENTE DE JUNGLE", font=font(u(9), "bold"),
           fill=MUTED, anchor="lm")
    if data.get("clock"):
        d.text((c.w - pad, c.y + logo / 2), data["clock"], font=font(u(11), "semibold"), fill=TEXT, anchor="rm")
    c.y += logo + u(8)

    def section(title, right=""):
        d.line((pad, c.y, c.w - pad, c.y), fill=LINE, width=max(1, int(u(1))))
        c.y += u(9)
        d.rounded_rectangle((pad, c.y + u(1), pad + u(3), c.y + u(11)), radius=u(1.5), fill=ACCENT)
        d.text((pad + u(8), c.y + u(6)), title, font=font(u(9.5), "bold"), fill=TEXT, anchor="lm")
        if right:
            d.text((c.w - pad, c.y + u(6)), right, font=font(u(8.5), "semibold"), fill=MUTED, anchor="rm")
        c.y += u(18)

    # ---------------- Build
    builds = data.get("builds") or []
    if cfg.get("show_builds", True) and builds:
        section("BUILD SUGERIDA", "contra a composição deles")
        for tip in builds[:3]:
            color = TIP_COLORS.get(tip.get("situation"), GOLD)
            x = pad
            x += chip(d, x, c.y, tip["title"].upper(), color, u(8), pad=u(6))
            reasons = tip.get("reason") or []
            if reasons:
                x += u(7)
                d.text((x, c.y + u(7)), "vs", font=font(u(8.5), "semibold"), fill=DIM, anchor="lm")
                x += u(14)
                rs = int(u(15))
                for r in reasons[:4]:
                    ic = _icon(assets, "champion", r.get("id"), r.get("name"), rs, 0, circle=True)
                    c.img.alpha_composite(ic, (int(x), int(c.y + u(7) - rs / 2)))
                    x += rs + u(3)
            c.y += u(20)
            items = tip.get("items") or []
            size = int(u(34))
            x = pad
            for it in items[:3]:
                ic = _icon(assets, "item", it.get("id"), it.get("name"), size, int(u(5)))
                d.rounded_rectangle((x - u(1.5), c.y - u(1.5), x + size + u(1.5), c.y + size + u(1.5)),
                                    radius=u(6), outline=GOLD_DK, width=max(1, int(u(1.2))))
                c.img.alpha_composite(ic, (int(x), int(c.y)))
                cost = it.get("cost")
                if cost:
                    t = str(cost)
                    f = font(u(8), "bold")
                    tw = d.textlength(t, font=f) + u(6)
                    bx = x + size / 2 - tw / 2
                    d.rounded_rectangle((bx, c.y + size - u(6), bx + tw, c.y + size + u(6)), radius=u(4),
                                        fill=BG, outline=GOLD_DK, width=max(1, int(u(1))))
                    d.text((x + size / 2, c.y + size), t, font=f, fill=GOLD, anchor="mm")
                x += size + u(9)
            if items:
                tx = x + u(2)
                avail = c.w - pad - tx
                name = ellipsize(d, items[0].get("name", ""), font(u(11), "semibold"), avail)
                d.text((tx, c.y + u(10)), name, font=font(u(11), "semibold"), fill=TEXT, anchor="lm")
                if len(items) > 1:
                    alt = ellipsize(d, "ou " + items[1].get("name", ""), font(u(9)), avail)
                    d.text((tx, c.y + u(25)), alt, font=font(u(9)), fill=MUTED, anchor="lm")
            c.y += size + u(14)

    # ---------------- Elo
    ranks = data.get("rank") or []
    if cfg.get("show_rank", True) and ranks:
        section("ELO DOS INIMIGOS", data.get("rank_avg", ""))
        row_h = u(30)
        best = ranks[0] if ranks and ranks[0].get("tier") else None
        for r in ranks[:5]:
            top = r is best
            if top:
                light = TIER_COLORS.get(r["tier"], (GOLD, GOLD))[0]
                hi = tuple(int(light[i] * 0.14 + CARD[i] * 0.86) for i in range(3))
                d.rounded_rectangle((pad - u(4), c.y - u(2), c.w - pad + u(4), c.y + row_h - u(2)),
                                    radius=u(6), fill=hi)
            size = int(u(24))
            ic = _icon(assets, "champion", r.get("champion_id"), r.get("champion"), size, int(u(5)))
            c.img.alpha_composite(ic, (int(pad), int(c.y + (row_h - u(4) - size) / 2)))
            nx = pad + size + u(8)
            mid = c.y + (row_h - u(4)) / 2
            d.text((nx, mid - u(6)), ellipsize(d, r.get("champion", ""), font(u(11), "semibold"), u(100)),
                   font=font(u(11), "semibold"), fill=TEXT, anchor="lm")
            role = (r.get("role") or "").upper()
            d.text((nx, mid + u(7)), role + ("  ·  MAIOR ELO" if top else ""), font=font(u(7.5), "bold"),
                   fill=TIER_COLORS[r["tier"]][0] if top else DIM, anchor="lm")
            # Direita: emblema + elo + vitórias
            bs = int(u(22))
            right = c.w - pad
            wr = r.get("wr")
            if r.get("tier"):
                light = TIER_COLORS.get(r["tier"], ((200, 200, 200), 0))[0]
                d.text((right, mid - u(6)), r.get("text", ""), font=font(u(10.5), "bold"), fill=light, anchor="rm")
                if wr is not None:
                    wcol = ACCENT if wr >= 0.55 else (255, 107, 107) if wr < 0.48 else MUTED
                    t1 = f"{int(round(wr * 100))}%"
                    t2 = f" · {r.get('games', 0)} jogos"
                    f = font(u(8.5), "semibold")
                    w2 = d.textlength(t2, font=f)
                    d.text((right, mid + u(7)), t2, font=f, fill=DIM, anchor="rm")
                    d.text((right - w2, mid + u(7)), t1, font=f, fill=wcol, anchor="rm")
                tw = max(d.textlength(r.get("text", ""), font=font(u(10.5), "bold")), u(60))
            else:
                d.text((right, mid), "Sem elo", font=font(u(10), "semibold"), fill=DIM, anchor="rm")
                tw = d.textlength("Sem elo", font=font(u(10), "semibold"))
            badge = rank_badge(r.get("tier"), bs)
            c.img.alpha_composite(badge, (int(right - tw - u(8) - bs), int(mid - bs / 2)))
            c.y += row_h
        c.y += u(4)

    # ---------------- Economia
    eco = data.get("economy") or {}
    if cfg.get("show_economy", True) and (eco.get("gpm") is not None or eco.get("first_item")):
        section("ECONOMIA", eco.get("compare", ""))
        if eco.get("gpm") is not None:
            g = eco.get("grade", 3)
            col = GRADE_COLORS[min(g, 3)]
            num = str(eco["gpm"])
            fbig = font(u(22), "bold")
            d.text((pad, c.y + u(12)), num, font=fbig, fill=TEXT, anchor="lm")
            nw = d.textlength(num, font=fbig)
            d.text((pad + nw + u(5), c.y + u(15)), "ouro/min", font=font(u(9), "semibold"), fill=MUTED,
                   anchor="lm")
            label = eco.get("grade_text", "").upper()
            fw = d.textlength(label, font=font(u(8), "bold")) + u(12)
            chip(d, c.w - pad - fw, c.y + u(5), label, col, u(8), pad=u(6))
            c.y += u(28)
            # Barra com marcas nas faixas (na média, bom, excelente).
            cuts = eco.get("cuts") or [420, 370, 320]
            top_v = cuts[0] * 1.2
            bh = u(6)
            d.rounded_rectangle((pad, c.y, c.w - pad, c.y + bh), radius=bh / 2, fill=CARD_HI)
            frac = max(0.03, min(1.0, eco["gpm"] / top_v))
            d.rounded_rectangle((pad, c.y, pad + inner_w * frac, c.y + bh), radius=bh / 2, fill=col)
            for cut in cuts:
                mx = pad + inner_w * cut / top_v
                d.line((mx, c.y - u(2), mx, c.y + bh + u(2)), fill=BG, width=max(1, int(u(2))))
            c.y += bh + u(4)
            for cut, name in zip(cuts[::-1], ("média", "bom", "excelente")):
                mx = pad + inner_w * cut / top_v
                d.text((mx, c.y + u(5)), f"{cut}", font=font(u(7.5), "semibold"), fill=DIM, anchor="mm")
            c.y += u(14)
        fi = eco.get("first_item")
        if fi:
            size = int(u(28))
            ic = _icon(assets, "item", fi.get("id"), fi.get("name"), size, int(u(5)))
            d.rounded_rectangle((pad - u(1.5), c.y - u(1.5), pad + size + u(1.5), c.y + size + u(1.5)),
                                radius=u(6), outline=GOLD_DK, width=max(1, int(u(1.2))))
            c.img.alpha_composite(ic, (int(pad), int(c.y)))
            tx = pad + size + u(9)
            d.text((tx, c.y + u(8)), "1º ITEM", font=font(u(7.5), "bold"), fill=DIM, anchor="lm")
            label = fi.get("grade_text", "").upper()
            if label:
                fw = d.textlength(label, font=font(u(8), "bold")) + u(12)
                chip(d, c.w - pad - fw, c.y + u(7), label, GRADE_COLORS[min(fi.get("grade", 3), 3)], u(8),
                     pad=u(6))
            else:
                fw = 0
            line = f"{fi.get('name', '')}  ·  {fi['time']}" if fi.get("time") else fi.get("name", "")
            d.text((tx, c.y + u(21)), ellipsize(d, line, font(u(10.5), "semibold"), c.w - pad - tx - fw - u(6)),
                   font=font(u(10.5), "semibold"), fill=TEXT, anchor="lm")
            c.y += size + u(10)
        elif eco.get("gpm") is not None:
            d.text((pad, c.y + u(6)), "1º item ainda não fechado", font=font(u(9)), fill=DIM, anchor="lm")
            c.y += u(16)

    # ---------------- Jungler
    jg = data.get("jungler") or {}
    if cfg.get("show_jungler", True) and jg.get("text"):
        section("JUNGLER INIMIGO")
        size = int(u(32))
        ic = _icon(assets, "champion", jg.get("champion_id"), jg.get("champion"), size, 0, circle=True)
        c.img.alpha_composite(ic, (int(pad), int(c.y)))
        d.ellipse((pad - u(1), c.y - u(1), pad + size + u(1), c.y + size + u(1)), outline=(255, 107, 107),
                  width=max(1, int(u(1.5))))
        tx = pad + size + u(10)
        d.text((tx, c.y + u(7)), jg.get("champion", ""), font=font(u(11), "semibold"), fill=TEXT, anchor="lm")
        lines = wrap(d, jg["text"], font(u(9.5)), c.w - pad - tx)
        ty = c.y + u(20)
        for ln in lines[:3]:
            d.text((tx, ty), ln, font=font(u(9.5)), fill=MUTED, anchor="lm")
            ty += u(13)
        c.y = max(c.y + size, ty) + u(6)

    # Corta na altura certa e arredonda os cantos (fora deles fica a cor-chave transparente).
    height = int(c.y + u(6))
    content = c.img.crop((0, 0, c.w, height))
    mask = Image.new("L", (c.w, height), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, c.w - 1, height - 1), radius=u(12), fill=255)
    out = Image.new("RGBA", (c.w, height), KEY + (255,))
    out.paste(content, (0, 0), mask)
    ImageDraw.Draw(out).rounded_rectangle((0, 0, c.w - 1, height - 1), radius=u(12), outline=LINE,
                                          width=max(1, int(u(1))))
    return out.resize((max(1, c.w // SS), max(1, height // SS)), Image.LANCZOS)
