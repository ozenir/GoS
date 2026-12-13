"""Voz: síntese (TTS) e reconhecimento (STT) offline.

- TTS: pyttsx3 (Windows usa as vozes SAPI; instale a voz pt-BR "Maria").
- STT: Vosk com modelo pequeno em português, offline e com baixa latência.
- Push-to-talk: biblioteca `keyboard` (segure a tecla, fale, solte).

Todas as dependências são opcionais: sem elas o programa funciona em modo texto.
Volume, velocidade, voz, tecla e modo podem ser trocados com o programa rodando.
"""

import json
import queue
import threading
import time

from .util import clock

_CONTROL = -100   # prioridade dos comandos internos da fila de fala


class Speaker:
    """Fila de falas em uma thread própria, com descarte de avisos repetidos ou velhos."""

    def __init__(self, cfg: dict, min_gap: float = 20.0):
        self.cfg = cfg
        self.min_gap = min_gap
        self.muted = False
        self.last_text = ""
        self.listeners = []          # funções chamadas a cada fala: f(texto, tempo_de_jogo)
        self.voices: list[tuple[str, str]] = []
        self.status = "iniciando"
        self._recent: dict[str, float] = {}
        self._queue: "queue.PriorityQueue" = queue.PriorityQueue()
        self._counter = 0
        self._latest: dict[str, int] = {}
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def say(self, text: str, key: str | None = None, priority: int = 5, game_time: float | None = None,
            force: bool = False, group: str | None = None):
        """priority: menor = mais urgente. key: evita repetir o mesmo aviso em sequência.

        group: avisos do mesmo grupo se substituem (ex.: posição do jungler). Se um mais
        novo entrar na fila antes do antigo ser falado, o antigo é descartado.
        """
        now = time.monotonic()
        if key and not force:
            last = self._recent.get(key)
            if last is not None and now - last < self.min_gap:
                return
            self._recent[key] = now
        stamp = f"[{clock(game_time)}] " if game_time is not None else ""
        print(f"{stamp}🔊 {text}", flush=True)
        self.last_text = text
        for fn in list(self.listeners):
            try:
                fn(text, game_time)
            except Exception:
                pass
        if self.muted or not self.cfg.get("enabled", True) or self.status.startswith("indisponível"):
            return
        self._counter += 1
        if group:
            self._latest[group] = self._counter
        self._queue.put((priority, self._counter, now, text, group))

    def configure(self):
        """Reaplica volume, velocidade e voz do config (vale para a próxima fala)."""
        self._counter += 1
        self._queue.put((_CONTROL, self._counter, time.monotonic(), None, None))

    def _apply(self, engine):
        engine.setProperty("rate", int(self.cfg.get("rate", 200)))
        engine.setProperty("volume", float(self.cfg.get("volume", 1.0)))
        wanted = self.cfg.get("voice_id")
        ids = [v[0] for v in self.voices]
        if wanted and wanted in ids:
            engine.setProperty("voice", wanted)
            return
        hints = [h.lower() for h in self.cfg.get("voice_hints", [])]
        for vid, name in self.voices:
            if any(h in f"{vid} {name}".lower() for h in hints):
                engine.setProperty("voice", vid)
                return

    def _run(self):
        try:
            try:
                import pythoncom  # Windows: COM na thread do TTS
                pythoncom.CoInitialize()
            except Exception:
                pass
            import pyttsx3
            engine = pyttsx3.init()
            self.voices = [(v.id, v.name) for v in engine.getProperty("voices")]
            self._apply(engine)
            self.status = "ok"
        except Exception as exc:  # sem pyttsx3 / sem driver de voz
            self.status = f"indisponível ({exc})"
            print(f"[voz] TTS {self.status}. Os avisos aparecem só na tela.")
            return
        while True:
            priority, counter, created, text, group = self._queue.get()
            if priority == _CONTROL:
                self._apply(engine)
                continue
            age = time.monotonic() - created
            if group and (self._latest.get(group) != counter or age > 5):
                continue   # já existe uma posição mais nova (ou esta ficou velha demais)
            if priority > 1 and age > self.cfg.get("max_queue_age", 8):
                continue
            try:
                engine.say(text)
                engine.runAndWait()
            except Exception as exc:
                print(f"[voz] erro no TTS: {exc}")


class VoiceListener:
    """Escuta o microfone com Vosk e entrega o texto reconhecido ao callback.

    O modo (tecla ou contínuo) e a tecla são lidos do config a cada bloco de áudio,
    então dá para mudar com o programa rodando.
    """

    def __init__(self, cfg: dict, on_text, vocabulary: list[str] | None = None):
        self.cfg = cfg
        self.on_text = on_text
        self.vocabulary = vocabulary
        self._thread = None
        self.running = False
        self.status = "desligado"
        self.listening = False      # True enquanto a tecla está apertada

    def start(self) -> bool:
        if self.running:
            return True
        try:
            import sounddevice  # noqa: F401
            import vosk  # noqa: F401
        except ImportError as exc:
            self.status = f"indisponível ({exc.name} não instalado)"
            print(f"[voz] Reconhecimento de voz {self.status}. Use comandos digitados.")
            return False
        self.running = True
        self.status = "carregando modelo"
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        return True

    def stop(self):
        self.running = False
        if self._thread is not None:
            self._thread.join(timeout=3)
            self._thread = None
        self.status = "desligado"
        self.listening = False

    def _make_recognizer(self, model):
        import vosk
        rate = self.cfg.get("sample_rate", 16000)
        if self.cfg.get("use_grammar", True) and self.vocabulary:
            grammar = json.dumps(self.vocabulary + ["[unk]"], ensure_ascii=False)
            return vosk.KaldiRecognizer(model, rate, grammar)
        return vosk.KaldiRecognizer(model, rate)

    def _key_pressed(self) -> bool:
        try:
            import keyboard
            return keyboard.is_pressed(self.cfg.get("push_to_talk_key", "caps lock"))
        except Exception:
            return False

    def _run(self):
        import sounddevice as sd
        import vosk

        vosk.SetLogLevel(-1)
        path = self.cfg.get("vosk_model_path")
        try:
            model = vosk.Model(path)
        except Exception as exc:
            self.status = "modelo de voz não encontrado"
            self.running = False
            print(f"[voz] Não consegui abrir o modelo Vosk em '{path}': {exc}")
            return
        rec = self._make_recognizer(model)
        audio: "queue.Queue[bytes]" = queue.Queue()

        def callback(indata, frames, t, status):
            audio.put(bytes(indata))

        was_pressed = False
        try:
            with sd.RawInputStream(samplerate=self.cfg.get("sample_rate", 16000), blocksize=4000, dtype="int16",
                                   channels=1, device=self.cfg.get("input_device"), callback=callback):
                while self.running:
                    try:
                        data = audio.get(timeout=0.5)
                    except queue.Empty:
                        continue
                    ptt = self.cfg.get("mode") == "push_to_talk"
                    if ptt:
                        self.status = f"segure '{self.cfg.get('push_to_talk_key')}' para falar"
                        pressed = self._key_pressed()
                        self.listening = pressed
                        if pressed:
                            rec.AcceptWaveform(data)
                        elif was_pressed:
                            self._emit(rec.FinalResult())
                            rec = self._make_recognizer(model)
                        was_pressed = pressed
                    else:
                        self.status = "ouvindo sempre"
                        self.listening = True
                        if rec.AcceptWaveform(data):
                            self._emit(rec.Result())
        except Exception as exc:
            self.status = f"erro no microfone: {exc}"
            print(f"[voz] {self.status}")
        self.running = False

    def _emit(self, result_json: str):
        text = json.loads(result_json).get("text", "").replace("[unk]", "").strip()
        if text:
            self.on_text(text)
