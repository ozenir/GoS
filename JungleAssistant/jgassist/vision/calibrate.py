"""Calibração da visão: onde fica o minimapa na tela e o tamanho dos ícones.

Três jeitos:
  - automático: acha o quadrado do minimapa no canto de baixo à direita (também por voz);
  - clicando nos dois cantos do minimapa numa janela;
  - digitando as coordenadas.

    python -m jgassist.vision.calibrate            (captura em 8 s e abre a janela de clique)
    python -m jgassist.vision.calibrate --auto
    python -m jgassist.vision.calibrate --image print.png

Use o jogo em modo "Sem bordas", dentro de uma partida (a ferramenta de prática serve).
"""

import argparse
import os
import sys
import time

import cv2
import numpy as np

from ..config import load_config, save_user_config
from ..live_client import LiveClient
from ..state import GameState
from .icons import icon_path
from .minimap import MinimapDetector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONFIG = os.path.join(ROOT, "config.json")
CACHE = os.path.join(ROOT, "cache")


def capture_screen(monitor_index: int = 1):
    import mss

    with _mss_factory(mss)() as sct:
        mon = sct.monitors[min(monitor_index, len(sct.monitors) - 1)]
        img = cv2.cvtColor(np.array(sct.grab(mon)), cv2.COLOR_BGRA2BGR)
    return img, (mon["left"], mon["top"])


# ----------------------------------------------------------------------------
# Achar o minimapa sozinho
# ----------------------------------------------------------------------------
def auto_find_minimap(img, max_margin: int = 40, step: int = 2):
    """Procura o quadrado do minimapa encostado no canto de baixo à direita.

    Testa vários tamanhos e margens e escolhe o quadrado cujas bordas de cima e da
    esquerda são linhas retas e fortes. Retorna ((x, y, lado), nota) ou (None, 0).
    """
    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    gy = np.abs(cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3))
    gx = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3))
    row_cum = np.concatenate([np.zeros((h, 1), np.float32), np.cumsum(gy, axis=1)], axis=1)
    col_cum = np.concatenate([np.zeros((1, w), np.float32), np.cumsum(gx, axis=0)], axis=0)

    sizes = np.arange(int(h * 0.12), int(h * 0.55), step)
    best = (None, 0.0)
    for r in range(0, max_margin + 1, step):
        for b in range(0, max_margin + 1, step):
            left = w - r - sizes
            top = h - b - sizes
            ok = (left > 0) & (top > 0)
            if not ok.any():
                continue
            s, lft, tp = sizes[ok], left[ok], top[ok]
            top_edge = (row_cum[tp, lft + s] - row_cum[tp, lft]) / s
            left_edge = (col_cum[tp + s, lft] - col_cum[tp, lft]) / s
            # Bordas de baixo e da direita (podem não existir se o minimapa encosta na tela).
            bi = np.minimum(tp + s, h - 1)
            ri = np.minimum(lft + s, w - 1)
            bottom_edge = (row_cum[bi, lft + s] - row_cum[bi, lft]) / s
            right_edge = (col_cum[tp + s, ri] - col_cum[tp, ri]) / s
            score = np.minimum(top_edge, left_edge) + 0.5 * np.minimum(bottom_edge, right_edge)
            i = int(np.argmax(score))
            if score[i] > best[1]:
                best = ((int(lft[i]), int(tp[i]), int(s[i])), float(score[i]))
    if best[0] is None or best[1] < 20:
        return None, best[1]
    return best


# ----------------------------------------------------------------------------
# Clique nos cantos
# ----------------------------------------------------------------------------
def pick_rect_gui(img, master=None):
    """Janela onde você clica nos dois cantos do minimapa. Retorna (x, y, w, h) na imagem."""
    import tkinter as tk

    from PIL import Image, ImageTk

    h, w = img.shape[:2]
    x0, y0 = w // 2, h // 2                      # mostra só o quarto de baixo à direita
    crop = img[y0:, x0:]
    scale = min(1.0, 900 / crop.shape[1], 700 / crop.shape[0])
    shown = cv2.resize(crop, (int(crop.shape[1] * scale), int(crop.shape[0] * scale)))
    rgb = cv2.cvtColor(shown, cv2.COLOR_BGR2RGB)

    win = tk.Toplevel(master) if master is not None else tk.Tk()
    win.title("Calibração: clique no canto de CIMA-ESQUERDA e depois no de BAIXO-DIREITA do minimapa")
    photo = ImageTk.PhotoImage(Image.fromarray(rgb), master=win)
    canvas = tk.Canvas(win, width=photo.width(), height=photo.height())
    canvas.pack()
    canvas.create_image(0, 0, image=photo, anchor="nw")
    info = tk.Label(win, text="1º clique: canto de cima à esquerda do minimapa")
    info.pack()
    clicks, result = [], {}

    def on_click(ev):
        if len(clicks) >= 2:
            return
        clicks.append((ev.x, ev.y))
        if len(clicks) == 1:
            info.config(text="2º clique: canto de baixo à direita do minimapa")
        else:
            (ax, ay), (bx, by) = clicks
            canvas.create_rectangle(ax, ay, bx, by, outline="yellow", width=2)
            info.config(text="Enter = salvar | Esc = refazer")

    def on_enter(_):
        if len(clicks) == 2:
            (ax, ay), (bx, by) = clicks
            left, top = min(ax, bx) / scale + x0, min(ay, by) / scale + y0
            right, bottom = max(ax, bx) / scale + x0, max(ay, by) / scale + y0
            result["rect"] = (int(left), int(top), int(right - left), int(bottom - top))
            win.destroy()

    def on_esc(_):
        clicks.clear()
        canvas.delete("all")
        canvas.create_image(0, 0, image=photo, anchor="nw")
        info.config(text="1º clique: canto de cima à esquerda do minimapa")

    canvas.bind("<Button-1>", on_click)
    win.bind("<Return>", on_enter)
    win.bind("<Escape>", on_esc)
    win.focus_force()
    if master is None:
        win.mainloop()
    else:
        win.grab_set()
        master.wait_window(win)
    return result.get("rect")


def pick_rect_text(img):
    h, w = img.shape[:2]
    print(f"Sua tela tem {w}x{h}. Informe o minimapa em pixels.")
    return tuple(int(input(f"  {k}: ")) for k in ("esquerda", "topo", "largura", "altura"))


# ----------------------------------------------------------------------------
# Tamanho dos ícones e gravação
# ----------------------------------------------------------------------------
def detect_scale(minimap, cfg, cache_dir=CACHE):
    """Usa os 10 campeões da partida (aliados sempre aparecem) para achar o tamanho do ícone.

    Retorna (ratio ou None, detecções, mensagem).
    """
    data = LiveClient(cfg["live_client_url"]).fetch()
    if data is None:
        return None, {}, "partida não encontrada; tamanho dos ícones mantido"
    st = GameState()
    st.update(data)
    det = MinimapDetector(cfg["vision"]["icon_ratio"], cfg["vision"]["match_threshold"], False)
    for p in st.players:
        path = icon_path(cache_dir, p.champion_id)
        icon = cv2.imread(path) if path else None
        if icon is not None:
            det.add_champion(f"{p.champion} ({'aliado' if p.team == st.my_team else 'inimigo'})", icon, "ally")
    if not det.sources:
        return None, {}, "não consegui baixar os ícones dos campeões"
    ratio, score = det.auto_scale(minimap)
    det.icon_ratio = ratio
    found = det.detect(minimap)
    return ratio, found, f"ícones com {ratio:.3f} da largura do minimapa, {len(found)} campeões encontrados"


def calibrate_with_rect(img, offset, rect, cfg, config_path=CONFIG, cache_dir=CACHE, require_found=False):
    """Salva o minimapa escolhido, ajusta o tamanho dos ícones e gera a imagem de conferência.

    require_found: na calibração automática, se a partida e os ícones estão disponíveis mas
    nenhum campeão aparece no recorte, o recorte está errado (ou não dá para conferir, fora
    da partida): não salva e devolve None.
    """
    x, y, w, h = rect
    side = int(min(w, h))
    minimap = img[y:y + side, x:x + side]
    screen_rect = [int(x + offset[0]), int(y + offset[1]), side, side]
    ratio, found, message = detect_scale(minimap, cfg, cache_dir)
    if require_found and not found:
        why = "nenhum campeão nele" if ratio is not None else message
        print(f"[visão] Calibração automática recusada para {screen_rect}: {why}.")
        return None

    updates = {"vision": {"minimap_rect": screen_rect}}
    if ratio:
        updates["vision"]["icon_ratio"] = ratio
    save_user_config(config_path, updates)
    cfg["vision"]["minimap_rect"] = screen_rect
    if ratio:
        cfg["vision"]["icon_ratio"] = ratio

    out = minimap.copy()
    for name, d in found.items():
        cx, cy = int(d.nx * side), int(d.ny * side)
        cv2.circle(out, (cx, cy), max(6, int((ratio or 0.085) * side / 2)), (0, 255, 255), 1)
        cv2.putText(out, name.split(" ")[0][:8], (cx - 12, cy - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.35,
                    (0, 255, 255), 1)
    os.makedirs(cache_dir, exist_ok=True)
    image_path = os.path.join(cache_dir, "calibracao_resultado.png")
    cv2.imwrite(image_path, cv2.resize(out, (side * 2, side * 2), interpolation=cv2.INTER_NEAREST))
    return {"rect": screen_rect, "ratio": ratio, "found": found, "message": message, "image": image_path}


def auto_calibrate(cfg, config_path=CONFIG, cache_dir=CACHE, img=None, offset=(0, 0)):
    """Calibração sem cliques. Retorna o resultado ou None se não achou o minimapa."""
    if img is None:
        img, offset = capture_screen(cfg["vision"].get("monitor", 1))
    found_rect, score = auto_find_minimap(img)
    if found_rect is None:
        return None
    x, y, s = found_rect
    return calibrate_with_rect(img, offset, (x, y, s, s), cfg, config_path, cache_dir, require_found=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--image", help="usar um print salvo em vez de capturar")
    ap.add_argument("--delay", type=int, default=8)
    ap.add_argument("--auto", action="store_true", help="achar o minimapa sozinho")
    ap.add_argument("--text", action="store_true", help="digitar as coordenadas em vez de clicar")
    args = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

    cfg = load_config(CONFIG)
    print("== Calibração do minimapa ==")
    if args.image:
        img, offset = cv2.imread(args.image), (0, 0)
    else:
        for i in range(args.delay, 0, -1):
            print(f"  Capturando a tela em {i}... (vá para a janela do jogo)", flush=True)
            time.sleep(1)
        img, offset = capture_screen(cfg["vision"].get("monitor", 1))
    os.makedirs(CACHE, exist_ok=True)
    cv2.imwrite(os.path.join(CACHE, "calibracao_tela.png"), img)

    if args.auto:
        result = auto_calibrate(cfg, img=img, offset=offset)
        if result is None:
            print("  Não achei o minimapa automaticamente. Rode sem --auto para clicar nos cantos.")
            return
    else:
        rect = None
        if not args.text:
            try:
                rect = pick_rect_gui(img)
            except Exception as exc:
                print(f"  Janela de clique indisponível ({exc}); digite os valores.")
        if rect is None:
            rect = pick_rect_text(img)
        result = calibrate_with_rect(img, offset, rect, cfg)

    print(f"  Minimapa salvo: {result['rect']} (esquerda, topo, largura, altura).")
    print(f"  {result['message']}")
    print(f"  Confira os campeões marcados em: {result['image']}")
    if hasattr(os, "startfile"):
        os.startfile(result["image"])
    print("Pronto!")


if __name__ == "__main__":
    main()


def _mss_factory(mss_module):
    """mss 10+ usa mss.MSS; versões antigas, mss.mss."""
    return getattr(mss_module, "MSS", None) or mss_module.mss
