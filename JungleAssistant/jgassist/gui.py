"""Interface gráfica: ligar/pausar, avisos, voz, microfone e calibração do minimapa.

Tema escuro, menu lateral e páginas compactas. Tudo o que se muda aqui também pode
ser mudado por voz (ex.: "desligar feitiços", "mais alto", "calibrar minimapa") e
fica salvo no config.json.
"""

import os
import queue
import sys
import threading
import time
import tkinter as tk
from tkinter import ttk

from .mapcheck import PRESETS, play_beep
from .overlay import Overlay
from .util import clock

# Paleta
BG = "#0f1218"
SIDEBAR = "#141821"
CARD = "#1a1f2b"
CARD_HI = "#222837"
BORDER = "#283042"
INPUT = "#232a39"
TEXT = "#e7eaf0"
MUTED = "#8b93a7"
ACCENT = "#3ddc97"      # verde
ACCENT_DK = "#2bb57b"
BLUE = "#5b9dff"
WARN = "#f5b041"
BAD = "#ff6b6b"
OFF = "#5c6477"

FONT = "Segoe UI" if sys.platform == "win32" else "DejaVu Sans"
MONO = "Consolas" if sys.platform == "win32" else "DejaVu Sans Mono"

# (chave, ícone, nome no menu, título da página)
PAGES = [("painel", "▦", "Painel", "Painel"), ("avisos", "⚑", "Avisos", "Avisos"),
         ("extras", "★", "Extras", "Mapa, elo, builds e ouro"),
         ("voz", "♪", "Voz", "Voz e microfone"), ("minimapa", "◎", "Minimapa", "Minimapa"),
         ("avancado", "⚙", "Avançado", "Avançado")]

SUBTITLES = {"painel": "tudo o que o assistente falou e ouviu",
             "avisos": "ligue só o que quiser ouvir · também por voz",
             "extras": "tudo aqui é permitido no modo competitivo",
             "voz": "diga \"mais alto\", \"mais devagar\", \"modo contínuo\"",
             "minimapa": "é pelo minimapa que ele vê onde o jungler aparece",
             "avancado": ""}

TOGGLES = [
    ("Jogo e decisão", [
        ("advisor", "Conselhos automáticos", "gank, objetivo, troca de lado"),
        ("jungler", "Rastreio do jungler inimigo", "eventos da partida, minimapa e voz"),
        ("camps", "Timers dos seus campos", "avisa antes de nascer"),
        ("enemy_camps", "Timers de campos inimigos", "quando o jungler deles limpa"),
        ("objectives", "Timers de objetivos", "dragão, vastilarvas, arauto, barão"),
        ("spells", "Feitiços inimigos", "informados por voz"),
    ]),
    ("Visão da tela", [
        ("vision", "Ler o minimapa", "precisa calibrar uma vez"),
        ("mia", "Laner sumido", "\"mid inimigo desaparecido\""),
        ("danger", "Perigo perto de você", "jungler inimigo chegando"),
        ("ally_health", "Aliado com pouca vida", "experimental: pode errar"),
    ]),
]

QUICK = [("O que faço?", "o que eu faço"), ("Tempos", "tempos"), ("Jungler?", "onde está o jungler"),
         ("Dragão", "dragão"), ("Elo", "elo"), ("Build", "build"), ("Ouro", "ouro")]

VOICE_HELP = (
    "No jogo: fiz azul · azul inimigo · mid sem flash · jungler inimigo top · o que eu faço · "
    "dragão · tempos · feitiços · onde está o jungler · elo · build · ouro · primeiro item.   Ajustes: pausar · continuar · "
    "desligar feitiços · ligar visão · desligar lembrete de mapa · desligar overlay · mais alto · mais baixo · mais rápido · mais devagar · "
    "modo contínuo · modo tecla · calibrar minimapa · configurações"
)


class LogWriter:
    """Manda o que o programa imprime para a janela e para cache/assistente.log."""

    def __init__(self, q: "queue.Queue", path: str):
        self.q = q
        os.makedirs(os.path.dirname(path), exist_ok=True)
        self.file = open(path, "a", encoding="utf-8", buffering=1)
        self._buf = ""

    def write(self, text):
        self.file.write(text)
        self._buf += text
        while "\n" in self._buf:
            line, self._buf = self._buf.split("\n", 1)
            if line.strip():
                self.q.put(line)
        return len(text)

    def flush(self):
        self.file.flush()


def keysym_to_hotkey(keysym: str) -> str:
    """Converte a tecla do Tk para o nome da biblioteca `keyboard`."""
    special = {"Caps_Lock": "caps lock", "Control_L": "ctrl", "Control_R": "right ctrl", "Shift_L": "shift",
               "Shift_R": "right shift", "Alt_L": "alt", "Alt_R": "right alt", "Tab": "tab",
               "Return": "enter", "space": "space", "Prior": "page up", "Next": "page down",
               "Insert": "insert", "Delete": "delete", "Home": "home", "End": "end"}
    if keysym in special:
        return special[keysym]
    return keysym.lower().replace("_", " ")


def state_color(text: str) -> str:
    """Cor do indicador a partir do texto de estado de cada parte."""
    t = (text or "").lower()
    if any(w in t for w in ("indispon", "erro", "falhou")):
        return BAD
    if any(w in t for w in ("não calibrado", "iniciando", "carregando", "esperando")):
        return WARN
    if t.startswith("desligad") or "pausado" in t:
        return OFF
    return ACCENT


def short(text: str, n: int = 17) -> str:
    """Encurta o estado para caber no menu lateral (o texto inteiro fica nas páginas)."""
    text = (text or "").split(" (")[0].split(":")[0].strip()
    swaps = {"minimapa não calibrado": "não calibrada", "ligada, esperando a partida": "esperando partida",
             "desligado": "desligado", "desligada": "desligada"}
    text = swaps.get(text, text)
    if text.startswith("ligada, vendo"):
        text = text.replace("ligada, vendo", "vendo").replace(" inimigo(s)", "")
    return text if len(text) <= n else text[: n - 1] + "…"


# ----------------------------------------------------------------------
# Peças visuais
# ----------------------------------------------------------------------
class Switch(tk.Canvas):
    """Chave liga/desliga desenhada (ligada à BooleanVar)."""

    W, H = 38, 20

    def __init__(self, parent, var: tk.BooleanVar, command=None, bg=CARD):
        super().__init__(parent, width=self.W, height=self.H, bg=bg, highlightthickness=0, cursor="hand2")
        self.var = var
        self.command = command
        self.bind("<Button-1>", self._click)
        var.trace_add("write", lambda *_: self._draw())
        self._draw()

    disabled = False

    def set_disabled(self, value: bool):
        if value != self.disabled:
            self.disabled = value
            self.config(cursor="arrow" if value else "hand2")
            self._draw()

    def _click(self, _e=None):
        if self.disabled:
            return
        self.var.set(not self.var.get())
        if self.command:
            self.command(self.var.get())

    def _draw(self):
        self.delete("all")
        on = bool(self.var.get())
        color = BORDER if self.disabled else (ACCENT if on else OFF)
        r = self.H / 2
        self.create_oval(0, 0, self.H, self.H, fill=color, outline=color)
        self.create_oval(self.W - self.H, 0, self.W, self.H, fill=color, outline=color)
        self.create_rectangle(r, 0, self.W - r, self.H, fill=color, outline=color)
        x = self.W - self.H + 3 if on else 3
        knob = MUTED if self.disabled else "#ffffff"
        self.create_oval(x, 3, x + self.H - 6, self.H - 3, fill=knob, outline=knob)


def flat_button(parent, text, command, kind="normal", small=False, bg=None):
    """Botão plano com cor de fundo e realce ao passar o mouse."""
    colors = {"normal": (CARD_HI, "#2b3245", TEXT), "accent": (ACCENT, ACCENT_DK, "#0b1a12"),
              "ghost": (bg or CARD, CARD_HI, MUTED), "chip": (INPUT, "#2d3548", TEXT)}
    base, hover, fg = colors[kind]
    btn = tk.Button(parent, text=text, command=command, bg=base, fg=fg, activebackground=hover,
                    activeforeground=fg, relief="flat", bd=0, highlightthickness=0, cursor="hand2",
                    font=(FONT, 9 if small else 10, "bold" if kind == "accent" else "normal"),
                    padx=10 if small else 14, pady=3 if small else 6)
    btn.bind("<Enter>", lambda _e: btn.config(bg=hover))
    btn.bind("<Leave>", lambda _e: btn.config(bg=base))
    return btn


def card(parent, title=None, pad=12):
    """Cartão: moldura com borda fina. Devolve (moldura de fora, área de conteúdo)."""
    outer = tk.Frame(parent, bg=CARD, highlightbackground=BORDER, highlightthickness=1)
    if title:
        tk.Label(outer, text=title.upper(), bg=CARD, fg=MUTED, font=(FONT, 8, "bold"),
                 anchor="w").pack(fill="x", padx=pad, pady=(pad - 2, 4))
    body = tk.Frame(outer, bg=CARD)
    body.pack(fill="both", expand=True, padx=pad, pady=(0 if title else pad, pad))
    return outer, body


def label(parent, text="", size=10, color=TEXT, bold=False, bg=CARD, **kw):
    return tk.Label(parent, text=text, bg=bg, fg=color, font=(FONT, size, "bold" if bold else "normal"),
                    anchor="w", justify="left", **kw)


# ----------------------------------------------------------------------
class App:
    def __init__(self, controller, root_dir: str):
        self.c = controller
        self.root_dir = root_dir
        self.log_q: "queue.Queue[str]" = queue.Queue()
        self.ui_q: "queue.Queue" = queue.Queue()      # funções a rodar na thread da interface
        self.root = tk.Tk()
        self.root.title("Assistente de Jungle")
        self.root.geometry("920x600")
        self.root.minsize(780, 500)
        self.root.configure(bg=BG)
        try:
            self.root.iconbitmap(os.path.join(root_dir, "assets", "icone.ico"))
        except Exception:
            pass
        self.vars: dict[str, tk.Variable] = {}
        self.switch_rows: dict = {}
        self.pages: dict[str, tk.Frame] = {}
        self.nav: dict[str, tk.Label] = {}
        self.current = None
        self._preview_img = None
        self._debounce_ids: dict = {}
        self._segment_draws: list = []
        self._style()
        self._build()
        self.overlay = Overlay(self.root, self.c.cfg.setdefault("overlay", {}), getattr(self.c, "assets", None))
        self._overlay_at = 0.0
        self.c.on_overlay_change = lambda: self.ui_q.put(self._overlay_changed)
        self.show("painel")
        self.root.protocol("WM_DELETE_WINDOW", self.close)

    # ------------------------------------------------------------------
    def _style(self):
        st = ttk.Style(self.root)
        try:
            st.theme_use("clam")
        except tk.TclError:
            pass
        st.configure(".", background=CARD, foreground=TEXT, font=(FONT, 10))
        for name in ("TCombobox", "TSpinbox"):
            st.configure(name, fieldbackground=INPUT, background=INPUT, foreground=TEXT, arrowcolor=TEXT,
                         bordercolor=BORDER, lightcolor=INPUT, darkcolor=INPUT, insertcolor=TEXT, padding=4)
            st.map(name, fieldbackground=[("readonly", INPUT)], foreground=[("readonly", TEXT)],
                   selectbackground=[("readonly", INPUT)], selectforeground=[("readonly", TEXT)])
        st.configure("Horizontal.TScale", background=ACCENT, troughcolor=INPUT, bordercolor=CARD,
                     lightcolor=ACCENT, darkcolor=ACCENT, sliderthickness=12, gripcount=0, sliderlength=16)
        self.root.option_add("*TCombobox*Listbox.background", INPUT)
        self.root.option_add("*TCombobox*Listbox.foreground", TEXT)
        self.root.option_add("*TCombobox*Listbox.selectBackground", BLUE)
        self.root.option_add("*TCombobox*Listbox.font", (FONT, 10))

    def _build(self):
        self.root.columnconfigure(1, weight=1)
        self.root.rowconfigure(0, weight=1)

        # Menu lateral
        side = tk.Frame(self.root, bg=SIDEBAR, width=184)
        side.grid(row=0, column=0, sticky="ns")
        side.grid_propagate(False)
        side.pack_propagate(False)
        brand = tk.Frame(side, bg=SIDEBAR)
        brand.pack(fill="x", padx=14, pady=(16, 10))
        logo = tk.Canvas(brand, width=34, height=34, bg=SIDEBAR, highlightthickness=0)
        logo.create_oval(1, 1, 33, 33, fill=ACCENT, outline=ACCENT)
        logo.create_text(17, 17, text="JG", fill="#0b1a12", font=(FONT, 10, "bold"))
        logo.pack(side="left")
        tk.Label(brand, text="Assistente\nde Jungle", bg=SIDEBAR, fg=TEXT, justify="left",
                 font=(FONT, 10, "bold")).pack(side="left", padx=8)
        self.badge = tk.Label(side, font=(FONT, 8, "bold"), pady=3, cursor="hand2")
        self.badge.pack(fill="x", padx=14, pady=(0, 14))
        self.badge.bind("<Button-1>", lambda _e: self.show("avisos"))
        for key, icon, name, _title in PAGES:
            item = tk.Label(side, text=f"  {icon}   {name}", bg=SIDEBAR, fg=MUTED, anchor="w",
                            font=(FONT, 10), padx=10, pady=8, cursor="hand2")
            item.pack(fill="x", padx=8, pady=1)
            item.bind("<Button-1>", lambda _e, k=key: self.show(k))
            item.bind("<Enter>", lambda _e, k=key: self._nav_hover(k, True))
            item.bind("<Leave>", lambda _e, k=key: self._nav_hover(k, False))
            self.nav[key] = item

        bottom = tk.Frame(side, bg=SIDEBAR)
        bottom.pack(side="bottom", fill="x", padx=12, pady=14)
        status = tk.Frame(side, bg=SIDEBAR)
        status.pack(side="bottom", fill="x", padx=14, pady=(0, 4))
        tk.Label(status, text="ESTADO", bg=SIDEBAR, fg=OFF, font=(FONT, 8, "bold"), anchor="w").pack(fill="x")
        self.chips = {}
        for key, page in (("jogo", "painel"), ("voz", "voz"), ("mic", "voz"), ("visao", "minimapa")):
            row = tk.Frame(status, bg=SIDEBAR, cursor="hand2")
            row.pack(fill="x", pady=1)
            dot = tk.Label(row, text="●", bg=SIDEBAR, fg=OFF, font=(FONT, 8))
            dot.pack(side="left")
            txt = tk.Label(row, bg=SIDEBAR, fg=MUTED, font=(FONT, 8), anchor="w")
            txt.pack(side="left", fill="x", padx=(4, 0))
            for w in (row, dot, txt):
                w.bind("<Button-1>", lambda _e, p=page: self.show(p))
            self.chips[key] = (dot, txt)
        self.power = tk.Button(bottom, command=self.toggle_power, relief="flat", bd=0, highlightthickness=0,
                               cursor="hand2", font=(FONT, 11, "bold"), pady=9)
        self.power.pack(fill="x")
        self.power_hint = tk.Label(bottom, bg=SIDEBAR, fg=MUTED, font=(FONT, 8))
        self.power_hint.pack(fill="x", pady=(4, 0))
        version = self._read_version()
        tk.Label(bottom, text=f"versão {version}" if version else "", bg=SIDEBAR, fg=OFF,
                 font=(FONT, 8)).pack(fill="x", pady=(8, 0))

        # Área principal
        main = tk.Frame(self.root, bg=BG)
        main.grid(row=0, column=1, sticky="nsew")
        main.columnconfigure(0, weight=1)
        main.rowconfigure(1, weight=1)
        head = tk.Frame(main, bg=BG)
        head.grid(row=0, column=0, sticky="ew", padx=16, pady=(12, 8))
        self.title = tk.Label(head, bg=BG, fg=TEXT, font=(FONT, 15, "bold"))
        self.title.pack(side="left")
        self.subtitle = tk.Label(head, bg=BG, fg=MUTED, font=(FONT, 9))
        self.subtitle.pack(side="right")

        holder = tk.Frame(main, bg=BG)
        holder.grid(row=1, column=0, sticky="nsew", padx=16, pady=(0, 14))
        holder.rowconfigure(0, weight=1)
        holder.columnconfigure(0, weight=1)
        for key, builder in (("painel", self._page_panel), ("avisos", self._page_alerts),
                             ("extras", self._page_extras), ("voz", self._page_voice), ("minimapa", self._page_minimap),
                             ("avancado", self._page_advanced)):
            page = tk.Frame(holder, bg=BG)
            page.grid(row=0, column=0, sticky="nsew")
            builder(page)
            self.pages[key] = page

    def _read_version(self):
        try:
            with open(os.path.join(self.root_dir, "VERSION"), encoding="utf-8") as fh:
                return fh.read().strip()
        except OSError:
            return ""

    def show(self, key):
        self.current = key
        self.pages[key].tkraise()
        self.title.config(text={k: t for k, _, _, t in PAGES}[key])
        self.subtitle.config(text=SUBTITLES.get(key, ""))
        for k, item in self.nav.items():
            active = k == key
            item.config(bg=CARD_HI if active else SIDEBAR, fg=TEXT if active else MUTED,
                        font=(FONT, 10, "bold" if active else "normal"))

    def _nav_hover(self, key, inside):
        if key != self.current:
            self.nav[key].config(bg=CARD if inside else SIDEBAR)

    # ------------------------------------------------------------------
    # Páginas
    # ------------------------------------------------------------------
    def _page_panel(self, p):
        p.columnconfigure((0, 1), weight=1, uniform="cards")
        p.rowconfigure(2, weight=1)

        game, gb = card(p, "Partida")
        game.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
        self.lbl_clock = label(gb, "--:--", 20, bold=True)
        self.lbl_clock.pack(anchor="w")
        self.lbl_game = label(gb, "Aguardando partida", 9, MUTED)
        self.lbl_game.pack(anchor="w", fill="x")
        self.lbl_extra = label(gb, "", 9, ACCENT, wraplength=300)
        self.lbl_extra.pack(anchor="w", fill="x")
        gb.bind("<Configure>", lambda e: self.lbl_extra.config(wraplength=max(120, e.width - 4)))

        jg, jb = card(p, "Jungler inimigo")
        jg.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
        self.lbl_jg_name = label(jb, "—", 20, bold=True)
        self.lbl_jg_name.pack(anchor="w")
        self.lbl_jg = label(jb, "Sem informação ainda", 9, MUTED, wraplength=300)
        self.lbl_jg.pack(anchor="w", fill="x")
        jb.bind("<Configure>", lambda e: self.lbl_jg.config(wraplength=max(120, e.width - 4)))

        quick = tk.Frame(p, bg=BG)
        quick.grid(row=1, column=0, columnspan=2, sticky="ew", pady=10)
        for text, cmd in QUICK:
            flat_button(quick, text, lambda c=cmd: self.c.assistant.submit(c), "chip", small=True,
                        ).pack(side="left", padx=(0, 6))
        flat_button(quick, "♪ Testar voz", self._test_voice, "chip", small=True).pack(side="right")

        logc, lb = card(p, pad=0)
        logc.grid(row=2, column=0, columnspan=2, sticky="nsew")
        lb.rowconfigure(0, weight=1)
        lb.columnconfigure(0, weight=1)
        self.log = tk.Text(lb, wrap="word", state="disabled", font=(MONO, 9), bg=CARD, fg=TEXT, bd=0,
                           highlightthickness=0, padx=12, pady=10, insertbackground=TEXT, spacing1=1, spacing3=1)
        self.log.grid(row=0, column=0, sticky="nsew")   # rola com a roda do mouse
        self.log.tag_config("say", foreground="#8ff0c3")
        self.log.tag_config("heard", foreground="#8fbcff")
        self.log.tag_config("sys", foreground=MUTED)
        self.log.tag_config("err", foreground=BAD)

        bar = tk.Frame(p, bg=BG)
        bar.grid(row=3, column=0, columnspan=2, sticky="ew", pady=(10, 0))
        bar.columnconfigure(0, weight=1)
        wrap = tk.Frame(bar, bg=INPUT, highlightbackground=BORDER, highlightthickness=1)
        wrap.grid(row=0, column=0, sticky="ew")
        self.entry = tk.Entry(wrap, bg=INPUT, fg=TEXT, insertbackground=TEXT, relief="flat", bd=0,
                              font=(FONT, 10), highlightthickness=0)
        self.entry.pack(fill="x", padx=10, pady=7)
        self.entry.bind("<Return>", self._send_entry)
        self._placeholder(self.entry, "Digite um comando: fiz azul, mid sem flash, o que eu faço...")
        flat_button(bar, "Enviar", self._send_entry, "accent").grid(row=0, column=1, padx=(8, 0))
        flat_button(bar, "?", self._toggle_help, "normal").grid(row=0, column=2, padx=(6, 0))
        self.help = label(bar, VOICE_HELP, 9, MUTED, bg=BG)
        bar.bind("<Configure>", lambda e: self.help.config(wraplength=max(200, e.width)))

    def _placeholder(self, entry, text):
        def show(_e=None):
            if not entry.get():
                entry.insert(0, text)
                entry.config(fg=MUTED)

        def hide(_e=None):
            if entry.cget("fg") == MUTED:
                entry.delete(0, "end")
                entry.config(fg=TEXT)
        entry.bind("<FocusIn>", hide, add="+")
        entry.bind("<FocusOut>", show, add="+")
        entry._placeholder = text
        show()

    def _toggle_help(self):
        if self.help.winfo_ismapped():
            self.help.grid_forget()
        else:
            self.help.grid(row=1, column=0, columnspan=3, sticky="ew", pady=(8, 0))

    def _toggle_var(self, target):
        var = tk.BooleanVar(value=self.c.target_value(target))
        self.vars[f"t:{target}"] = var
        return var

    def _switch_row(self, parent, target, title, desc):
        row = tk.Frame(parent, bg=CARD)
        row.pack(fill="x", pady=5)
        var = self._toggle_var(target)
        command = self._set_competitive if target == "competitive" else \
            (lambda v, t=target: self.c.set_target(t, v))
        sw = Switch(row, var, command)
        sw.pack(side="right", padx=(8, 0))
        text = tk.Frame(row, bg=CARD)
        text.pack(side="left", fill="x", expand=True)
        title_lbl = label(text, title, 10)
        title_lbl.pack(anchor="w")
        desc_lbl = label(text, desc, 8, MUTED)
        if desc:
            desc_lbl.pack(anchor="w")
        self.switch_rows[target] = (sw, title_lbl, desc_lbl, desc)
        return var

    def _page_alerts(self, p):
        p.columnconfigure((0, 1), weight=1, uniform="cols")
        comp = tk.Frame(p, bg=CARD, highlightbackground=ACCENT, highlightthickness=1)
        comp.grid(row=0, column=0, columnspan=2, sticky="ew", pady=(0, 12))
        self.comp_frame = comp
        cb = tk.Frame(comp, bg=CARD)
        cb.pack(fill="x", padx=12, pady=3)
        self._switch_row(cb, "competitive", "Modo competitivo",
                         "Só o que as regras da Riot permitem. Desligado: risco de banimento.")
        self.switch_rows["competitive"][2].config(wraplength=560)
        self._switch_row(cb, "jungler_minimap", "Exceção: avisar onde o jungler inimigo aparece",
                         "Lê o minimapa só para o jungler inimigo. Zona cinzenta: por sua conta e risco.")
        self.switch_rows["jungler_minimap"][2].config(wraplength=560)
        for col, (title, items) in enumerate(TOGGLES):
            outer, body = card(p, title)
            outer.grid(row=1, column=col, sticky="nsew", padx=(0 if col == 0 else 6, 6 if col == 0 else 0))
            for target, name, desc in items:
                self._switch_row(body, target, name, desc)

    def _spin(self, parent, text, path, lo, hi, row, col):
        cell = tk.Frame(parent, bg=CARD)
        cell.grid(row=row, column=col, sticky="w", pady=2, padx=(0, 10))
        label(cell, text, 9, MUTED).pack(anchor="w")
        var = tk.IntVar(value=int(self.c.get(path) or lo))
        self.vars[f"n:{path}"] = var
        sp = ttk.Spinbox(cell, from_=lo, to=hi, width=6, textvariable=var,
                         command=lambda: self.c.set(path, int(var.get())))
        sp.pack(anchor="w", pady=(2, 0))
        sp.bind("<FocusOut>", lambda _e: self._safe_set_int(path, var))
        sp.bind("<Return>", lambda _e: self._safe_set_int(path, var))

    def _safe_set_int(self, path, var):
        try:
            self.c.set(path, int(var.get()))
        except (tk.TclError, ValueError):
            var.set(int(self.c.get(path) or 0))

    def _slider(self, parent, text, path, lo, hi, fmt, cast):
        row = tk.Frame(parent, bg=CARD)
        row.pack(fill="x", pady=(8, 0))
        label(row, text, 9, MUTED).pack(side="left")
        value = label(row, "", 9)
        value.pack(side="right")
        var = tk.DoubleVar(value=float(self.c.get(path) or lo))

        def changed(_v=None):
            value.config(text=fmt(var.get()))
            self._debounce(path, lambda: self.c.set(path, cast(var.get())))
        ttk.Scale(parent, from_=lo, to=hi, variable=var, command=changed).pack(fill="x", pady=(2, 0))
        value.config(text=fmt(var.get()))
        return var

    def _segmented(self, parent, path, options):
        """Botões lado a lado (um só ativo) ligados a um valor do config."""
        seg = tk.Frame(parent, bg=INPUT)
        btns = {}

        def draw():
            current = self.c.get(path)
            for value, b in btns.items():
                on = current == value
                b.config(bg=CARD_HI if on else INPUT, fg=TEXT if on else MUTED,
                         font=(FONT, 9, "bold" if on else "normal"))

        def pick(value):
            self.c.set(path, value)
            draw()
        for value, text in options:
            b = tk.Label(seg, text=text, bg=INPUT, fg=MUTED, padx=10, pady=4, cursor="hand2", font=(FONT, 9))
            b.pack(side="left", fill="x", expand=True)
            b.bind("<Button-1>", lambda _e, v=value: pick(v))
            btns[value] = b
        draw()
        self._segment_draws.append(draw)
        return seg

    def _page_extras(self, p):
        p.columnconfigure((0, 1), weight=1, uniform="cols")
        p.rowconfigure((0, 1), weight=1)

        mc, mb = card(p, "Olhar o mapa")
        mc.grid(row=0, column=0, sticky="nsew", padx=(0, 6), pady=(0, 6))
        self._switch_row(mb, "map_reminder", "Lembrete de olhar o mapa",
                         "O ideal é olhar a cada 3 a 5 s e depois de cada tropa, campo ou luta.")
        row = tk.Frame(mb, bg=CARD)
        row.pack(fill="x", pady=(4, 0))
        self._segmented(row, "map_reminder.mode", [("bip", "Bip"), ("voz", "Voz: \"mapa\"")]).pack(
            side="left", fill="x", expand=True)
        flat_button(row, "Testar", lambda: play_beep(float(self.c.get("map_reminder.volume") or 0.35)),
                    "chip", small=True).pack(side="left", padx=(6, 0))
        self._segmented(mb, "map_reminder.interval",
                        [(v, f"{k.capitalize()} · {v}s") for k, v in PRESETS.items()]).pack(fill="x", pady=(6, 0))
        label(mb, "Fica duas vezes mais frequente no minuto antes de dragão, larvas, arauto e barão.",
              8, MUTED, wraplength=300).pack(anchor="w", pady=(6, 0))

        rc, rb = card(p, "Elo da partida")
        rc.grid(row=0, column=1, sticky="nsew", padx=(6, 0), pady=(0, 6))
        self._switch_row(rb, "rank", "Elo dos inimigos",
                         "Maior elo, % de vitórias e média dos times no começo da partida.")
        label(rb, "Chave da API da Riot: opcional, só se o cliente do LoL não responder.", 8, MUTED,
              wraplength=300).pack(anchor="w", pady=(4, 2))
        wrap = tk.Frame(rb, bg=INPUT, highlightbackground=BORDER, highlightthickness=1)
        wrap.pack(fill="x")
        self.api_key = tk.Entry(wrap, bg=INPUT, fg=TEXT, insertbackground=TEXT, relief="flat", bd=0, show="•",
                                font=(FONT, 9), highlightthickness=0)
        self.api_key.pack(fill="x", padx=8, pady=5)
        self.api_key.insert(0, self.c.get("rank.riot_api_key") or "")
        for ev in ("<FocusOut>", "<Return>"):
            self.api_key.bind(ev, lambda _e: self.c.set("rank.riot_api_key", self.api_key.get().strip()))
        bot = tk.Frame(rb, bg=CARD)
        bot.pack(fill="x", pady=(6, 0))
        flat_button(bot, "Buscar agora", self._rank_now, "chip", small=True).pack(side="left")
        self.rank_status = label(bot, "", 8, MUTED, wraplength=220)
        self.rank_status.pack(side="left", padx=(8, 0))

        bc, bb = card(p, "Builds e economia")
        bc.grid(row=1, column=0, sticky="nsew", padx=(0, 6), pady=(6, 0))
        self._switch_row(bb, "builds", "Dicas de build", "pela composição inimiga: anticura, resistências...")
        self._segmented(bb, "builds.style", [("auto", "Auto"), ("ad", "AD"), ("ap", "AP"), ("tank", "Tanque")]
                        ).pack(fill="x", pady=(2, 4))
        self._switch_row(bb, "economy", "Ouro por minuto e 1º item",
                         "aos 8 min e a cada 5 min; nota o tempo do 1º item")
        self.eco_status = label(bb, "", 9, ACCENT)
        self.eco_status.pack(anchor="w", pady=(2, 0))

        oc, ob = card(p, "Painel por cima do jogo")
        oc.grid(row=1, column=1, sticky="nsew", padx=(6, 0), pady=(6, 0))
        self._switch_row(ob, "overlay", "Painel no jogo", "LoL em modo Sem bordas; não pega o clique")
        row = tk.Frame(ob, bg=CARD)
        row.pack(fill="x", pady=(2, 0))
        self._segmented(row, "overlay.position", [("esquerda", "Esquerda"), ("direita", "Direita")]).pack(
            side="left", fill="x", expand=True)
        self._segmented(row, "overlay.max_builds", [(1, "1 dica"), (2, "2"), (3, "3")]).pack(
            side="left", padx=(6, 0))
        self._slider(ob, "Tamanho", "overlay.scale", 0.7, 1.5, lambda v: f"{int(round(v * 100))}%",
                     lambda v: round(v, 2))
        self._slider(ob, "Opacidade", "overlay.opacity", 0.5, 1.0, lambda v: f"{int(round(v * 100))}%",
                     lambda v: round(v, 2))
        flat_button(ob, "Mostrar prévia (8 s)", self._overlay_preview, "chip", small=True).pack(
            anchor="w", pady=(8, 0))
        for t in ("map_reminder", "rank", "builds", "economy", "overlay"):
            self.switch_rows[t][2].config(wraplength=280)

    def _rank_now(self):
        a = self.c.assistant
        if not a.in_game:
            self.rank_status.config(text="Entre numa partida primeiro.")
            return
        a.refresh_rank()
        self.rank_status.config(text="buscando...")

    def _overlay_preview(self):
        self.overlay.preview(time.monotonic() + 8)
        self._overlay_at = 0

    def _overlay_changed(self):
        self.overlay._sig = None
        self._overlay_at = 0

    def _page_voice(self, p):
        p.columnconfigure((0, 1), weight=1, uniform="cols")
        sp, sb = card(p, "Fala do assistente")
        sp.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
        self._switch_row(sb, "tts", "Falar os avisos em voz alta", "")
        label(sb, "Voz", 9, MUTED).pack(anchor="w", pady=(6, 2))
        self.voice_combo = ttk.Combobox(sb, state="readonly")
        self.voice_combo.pack(fill="x")
        self.voice_combo.bind("<<ComboboxSelected>>", self._voice_selected)
        self.vol = self._slider(sb, "Volume", "tts.volume", 0.1, 1.0, lambda v: f"{int(round(v * 100))}%",
                                lambda v: round(v, 2))
        self.rate = self._slider(sb, "Velocidade", "tts.rate", 120, 320, lambda v: f"{int(v)} palavras/min",
                                 lambda v: int(v))
        flat_button(sb, "♪  Testar voz", self._test_voice, "accent").pack(anchor="w", pady=(14, 6))
        self.tts_result = label(sb, "", 9, MUTED, wraplength=300)
        self.tts_result.pack(anchor="w", fill="x")
        sb.bind("<Configure>", lambda e: self.tts_result.config(wraplength=max(150, e.width - 4)))

        mp, mb = card(p, "Microfone (comandos de voz)")
        mp.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
        self._switch_row(mb, "mic", "Ouvir comandos de voz", "reconhecimento offline em português")
        label(mb, "Modo", 9, MUTED).pack(anchor="w", pady=(8, 2))
        seg = tk.Frame(mb, bg=INPUT)
        seg.pack(fill="x")
        self.mode = tk.StringVar(value=self.c.get("voice.mode") or "push_to_talk")
        self.vars["s:voice.mode"] = self.mode
        self.seg_btns = {}
        for value, text in (("push_to_talk", "Segurar tecla"), ("continuous", "Sempre ouvindo")):
            b = tk.Label(seg, text=text, bg=INPUT, fg=MUTED, font=(FONT, 9), pady=6, cursor="hand2")
            b.pack(side="left", fill="x", expand=True, padx=2, pady=2)
            b.bind("<Button-1>", lambda _e, v=value: self._set_mode(v))
            self.seg_btns[value] = b
        self.mode.trace_add("write", lambda *_: self._draw_mode())
        self._draw_mode()
        keyrow = tk.Frame(mb, bg=CARD)
        keyrow.pack(fill="x", pady=(12, 0))
        label(keyrow, "Tecla para falar", 9, MUTED).pack(side="left")
        self.key_btn = flat_button(keyrow, "Trocar", self._capture_key, "normal", small=True)
        self.key_btn.pack(side="right")
        self.key_lbl = tk.Label(keyrow, text=self.c.get("voice.push_to_talk_key"), bg=INPUT, fg=TEXT,
                                font=(FONT, 9, "bold"), padx=8, pady=2)
        self.key_lbl.pack(side="right", padx=6)
        self.mic_status = label(mb, "", 9, MUTED)
        self.mic_status.pack(anchor="w", pady=(12, 0))

    def _set_mode(self, value):
        self.mode.set(value)
        self.c.set("voice.mode", value)

    def _draw_mode(self):
        for value, b in self.seg_btns.items():
            on = self.mode.get() == value
            b.config(bg=CARD_HI if on else INPUT, fg=TEXT if on else MUTED,
                     font=(FONT, 9, "bold" if on else "normal"))

    def _page_minimap(self, p):
        p.columnconfigure(1, weight=1)
        p.rowconfigure(0, weight=1)
        lc, lb = card(p, "Calibração")
        lc.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
        self.mm_note = label(lb, "", 9, WARN, wraplength=260)
        self.mm_note.pack(anchor="w", pady=(0, 6))
        label(lb, "LoL em modo Sem bordas e dentro de uma\npartida (a ferramenta de prática serve).",
              9, MUTED).pack(anchor="w", pady=(0, 10))
        for text, cmd, kind in (("Calibrar automático (5 s)", self._calibrate_auto, "accent"),
                                ("Calibrar clicando nos cantos", self._calibrate_click, "normal"),
                                ("Ver o que a visão enxerga", self._snapshot, "normal")):
            flat_button(lb, text, cmd, kind).pack(fill="x", pady=3)
        label(lb, "Por voz: \"calibrar minimapa\"", 8, MUTED).pack(anchor="w", pady=(4, 12))
        self.thr = self._slider(lb, "Sensibilidade", "vision.match_threshold", 0.85, 0.45,
                                lambda v: f"{int(round((0.85 - v) / 0.4 * 100))}%", lambda v: round(v, 3))
        label(lb, "menos alarmes falsos  ←→  mais detecções", 8, MUTED).pack(anchor="w")
        self.cal_status = label(lb, "", 9, TEXT, wraplength=240)
        self.cal_status.pack(anchor="w", pady=(12, 0))

        pc, pb = card(p, "Prévia do minimapa")
        pc.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
        self.preview = tk.Label(pb, bg=INPUT, fg=MUTED, text="Calibre ou clique em\n\"Ver o que a visão enxerga\"",
                                font=(FONT, 9))
        self.preview.pack(fill="both", expand=True)

    def _page_advanced(self, p):
        p.columnconfigure((0, 1), weight=1, uniform="cols")
        oc, ob = card(p, "Tempo para matar cada objetivo (s)")
        oc.grid(row=0, column=0, sticky="nsew", padx=(0, 6))
        ob.columnconfigure((0, 1), weight=1)
        for i, (obj, name) in enumerate([("dragon", "Dragão"), ("grubs", "Vastilarvas"),
                                         ("herald", "Arauto"), ("baron", "Barão")]):
            self._spin(ob, name, f"objective_kill_time.{obj}", 10, 120, i // 2, i % 2)
        rc, rb = card(p, "Voltar à base antes do objetivo")
        rc.grid(row=0, column=1, sticky="nsew", padx=(6, 0))
        self._spin(rb, "Sugerir com ouro a partir de", "recall.gold", 300, 4000, 0, 0)
        nums, nb = card(p, "Tempos dos avisos (segundos)")
        nums.grid(row=1, column=0, columnspan=2, sticky="ew", pady=(12, 0))
        nb.columnconfigure((0, 1, 2), weight=1, uniform="n")
        self._spin(nb, "Sumido depois de", "vision.mia_seconds", 3, 30, 0, 0)
        self._spin(nb, "Campo nascendo: avisar antes", "alerts.camp_lead", 5, 60, 0, 1)
        self._spin(nb, "Conselho no máximo a cada", "alerts.advisor_interval", 15, 180, 0, 2)
        fc, fb = card(p, "Arquivos")
        fc.grid(row=2, column=0, columnspan=2, sticky="ew", pady=(12, 0))
        label(fb, "O assistente abre ligado ou pausado como você deixou. Os tempos de nascimento de campos e "
                  "objetivos ficam em config.json (veja config.padrao.json); confira no patch atual.",
              9, MUTED, wraplength=620).pack(anchor="w")
        flat_button(fb, "Abrir pasta do assistente", lambda: self._open(self.root_dir), "normal"
                    ).pack(anchor="w", pady=(10, 0))

    # ------------------------------------------------------------------
    # Ações
    # ------------------------------------------------------------------
    def toggle_power(self):
        self.c.set_enabled(not self.c.enabled)
        self._refresh_power()

    def _send_entry(self, _event=None):
        if self.entry.cget("fg") == MUTED:
            return
        text = self.entry.get().strip()
        if text:
            self.c.assistant.submit(text)
            self.entry.delete(0, "end")

    def _set_competitive(self, value: bool):
        if not value:
            from tkinter import messagebox
            ok = messagebox.askyesno(
                "Desligar o modo competitivo?",
                "Fora do modo competitivo o assistente marca feitiços e campos inimigos, lê o minimapa e "
                "dá conselhos de jogada.\n\nIsso pode ir contra as regras da Riot para apps de terceiros e "
                "levar a banimento da conta.\n\nDesligar mesmo assim?", icon="warning", parent=self.root)
            if not ok:
                self.vars["t:competitive"].set(True)
                return
        self.c.set_competitive(value)

    def _test_voice(self):
        msg = self.c.test_voice()
        self.tts_result.config(text=msg)
        if self.current != "voz":
            print(f"[voz] {msg}")

    def _voice_selected(self, _event=None):
        idx = self.voice_combo.current()
        if 0 <= idx < len(self.c.speaker.voices):
            self.c.set("tts.voice_id", self.c.speaker.voices[idx][0])
            self.c.speaker.test("Esta é a nova voz.")

    def _capture_key(self):
        self.key_btn.config(text="Aperte a tecla...")
        self.root.focus_force()

        def on_key(event):
            key = keysym_to_hotkey(event.keysym)
            self.root.unbind("<KeyPress>")
            self.c.set("voice.push_to_talk_key", key)
            self.key_lbl.config(text=key)
            self.key_btn.config(text="Trocar")
            self.c.say(f"Tecla de falar: {key}.")
            return "break"

        self.root.bind("<KeyPress>", on_key)

    def _countdown(self, seconds, then):
        def tick(n):
            if n <= 0:
                self.cal_status.config(text="Capturando...")
                then()
                return
            self.cal_status.config(text=f"Vá para o jogo! Capturando em {n}...")
            self.root.after(1000, tick, n - 1)
        tick(seconds)

    def _calibrate_auto(self):
        if self.c.vision is None:
            self.cal_status.config(text="Visão indisponível (bibliotecas não instaladas).")
            return
        self.cal_status.config(text="Calibrando em 5 s: deixe o jogo na tela.")
        self.c.calibrate_auto(delay=5, done=lambda r: self.ui_q.put(lambda: self._calibration_done(r)))

    def _calibrate_click(self):
        if self.c.vision is None:
            self.cal_status.config(text="Visão indisponível (bibliotecas não instaladas).")
            return

        def capture():
            def work():
                from .vision.calibrate import capture_screen
                img, offset = capture_screen(self.c.cfg["vision"].get("monitor", 1))
                self.ui_q.put(lambda: self._pick_corners(img, offset))
            threading.Thread(target=work, daemon=True).start()

        self._countdown(5, capture)

    def _pick_corners(self, img, offset):
        from .vision.calibrate import pick_rect_gui
        self.root.deiconify()
        self.root.lift()
        rect = pick_rect_gui(img, master=self.root)
        if not rect:
            self.cal_status.config(text="Calibração cancelada.")
            return
        self.cal_status.config(text="Ajustando o tamanho dos ícones...")

        def work():
            try:
                result = self.c.calibrate_with_rect(img, offset, rect)
            except Exception as exc:
                result = None
                print(f"[visão] erro na calibração: {exc}")
            self.ui_q.put(lambda: self._calibration_done(result))
        threading.Thread(target=work, daemon=True).start()

    def _calibration_done(self, result):
        if result is None:
            self.cal_status.config(text="Não consegui calibrar. Tente \"clicando nos cantos\".")
            return
        self.cal_status.config(text=f"Minimapa em {result['rect']}.\n{result['message']}")
        self._show_image_file(result["image"])

    def _snapshot(self):
        if self.c.vision is None or not self.c.cfg["vision"].get("minimap_rect"):
            self.cal_status.config(text="Calibre o minimapa primeiro.")
            return

        def work():
            try:
                img, found = self.c.vision.snapshot()
                msg = f"Vendo agora: {len(found)} campeão(ões)." if self.c.vision.ready else \
                    "Ícones da partida ainda não carregados (entre numa partida)."
            except Exception as exc:
                img, msg = None, f"Erro ao capturar: {exc}"
            self.ui_q.put(lambda: self._show_snapshot(img, msg))
        threading.Thread(target=work, daemon=True).start()

    def _show_snapshot(self, img, msg):
        self.cal_status.config(text=msg)
        if img is not None:
            self._show_array(img)

    def _show_image_file(self, path):
        try:
            import cv2
            img = cv2.imread(path)
            if img is not None:
                self._show_array(img)
        except Exception:
            pass

    def _show_array(self, img_bgr):
        try:
            import cv2
            from PIL import Image, ImageTk
        except ImportError:
            return
        self.preview.update_idletasks()
        size = max(160, min(self.preview.winfo_width(), self.preview.winfo_height()) - 8)
        rgb = cv2.cvtColor(cv2.resize(img_bgr, (size, size), interpolation=cv2.INTER_NEAREST), cv2.COLOR_BGR2RGB)
        self._preview_img = ImageTk.PhotoImage(Image.fromarray(rgb), master=self.root)
        self.preview.config(image=self._preview_img, text="")

    def _open(self, path):
        if hasattr(os, "startfile"):
            os.startfile(path)

    def _debounce(self, key, fn, ms=400):
        old = self._debounce_ids.get(key)
        if old:
            self.root.after_cancel(old)
        self._debounce_ids[key] = self.root.after(ms, fn)

    # ------------------------------------------------------------------
    # Atualização periódica
    # ------------------------------------------------------------------
    def _refresh_power(self):
        if self.c.enabled:
            self.power.config(text="●  LIGADO", bg=ACCENT, fg="#0b1a12", activebackground=ACCENT_DK)
            self.power_hint.config(text="clique para pausar")
        else:
            self.power.config(text="❚❚  PAUSADO", bg=OFF, fg=TEXT, activebackground="#4a5163")
            self.power_hint.config(text="clique para ligar")

    def _chip(self, key, text, color):
        dot, txt = self.chips[key]
        dot.config(fg=color)
        txt.config(text=text)

    def _append_log(self, line):
        low = line.lower()
        tag = "say" if "🔊" in line else "heard" if "🎤" in line else \
            "err" if ("erro" in low or "indispon" in low) else "sys"
        self.log.config(state="normal")
        self.log.insert("end", line + "\n", tag)
        lines = int(self.log.index("end-1c").split(".")[0])
        if lines > 600:
            self.log.delete("1.0", f"{lines - 500}.0")
        self.log.see("end")
        self.log.config(state="disabled")

    def refresh(self):
        while not self.ui_q.empty():
            try:
                self.ui_q.get_nowait()()
            except Exception as exc:
                print(f"[interface] {exc}")
        for _ in range(50):
            try:
                self._append_log(self.log_q.get_nowait())
            except queue.Empty:
                break

        st = self.c.status()
        self._refresh_power()
        if st["in_game"]:
            side = "azul" if st["team"] == "ORDER" else "vermelho"
            self.lbl_clock.config(text=clock(st["game_time"]))
            self.lbl_game.config(text=f"{st['champion']} · lado {side}")
            self.lbl_jg_name.config(text=st["enemy_jungler"] or "—")
            self.lbl_jg.config(text=st["jungler_info"] or "Ainda não foi visto.")
            extra = " · ".join(x for x in (st.get("economy"), st.get("rank") and "Maior elo: " + st["rank"]) if x)
            self.lbl_extra.config(text=extra)
            self._chip("jogo", f"Em partida {clock(st['game_time'])}", ACCENT)
        else:
            self.lbl_clock.config(text="--:--")
            self.lbl_game.config(text="Abra o LoL e entre numa partida; o assistente detecta sozinho.")
            self.lbl_jg_name.config(text="—")
            self.lbl_jg.config(text="Sem informação ainda.")
            self.lbl_extra.config(text="")
            self._chip("jogo", "Aguardando partida", OFF)
        self._chip("voz", "Voz" if st["tts"].startswith("ok") else f"Voz: {short(st['tts'])}",
                   state_color(st["tts"]))
        listening = " · ouvindo" if st["listening"] else ""
        self._chip("mic", f"Mic: {short(st['mic'])}{listening}", BLUE if listening else state_color(st["mic"]))
        self._chip("visao", f"Visão: {short(st['vision'])}", state_color(st["vision"]))
        self.mic_status.config(text=f"Estado: {st['mic']}{listening}")
        result = getattr(self.c.speaker, "test_result", "")
        if result and self.tts_result.cget("text") != result:
            self.tts_result.config(text=result, fg=BAD if result.startswith(("Sem voz", "Não")) else MUTED)
        if not self.cal_status.cget("text") and st["minimap_rect"]:
            self.cal_status.config(text=f"Minimapa calibrado em {st['minimap_rect']}.\n"
                                        f"Ícone: {st['icon_ratio']:.3f} da largura.")

        comp = self.c.competitive
        if comp:
            self.badge.config(text="MODO COMPETITIVO", bg="#16352a", fg=ACCENT)
            self.comp_frame.config(highlightbackground=ACCENT)
        else:
            self.badge.config(text="MODO LIVRE · RISCO", bg="#3a2c12", fg=WARN)
            self.comp_frame.config(highlightbackground=WARN)
        if comp and self.c.jungler_exception:
            note = "Modo competitivo: o minimapa é lido só para avisar onde o jungler inimigo aparece."
        elif comp:
            note = "A leitura do minimapa fica desligada no modo competitivo (regras da Riot)."
        else:
            note = ""
        self.mm_note.config(text=note)
        for target, (sw, title_lbl, desc_lbl, desc) in self.switch_rows.items():
            locked = self.c.is_locked(target)
            only_comp = target == "jungler_minimap" and not comp
            sw.set_disabled(locked or only_comp)
            title_lbl.config(fg=MUTED if (locked or only_comp) else TEXT)
            new_desc = "bloqueado no modo competitivo" if locked else \
                "só vale com o modo competitivo ligado" if only_comp else desc
            if desc_lbl.cget("text") != new_desc:
                desc_lbl.config(text=new_desc, fg=WARN if locked else MUTED)
                if new_desc and not desc_lbl.winfo_ismapped():
                    desc_lbl.pack(anchor="w")

        # Mudanças feitas por voz aparecem aqui também.
        for name, var in self.vars.items():
            kind, key = name.split(":", 1)
            if kind == "t":
                value = self.c.target_value(key)
            elif kind == "s":
                value = self.c.get(key)
            else:
                continue
            if var.get() != value:
                var.set(value)
        if self.c.speaker.voices and not self.voice_combo["values"]:
            self.voice_combo["values"] = [n for _, n in self.c.speaker.voices]
        ids = [v for v, _ in self.c.speaker.voices]
        current = self.c.get("tts.voice_id")
        if not current and getattr(self.c.speaker, "voice_name", ""):
            names = [n for _, n in self.c.speaker.voices]
            if self.c.speaker.voice_name in names and self.voice_combo.current() < 0:
                self.voice_combo.current(names.index(self.c.speaker.voice_name))
        elif current in ids and self.voice_combo.current() != ids.index(current):
            self.voice_combo.current(ids.index(current))
        self.key_lbl.config(text=self.c.get("voice.push_to_talk_key"))
        for draw in self._segment_draws:
            draw()
        self.rank_status.config(text=st.get("rank_status", "") if st["in_game"] or self.c.assistant.ranks.players
                                else "busca sozinho no começo da partida")
        self.eco_status.config(text=st.get("economy", "") if st["in_game"] else "")
        now = time.monotonic()
        if now - self._overlay_at >= 1.0:
            self._overlay_at = now
            try:
                self.overlay.update(self.c.assistant.overlay_data(), now)
            except Exception as exc:
                print(f"[overlay] {exc}")
        self.root.after(400, self.refresh)

    def run(self):
        self.c.start(background=True)
        self.root.after(200, self.refresh)
        self.root.mainloop()

    def close(self):
        self.overlay.destroy()
        self.c.stop()
        self.root.destroy()


def run_gui(controller, root_dir: str):
    app = App(controller, root_dir)
    writer = LogWriter(app.log_q, os.path.join(root_dir, "cache", "assistente.log"))
    sys.stdout = writer
    sys.stderr = writer
    print(f"--- {time.strftime('%d/%m/%Y %H:%M')} assistente aberto ---")
    app.run()
