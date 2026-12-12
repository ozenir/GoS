"""Calibração da visão: marca onde fica o minimapa na sua tela e ajusta o tamanho dos ícones.

    python -m jgassist.vision.calibrate            (captura a tela em 8 s)
    python -m jgassist.vision.calibrate --image print.png

Faça isso com o jogo em modo "Sem bordas" (borderless), dentro de uma partida
(a ferramenta de prática serve).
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


def capture(delay: int, monitor_index: int):
    import mss

    for i in range(delay, 0, -1):
        print(f"  Capturando a tela em {i}... (vá para a janela do jogo)", flush=True)
        time.sleep(1)
    with mss.mss() as sct:
        mon = sct.monitors[min(monitor_index, len(sct.monitors) - 1)]
        img = cv2.cvtColor(np.array(sct.grab(mon)), cv2.COLOR_BGRA2BGR)
    return img, (mon["left"], mon["top"])


def pick_rect_gui(img):
    """Janela onde você clica nos dois cantos do minimapa. Retorna (x, y, w, h) na imagem."""
    import tkinter as tk

    from PIL import Image, ImageTk

    h, w = img.shape[:2]
    x0, y0 = w // 2, h // 2                      # mostra só o quarto de baixo à direita
    crop = img[y0:, x0:]
    scale = min(1.0, 900 / crop.shape[1], 700 / crop.shape[0])
    shown = cv2.resize(crop, (int(crop.shape[1] * scale), int(crop.shape[0] * scale)))
    rgb = cv2.cvtColor(shown, cv2.COLOR_BGR2RGB)

    root = tk.Tk()
    root.title("Calibração: clique no canto de CIMA-ESQUERDA e depois no de BAIXO-DIREITA do minimapa")
    photo = ImageTk.PhotoImage(Image.fromarray(rgb))
    canvas = tk.Canvas(root, width=photo.width(), height=photo.height())
    canvas.pack()
    canvas.create_image(0, 0, image=photo, anchor="nw")
    info = tk.Label(root, text="1º clique: canto de cima à esquerda do minimapa")
    info.pack()
    clicks, result = [], {}

    def on_click(ev):
        clicks.append((ev.x, ev.y))
        if len(clicks) == 1:
            info.config(text="2º clique: canto de baixo à direita do minimapa")
        if len(clicks) == 2:
            (ax, ay), (bx, by) = clicks
            canvas.create_rectangle(ax, ay, bx, by, outline="yellow", width=2)
            info.config(text="Enter = salvar | Esc = refazer")

    def on_enter(_):
        if len(clicks) == 2:
            (ax, ay), (bx, by) = clicks
            l, t = min(ax, bx) / scale + x0, min(ay, by) / scale + y0
            r, b = max(ax, bx) / scale + x0, max(ay, by) / scale + y0
            result["rect"] = (int(l), int(t), int(r - l), int(b - t))
            root.destroy()

    def on_esc(_):
        clicks.clear()
        canvas.delete("all")
        canvas.create_image(0, 0, image=photo, anchor="nw")
        info.config(text="1º clique: canto de cima à esquerda do minimapa")

    canvas.bind("<Button-1>", on_click)
    root.bind("<Return>", on_enter)
    root.bind("<Escape>", on_esc)
    root.mainloop()
    return result.get("rect")


def pick_rect_text(img):
    h, w = img.shape[:2]
    print(f"Sua tela tem {w}x{h}. Informe o minimapa em pixels.")
    vals = [int(input(f"  {k}: ")) for k in ("esquerda", "topo", "largura", "altura")]
    return tuple(vals)


def detect_scale(minimap, cfg):
    """Usa os 10 campeões da partida (aliados sempre aparecem) para achar o tamanho do ícone."""
    data = LiveClient(cfg["live_client_url"]).fetch()
    if data is None:
        print("  Partida não encontrada na API: mantendo o tamanho de ícone atual.")
        return None, {}
    st = GameState()
    st.update(data)
    det = MinimapDetector(cfg["vision"]["icon_ratio"], cfg["vision"]["match_threshold"], False)
    for p in st.players:
        path = icon_path(CACHE, p.champion_id)
        icon = cv2.imread(path) if path else None
        if icon is not None:
            det.add_champion(f"{p.champion} ({'aliado' if p.team == st.my_team else 'inimigo'})", icon, "ally")
    if not det.sources:
        print("  Não consegui baixar os ícones (internet?).")
        return None, {}
    ratio, score = det.auto_scale(minimap)
    det.icon_ratio = ratio
    print(f"  Tamanho do ícone: {ratio:.4f} da largura do minimapa (nota {score:.2f}).")
    return ratio, det.detect(minimap)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--image", help="usar um print salvo em vez de capturar")
    ap.add_argument("--delay", type=int, default=8)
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
        img, offset = capture(args.delay, cfg["vision"].get("monitor", 1))
    os.makedirs(CACHE, exist_ok=True)
    cv2.imwrite(os.path.join(CACHE, "calibracao_tela.png"), img)

    rect = None
    if not args.text:
        try:
            rect = pick_rect_gui(img)
        except Exception as exc:
            print(f"  Janela de clique indisponível ({exc}); digite os valores.")
    if rect is None:
        rect = pick_rect_text(img)
    x, y, w, h = rect
    side = min(w, h)
    minimap = img[y:y + side, x:x + side]
    screen_rect = [x + offset[0], y + offset[1], side, side]

    updates = {"vision": {"minimap_rect": screen_rect}}
    ratio, found = detect_scale(minimap, cfg)
    if ratio:
        updates["vision"]["icon_ratio"] = ratio
    save_user_config(CONFIG, updates)
    print(f"  Minimapa salvo: {screen_rect} (esquerda, topo, largura, altura).")

    out = minimap.copy()
    for name, d in found.items():
        cx, cy = int(d.nx * side), int(d.ny * side)
        cv2.circle(out, (cx, cy), max(6, int((ratio or 0.085) * side / 2)), (0, 255, 255), 1)
        cv2.putText(out, name.split(" ")[0][:8], (cx - 12, cy - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.35,
                    (0, 255, 255), 1)
    result_path = os.path.join(CACHE, "calibracao_resultado.png")
    cv2.imwrite(result_path, cv2.resize(out, (side * 2, side * 2), interpolation=cv2.INTER_NEAREST))
    print(f"  Confira os campeões marcados em: {result_path}")
    if found:
        print("  Encontrados: " + ", ".join(found))
    if hasattr(os, "startfile"):
        os.startfile(result_path)
    print("Pronto! Feche esta janela e abra o assistente.")


if __name__ == "__main__":
    main()
