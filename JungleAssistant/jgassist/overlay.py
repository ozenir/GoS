"""Painel pequeno por cima do jogo: dicas de build, elo, ouro por minuto e jungler.

É uma janela comum do Windows, sempre por cima, semitransparente e que deixa o
clique passar para o jogo. Não injeta nada no jogo. Para aparecer por cima do LoL,
o jogo precisa estar em modo "Sem bordas" ou "Janela" (em "Tela cheia" o Windows
esconde qualquer janela por cima).
"""

import sys
import tkinter as tk

BG = "#0f1218"
TEXT = "#e7eaf0"
MUTED = "#8b93a7"
ACCENT = "#3ddc97"
WARN = "#f5b041"
FONT = "Segoe UI" if sys.platform == "win32" else "DejaVu Sans"

SECTIONS = (("show_builds", "builds", "BUILD"), ("show_rank", "rank", "ELO INIMIGO"),
            ("show_economy", "economy", "ECONOMIA"), ("show_jungler", "jungler", "JUNGLER"))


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


def overlay_lines(data: dict, cfg: dict) -> list[tuple[str, str]]:
    """(texto, tipo) na ordem em que aparecem. tipo: "head" | "line" | "muted"."""
    out = []
    for flag, key, title in SECTIONS:
        if not cfg.get(flag, True):
            continue
        value = data.get(key)
        lines = value if isinstance(value, list) else ([value] if value else [])
        lines = [x for x in lines if x]
        if not lines:
            continue
        out.append((title, "head"))
        out.extend((x, "line") for x in lines[:4])
    return out


class Overlay:
    def __init__(self, root: tk.Tk, cfg: dict):
        self.root = root
        self.cfg = cfg
        self.win = None
        self._content = None
        self._preview_until = 0.0
        self.click_through = False

    def _ensure(self):
        if self.win is not None:
            return
        win = tk.Toplevel(self.root)
        win.withdraw()
        win.overrideredirect(True)
        win.configure(bg=BG)
        try:
            win.attributes("-topmost", True)
            win.attributes("-alpha", float(self.cfg.get("opacity", 0.82)))
        except tk.TclError:
            pass
        self.body = tk.Frame(win, bg=BG, padx=10, pady=8, highlightbackground="#283042", highlightthickness=1)
        self.body.pack(fill="both", expand=True)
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

    def update(self, data: dict, now: float):
        cfg = self.cfg
        if not cfg.get("enabled", True):
            self.hide()
            return
        if now < self._preview_until and not data:
            data = {"builds": ["Anticura (Soraka, Aatrox): Lembrete Mortal"],
                    "rank": ["Zed (mid): Diamante 2 · 61% em 140"],
                    "economy": "Ouro/min 392 (bom) · 1º item 9:42 (bom)",
                    "jungler": "Lee Sin visto no rio de baixo há 12 segundos."}
        lines = overlay_lines(data or {}, cfg)
        if not lines:
            self.hide()
            return
        self._ensure()
        content = (tuple(lines), cfg.get("font_size", 10), cfg.get("position", "direita"))
        if content != self._content:
            self._content = content
            self._render(lines)
        if not self.win.winfo_ismapped():
            self.win.deiconify()
            self.win.update_idletasks()
            if not self.click_through:
                self.click_through = make_click_through(self.win)
        try:
            self.win.attributes("-alpha", float(cfg.get("opacity", 0.82)))
            self.win.attributes("-topmost", True)
            self.win.lift()
        except tk.TclError:
            pass

    def _render(self, lines):
        for w in self.body.winfo_children():
            w.destroy()
        size = int(self.cfg.get("font_size", 10))
        width = int(26 * size)
        first = True
        for text, kind in lines:
            if kind == "head":
                tk.Label(self.body, text=text, bg=BG, fg=ACCENT, anchor="w",
                         font=(FONT, max(7, size - 2), "bold")).pack(fill="x", pady=(0 if first else 6, 0))
                first = False
            else:
                tk.Label(self.body, text=text, bg=BG, fg=TEXT, anchor="w", justify="left", wraplength=width,
                         font=(FONT, size)).pack(fill="x")
        self.win.update_idletasks()
        w, h = self.win.winfo_reqwidth(), self.win.winfo_reqheight()
        sw, sh = self.win.winfo_screenwidth(), self.win.winfo_screenheight()
        pos = self.cfg.get("position", "direita")
        if pos == "esquerda":
            x, y = 12, int(sh * 0.30)
        elif pos == "topo":
            x, y = (sw - w) // 2, 46
        else:
            x, y = sw - w - 12, int(sh * 0.30)
        self.win.geometry(f"{w}x{h}+{x}+{y}")
