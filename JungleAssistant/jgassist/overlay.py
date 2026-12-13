"""Painel por cima do jogo: build com os ícones dos itens, elo dos inimigos com emblemas,
ouro por minuto com barra e nota, primeiro item e jungler inimigo.

O desenho é uma imagem (overlay_render.py). A janela é comum do Windows: sempre por
cima, semitransparente, com cantos arredondados e o clique passando para o jogo. Não
injeta nada no jogo. Para aparecer por cima do LoL, o jogo precisa estar em modo
"Sem bordas" ou "Janela" (em "Tela cheia" o Windows esconde qualquer janela por cima).
"""

import json
import sys
import tkinter as tk

from .overlay_render import PREVIEW, has_content, trim  # noqa: F401  (usados aqui e nos testes)

KEY_HEX = "#010101"          # mesma cor-chave do overlay_render (cantos transparentes)

def make_click_through(win: tk.Toplevel) -> bool:
    """Windows: o mouse passa pela janela (WS_EX_TRANSPARENT) e ela não rouba o foco."""
    if sys.platform != "win32":
        return False
    try:
        import ctypes
        user32 = ctypes.windll.user32
        hwnd = user32.GetParent(win.winfo_id()) or win.winfo_id()
        GWL_EXSTYLE = -20
        WS_EX_LAYERED, WS_EX_TRANSPARENT = 0x00080000, 0x00000020
        WS_EX_TOOLWINDOW, WS_EX_NOACTIVATE, WS_EX_TOPMOST = 0x00000080, 0x08000000, 0x00000008
        style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED | WS_EX_TRANSPARENT |
                              WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST)
        return True
    except Exception as exc:
        print(f"[overlay] não deu para deixar o clique passar: {exc}")
        return False


class Overlay:
    def __init__(self, root: tk.Tk, cfg: dict, assets=None):
        self.root = root
        self.cfg = cfg
        self.assets = assets
        self.win = None
        self.label = None
        self._photo = None
        self._sig = None
        self._preview_until = 0.0
        self.click_through = False
        self.last_image = None          # PIL.Image desenhada por último (testes e prévia)

    def _ensure(self):
        if self.win is not None:
            return
        win = tk.Toplevel(self.root)
        win.withdraw()
        win.overrideredirect(True)
        win.configure(bg=KEY_HEX)
        try:
            win.attributes("-topmost", True)
        except tk.TclError:
            pass
        try:
            win.attributes("-transparentcolor", KEY_HEX)     # só no Windows
        except tk.TclError:
            pass
        self.label = tk.Label(win, bg=KEY_HEX, bd=0, highlightthickness=0)
        self.label.pack()
        self.win = win

    def destroy(self):
        if self.win is not None:
            self.win.destroy()
            self.win = None

    def hide(self):
        if self.win is not None and self.win.winfo_ismapped():
            self.win.withdraw()

    def preview(self, until: float):
        self._preview_until = until
        self._sig = None

    def scale(self) -> float:
        sh = self.root.winfo_screenheight() or 1080
        auto = max(0.75, min(2.0, sh / 1080))
        return max(0.6, min(2.5, float(self.cfg.get("scale", 1.0)) * auto))

    def update(self, data: dict, now: float):
        cfg = self.cfg
        if not cfg.get("enabled", True):
            self.hide()
            return
        if now < self._preview_until and not data:
            data = PREVIEW
        data = trim(data or {}, cfg)
        if not has_content(data, cfg):
            self.hide()
            return
        flags = {k: cfg.get(k) for k in ("show_builds", "show_rank", "show_economy", "show_jungler",
                                          "position", "scale", "max_builds")}
        sig = json.dumps([data, flags, getattr(self.assets, "version", 0), self.scale()],
                         sort_keys=True, default=str)
        self._ensure()
        if sig != self._sig:
            self._sig = sig
            self._draw(data)
        if not self.win.winfo_ismapped():
            self.win.deiconify()
            self.win.update_idletasks()
            if not self.click_through:
                self.click_through = make_click_through(self.win)
        try:
            self.win.attributes("-alpha", float(cfg.get("opacity", 0.92)))
            self.win.attributes("-topmost", True)
            self.win.lift()
        except tk.TclError:
            pass

    def _draw(self, data):
        from PIL import ImageTk

        from .overlay_render import render
        img = render(data, self.assets, self.scale(), self.cfg)
        self.last_image = img
        self._photo = ImageTk.PhotoImage(img.convert("RGB"))
        self.label.config(image=self._photo)
        w, h = img.size
        sw, sh = self.win.winfo_screenwidth(), self.win.winfo_screenheight()
        pos = self.cfg.get("position", "direita")
        # Fica acima do minimapa (canto de baixo) e abaixo do placar (canto de cima).
        y = int(max(8, min(sh * 0.16, sh * 0.72 - h)))
        if pos == "esquerda":
            x = 12
        elif pos == "topo":
            x, y = (sw - w) // 2, 44
        else:
            x = sw - w - 12
        self.win.geometry(f"{w}x{h}+{x}+{y}")
