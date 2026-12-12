"""Interface gráfica: ligar/desligar, avisos, voz, microfone e calibração do minimapa.

Tudo o que se muda aqui também pode ser mudado por voz (ex.: "desligar feitiços",
"mais alto", "calibrar minimapa") e fica salvo no config.json.
"""

import os
import queue
import sys
import threading
import time
import tkinter as tk
from tkinter import ttk

from .util import clock

GREEN, GRAY, RED, DARK = "#2e7d32", "#757575", "#c62828", "#1b1f24"

TOGGLES = [
    ("Jogo e decisão", [
        ("advisor", "Conselhos automáticos (gank, objetivo, troca de lado)"),
        ("jungler", "Rastreio do jungler inimigo"),
        ("camps", "Timers dos campos (seus e do inimigo)"),
        ("objectives", "Timers de objetivos (dragão, vastilarvas, arauto, barão)"),
        ("spells", "Timers de feitiços inimigos (informados por voz)"),
    ]),
    ("Visão da tela", [
        ("vision", "Ler o minimapa (precisa calibrar)"),
        ("mia", "Laner inimigo sumido do minimapa"),
        ("danger", "Jungler inimigo perto de você"),
        ("ally_health", "Aliado perto com pouca vida (experimental)"),
    ]),
]

VOICE_HELP = (
    "Durante o jogo: fiz azul · azul inimigo · mid sem flash · jungler inimigo top · "
    "o que eu faço · dragão · tempos · feitiços · onde está o jungler\n"
    "Configurar por voz: pausar · continuar · desligar feitiços · ligar visão · desligar sumidos · "
    "mais alto · mais baixo · mais rápido · mais devagar · modo contínuo · modo tecla · "
    "calibrar minimapa · configurações"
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


class App:
    def __init__(self, controller, root_dir: str):
        self.c = controller
        self.root_dir = root_dir
        self.log_q: "queue.Queue[str]" = queue.Queue()
        self.ui_q: "queue.Queue" = queue.Queue()      # funções a rodar na thread da interface
        self.root = tk.Tk()
        self.root.title("Assistente de Jungle")
        self.root.geometry("880x740")
        self.root.minsize(760, 620)
        try:
            self.root.iconbitmap(os.path.join(root_dir, "assets", "icone.ico"))
        except Exception:
            pass
        self.vars: dict[str, tk.Variable] = {}
        self._preview_img = None
        self._build()
        self.root.protocol("WM_DELETE_WINDOW", self.close)

    # ------------------------------------------------------------------
    def _build(self):
        style = ttk.Style(self.root)
        try:
            style.theme_use("vista" if sys.platform == "win32" else "clam")
        except tk.TclError:
            pass

        top = tk.Frame(self.root, bg=DARK, padx=12, pady=10)
        top.pack(fill="x")
        self.power = tk.Button(top, width=14, font=("Segoe UI", 13, "bold"), fg="white", relief="flat",
                               command=self.toggle_power, cursor="hand2")
        self.power.pack(side="left")
        info = tk.Frame(top, bg=DARK, padx=14)
        info.pack(side="left", fill="x", expand=True)
        self.lbl_game = tk.Label(info, bg=DARK, fg="white", font=("Segoe UI", 11, "bold"), anchor="w")
        self.lbl_game.pack(fill="x")
        self.lbl_jg = tk.Label(info, bg=DARK, fg="#cfd8dc", anchor="w")
        self.lbl_jg.pack(fill="x")
        self.lbl_sys = tk.Label(info, bg=DARK, fg="#90a4ae", anchor="w", font=("Segoe UI", 9))
        self.lbl_sys.pack(fill="x")

        nb = ttk.Notebook(self.root)
        nb.pack(fill="both", expand=True, padx=8, pady=8)
        nb.add(self._tab_panel(nb), text="Painel")
        nb.add(self._tab_alerts(nb), text="Avisos")
        nb.add(self._tab_voice(nb), text="Voz e microfone")
        nb.add(self._tab_minimap(nb), text="Minimapa")
        nb.add(self._tab_advanced(nb), text="Avançado")

    def _tab_panel(self, nb):
        f = ttk.Frame(nb, padding=8)
        quick = ttk.Frame(f)
        quick.pack(fill="x")
        for text, cmd in [("O que eu faço?", "o que eu faço"), ("Tempos", "tempos"), ("Feitiços", "feitiços"),
                          ("Onde está o jungler?", "onde está o jungler"), ("Dragão", "dragão"),
                          ("Configurações", "configurações")]:
            ttk.Button(quick, text=text, command=lambda c=cmd: self.c.assistant.submit(c)).pack(side="left", padx=2)
        self.log = tk.Text(f, height=20, wrap="word", state="disabled", font=("Consolas", 10),
                           bg="#fafafa")
        self.log.pack(fill="both", expand=True, pady=6)
        self.log.tag_config("say", foreground="#1b5e20")
        self.log.tag_config("heard", foreground="#0d47a1")
        self.log.tag_config("sys", foreground="#757575")
        entry_row = ttk.Frame(f)
        entry_row.pack(fill="x")
        ttk.Label(entry_row, text="Comando:").pack(side="left")
        self.entry = ttk.Entry(entry_row)
        self.entry.pack(side="left", fill="x", expand=True, padx=6)
        self.entry.bind("<Return>", self._send_entry)
        ttk.Button(entry_row, text="Enviar", command=self._send_entry).pack(side="left")
        ttk.Label(f, text=VOICE_HELP, wraplength=840, foreground="#555", justify="left").pack(fill="x", pady=(6, 0))
        return f

    def _toggle_var(self, target):
        var = tk.BooleanVar(value=self.c.target_value(target))
        self.vars[f"t:{target}"] = var
        return var

    def _tab_alerts(self, nb):
        f = ttk.Frame(nb, padding=12)
        for title, items in TOGGLES:
            box = ttk.LabelFrame(f, text=title, padding=8)
            box.pack(fill="x", pady=4)
            for target, label in items:
                var = self._toggle_var(target)
                ttk.Checkbutton(box, text=label, variable=var,
                                command=lambda t=target, v=var: self.c.set_target(t, v.get())).pack(anchor="w")
        nums = ttk.LabelFrame(f, text="Tempos dos avisos (segundos)", padding=8)
        nums.pack(fill="x", pady=4)
        self._spin(nums, "Laner é 'sumido' depois de", "vision.mia_seconds", 3, 30, 0)
        self._spin(nums, "Avisar campo nascendo com antecedência de", "alerts.camp_lead", 5, 60, 1)
        self._spin(nums, "Conselho automático no máximo a cada", "alerts.advisor_interval", 15, 180, 2)
        ttk.Label(f, foreground="#8d6e63", wraplength=760, text=(
            "Timers de feitiços inimigos e avisos tirados do minimapa ficam numa zona cinzenta da "
            "política da Riot. Desligue se preferir jogar ranqueada sem eles.")).pack(fill="x", pady=6)
        return f

    def _spin(self, parent, label, path, lo, hi, row):
        ttk.Label(parent, text=label).grid(row=row, column=0, sticky="w", pady=2)
        var = tk.IntVar(value=int(self.c.get(path) or lo))
        self.vars[f"n:{path}"] = var
        sp = ttk.Spinbox(parent, from_=lo, to=hi, width=6, textvariable=var,
                         command=lambda: self.c.set(path, int(var.get())))
        sp.grid(row=row, column=1, padx=8)
        sp.bind("<FocusOut>", lambda _e: self._safe_set_int(path, var))
        sp.bind("<Return>", lambda _e: self._safe_set_int(path, var))

    def _safe_set_int(self, path, var):
        try:
            self.c.set(path, int(var.get()))
        except (tk.TclError, ValueError):
            var.set(int(self.c.get(path) or 0))

    def _tab_voice(self, nb):
        f = ttk.Frame(nb, padding=12)
        speak = ttk.LabelFrame(f, text="Fala do assistente", padding=8)
        speak.pack(fill="x", pady=4)
        var = self._toggle_var("tts")
        ttk.Checkbutton(speak, text="Falar os avisos em voz alta", variable=var,
                        command=lambda: self.c.set_target("tts", var.get())).grid(row=0, column=0, columnspan=3, sticky="w")
        ttk.Label(speak, text="Voz:").grid(row=1, column=0, sticky="w")
        self.voice_combo = ttk.Combobox(speak, state="readonly", width=48)
        self.voice_combo.grid(row=1, column=1, sticky="w", padx=6, pady=2)
        self.voice_combo.bind("<<ComboboxSelected>>", self._voice_selected)
        ttk.Label(speak, text="Volume:").grid(row=2, column=0, sticky="w")
        self.vol = tk.DoubleVar(value=float(self.c.get("tts.volume") or 1.0))
        ttk.Scale(speak, from_=0.1, to=1.0, variable=self.vol, length=260,
                  command=lambda _v: self._debounce("vol", lambda: self.c.set("tts.volume", round(self.vol.get(), 2)))
                  ).grid(row=2, column=1, sticky="w", padx=6)
        ttk.Label(speak, text="Velocidade:").grid(row=3, column=0, sticky="w")
        self.rate = tk.IntVar(value=int(self.c.get("tts.rate") or 200))
        ttk.Scale(speak, from_=120, to=320, variable=self.rate, length=260,
                  command=lambda _v: self._debounce("rate", lambda: self.c.set("tts.rate", int(self.rate.get())))
                  ).grid(row=3, column=1, sticky="w", padx=6)
        ttk.Button(speak, text="Testar voz", command=lambda: self.c.say("Dragão nasce em 30 segundos.")
                   ).grid(row=1, column=2, rowspan=3, padx=8)

        mic = ttk.LabelFrame(f, text="Microfone (comandos de voz)", padding=8)
        mic.pack(fill="x", pady=4)
        mvar = self._toggle_var("mic")
        ttk.Checkbutton(mic, text="Ouvir comandos de voz", variable=mvar,
                        command=lambda: self.c.set_target("mic", mvar.get())).grid(row=0, column=0, columnspan=3, sticky="w")
        self.mode = tk.StringVar(value=self.c.get("voice.mode") or "push_to_talk")
        self.vars["s:voice.mode"] = self.mode
        ttk.Radiobutton(mic, text="Segurar uma tecla para falar", value="push_to_talk", variable=self.mode,
                        command=lambda: self.c.set("voice.mode", self.mode.get())).grid(row=1, column=0, sticky="w")
        ttk.Radiobutton(mic, text="Sempre ouvindo", value="continuous", variable=self.mode,
                        command=lambda: self.c.set("voice.mode", self.mode.get())).grid(row=2, column=0, sticky="w")
        ttk.Label(mic, text="Tecla:").grid(row=1, column=1, sticky="e", padx=(20, 4))
        self.key_lbl = ttk.Label(mic, text=self.c.get("voice.push_to_talk_key"), font=("Segoe UI", 10, "bold"))
        self.key_lbl.grid(row=1, column=2, sticky="w")
        self.key_btn = ttk.Button(mic, text="Trocar tecla", command=self._capture_key)
        self.key_btn.grid(row=1, column=3, padx=6)
        self.mic_status = ttk.Label(mic, text="", foreground="#555")
        self.mic_status.grid(row=3, column=0, columnspan=4, sticky="w", pady=(6, 0))
        return f

    def _tab_minimap(self, nb):
        f = ttk.Frame(nb, padding=12)
        left = ttk.Frame(f)
        left.pack(side="left", fill="y")
        ttk.Label(left, text="Use o LoL em modo Sem bordas e esteja\ndentro de uma partida (prática serve).",
                  justify="left").pack(anchor="w", pady=(0, 8))
        ttk.Button(left, text="Calibrar automático (5 s)", command=self._calibrate_auto).pack(fill="x", pady=2)
        ttk.Button(left, text="Calibrar clicando nos cantos (5 s)", command=self._calibrate_click).pack(fill="x", pady=2)
        ttk.Button(left, text="Ver o que a visão enxerga agora", command=self._snapshot).pack(fill="x", pady=2)
        ttk.Label(left, text="Por voz: \"calibrar minimapa\"", foreground="#555").pack(anchor="w", pady=(4, 10))
        ttk.Label(left, text="Sensibilidade da detecção:").pack(anchor="w")
        self.thr = tk.DoubleVar(value=float(self.c.get("vision.match_threshold") or 0.62))
        ttk.Scale(left, from_=0.85, to=0.45, variable=self.thr, length=220,
                  command=lambda _v: self._debounce("thr", lambda: self.c.set(
                      "vision.match_threshold", round(self.thr.get(), 3)))).pack(anchor="w")
        ttk.Label(left, text="← menos alarmes falsos     mais detecções →", foreground="#555",
                  font=("Segoe UI", 8)).pack(anchor="w")
        self.cal_status = ttk.Label(left, text="", wraplength=260, justify="left")
        self.cal_status.pack(anchor="w", pady=10)
        self.preview = tk.Label(f, bg="#263238", text="(prévia do minimapa)", fg="white")
        self.preview.pack(side="left", padx=12, fill="both", expand=True)
        return f

    def _tab_advanced(self, nb):
        f = ttk.Frame(nb, padding=12)
        box = ttk.LabelFrame(f, text="Tempo que seu time leva para matar cada objetivo (s)", padding=8)
        box.pack(fill="x", pady=4)
        for i, (obj, label) in enumerate([("dragon", "Dragão"), ("grubs", "Vastilarvas"),
                                          ("herald", "Arauto"), ("baron", "Barão")]):
            self._spin(box, label, f"objective_kill_time.{obj}", 10, 120, i)
        rec = ttk.LabelFrame(f, text="Voltar à base antes do objetivo", padding=8)
        rec.pack(fill="x", pady=4)
        self._spin(rec, "Sugerir com ouro a partir de", "recall.gold", 300, 4000, 0)
        start = ttk.LabelFrame(f, text="Ao abrir", padding=8)
        start.pack(fill="x", pady=4)
        ttk.Label(start, text="O assistente abre ligado ou pausado conforme você deixou da última vez.").pack(anchor="w")
        ttk.Button(f, text="Abrir pasta do assistente (config.json, logs)",
                   command=lambda: self._open(self.root_dir)).pack(anchor="w", pady=10)
        ttk.Label(f, foreground="#555", wraplength=760, text=(
            "Os tempos de nascimento de campos e objetivos ficam em config.json (veja config.padrao.json). "
            "Confira no patch atual.")).pack(anchor="w")
        return f

    # ------------------------------------------------------------------
    # Ações
    # ------------------------------------------------------------------
    def toggle_power(self):
        self.c.set_enabled(not self.c.enabled)
        self._refresh_power()

    def _send_entry(self, _event=None):
        text = self.entry.get().strip()
        if text:
            self.c.assistant.submit(text)
            self.entry.delete(0, "end")

    def _voice_selected(self, _event=None):
        idx = self.voice_combo.current()
        if 0 <= idx < len(self.c.speaker.voices):
            self.c.set("tts.voice_id", self.c.speaker.voices[idx][0])
            self.c.say("Esta é a nova voz.")

    def _capture_key(self):
        self.key_btn.config(text="Aperte a tecla...")
        self.root.focus_force()

        def on_key(event):
            key = keysym_to_hotkey(event.keysym)
            self.root.unbind("<KeyPress>")
            self.c.set("voice.push_to_talk_key", key)
            self.key_lbl.config(text=key)
            self.key_btn.config(text="Trocar tecla")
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
            self.cal_status.config(text="Não consegui calibrar. Tente 'clicando nos cantos'.")
            return
        self.cal_status.config(text=f"Minimapa: {result['rect']}\n{result['message']}")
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
        size = 360
        rgb = cv2.cvtColor(cv2.resize(img_bgr, (size, size), interpolation=cv2.INTER_NEAREST), cv2.COLOR_BGR2RGB)
        self._preview_img = ImageTk.PhotoImage(Image.fromarray(rgb), master=self.root)
        self.preview.config(image=self._preview_img, text="", width=size, height=size)

    def _open(self, path):
        if hasattr(os, "startfile"):
            os.startfile(path)

    _debounce_ids: dict = {}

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
            self.power.config(text="● LIGADO", bg=GREEN, activebackground=GREEN)
        else:
            self.power.config(text="■ PAUSADO", bg=GRAY, activebackground=GRAY)

    def _append_log(self, line):
        tag = "say" if "🔊" in line else "heard" if "🎤" in line else "sys"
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
            self.lbl_game.config(text=f"Em partida {clock(st['game_time'])} · você: {st['champion']} (lado {side})")
            self.lbl_jg.config(text=st["jungler_info"] or f"Jungler inimigo: {st['enemy_jungler']}")
        else:
            self.lbl_game.config(text="Aguardando partida…")
            self.lbl_jg.config(text="Abra o LoL e entre numa partida; o assistente detecta sozinho.")
        talk = " · 🎙 OUVINDO" if st["listening"] else ""
        self.lbl_sys.config(text=f"Voz: {st['tts']} · Microfone: {st['mic']}{talk} · Visão: {st['vision']}")
        self.mic_status.config(text=f"Estado: {st['mic']}{talk}")
        if not self.cal_status.cget("text") and st["minimap_rect"]:
            self.cal_status.config(text=f"Minimapa calibrado: {st['minimap_rect']}\n"
                                        f"Ícone: {st['icon_ratio']:.3f} da largura")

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
            names = [n for _, n in self.c.speaker.voices]
            self.voice_combo["values"] = names
            current = self.c.get("tts.voice_id")
            ids = [v for v, _ in self.c.speaker.voices]
            if current in ids:
                self.voice_combo.current(ids.index(current))
        self.key_lbl.config(text=self.c.get("voice.push_to_talk_key"))
        self.root.after(400, self.refresh)

    def run(self):
        self.c.start(background=True)
        self.root.after(200, self.refresh)
        self.root.mainloop()

    def close(self):
        self.c.stop()
        self.root.destroy()


def run_gui(controller, root_dir: str):
    app = App(controller, root_dir)
    writer = LogWriter(app.log_q, os.path.join(root_dir, "cache", "assistente.log"))
    sys.stdout = writer
    sys.stderr = writer
    print(f"--- {time.strftime('%d/%m/%Y %H:%M')} assistente aberto ---")
    app.run()
