"""Voz: síntese (TTS) e reconhecimento (STT) offline.

- TTS: pyttsx3 (Windows usa as vozes SAPI; instale a voz pt-BR "Maria").
- STT: Vosk com modelo pequeno em português, offline e com baixa latência.
- Push-to-talk: biblioteca `keyboard` (segure a tecla, fale, solte).

Todas as dependências são opcionais: sem elas o programa funciona em modo texto.
"""

import json
import queue
import threading
import time

from .util import clock


class Speaker:
    """Fila de falas em uma thread própria, com descarte de avisos repetidos ou velhos."""

    def __init__(self, cfg: dict, min_gap: float = 20.0):
        self.cfg = cfg
        self.min_gap = min_gap
        self.muted = False
        self.last_text = ""
        self._recent: dict[str, float] = {}
        self._queue: "queue.PriorityQueue" = queue.PriorityQueue()
        self._counter = 0
        self._engine_ok = False
        self._thread = None
        if cfg.get("enabled", True):
            self._thread = threading.Thread(target=self._run, daemon=True)
            self._thread.start()

    def say(self, text: str, key: str | None = None, priority: int = 5, game_time: float | None = None,
            force: bool = False):
        """priority: menor = mais urgente. key: evita repetir o mesmo aviso em sequência."""
        now = time.monotonic()
        if key and not force:
            last = self._recent.get(key)
            if last is not None and now - last < self.min_gap:
                return
            self._recent[key] = now
        stamp = f"[{clock(game_time)}] " if game_time is not None else ""
        print(f"{stamp}🔊 {text}", flush=True)
        self.last_text = text
        if self.muted or self._thread is None:
            return
        self._counter += 1
        self._queue.put((priority, self._counter, now, text))

    def _run(self):
        try:
            try:
                import pythoncom  # noqa: F401  (Windows: COM na thread do TTS)
                pythoncom.CoInitialize()
            except Exception:
                pass
            import pyttsx3
            engine = pyttsx3.init()
            engine.setProperty("rate", self.cfg.get("rate", 200))
            engine.setProperty("volume", self.cfg.get("volume", 1.0))
            hints = [h.lower() for h in self.cfg.get("voice_hints", [])]
            for voice in engine.getProperty("voices"):
                desc = f"{voice.id} {voice.name} {getattr(voice, 'languages', '')}".lower()
                if any(h in desc for h in hints):
                    engine.setProperty("voice", voice.id)
                    break
            self._engine_ok = True
        except Exception as exc:  # sem pyttsx3 / sem driver de voz
            print(f"[voz] TTS indisponível ({exc}). Os avisos aparecem só no console.")
            return
        max_age = self.cfg.get("max_queue_age", 8)
        while True:
            priority, _, created, text = self._queue.get()
            if priority > 1 and time.monotonic() - created > max_age:
                continue
            try:
                engine.say(text)
                engine.runAndWait()
            except Exception as exc:
                print(f"[voz] erro no TTS: {exc}")


class VoiceListener:
    """Escuta o microfone com Vosk e entrega o texto reconhecido ao callback."""

    def __init__(self, cfg: dict, on_text, vocabulary: list[str] | None = None):
        self.cfg = cfg
        self.on_text = on_text
        self.vocabulary = vocabulary
        self._thread = None
        self.running = False

    def start(self) -> bool:
        try:
            import sounddevice  # noqa: F401
            import vosk  # noqa: F401
        except ImportError as exc:
            print(f"[voz] Reconhecimento de voz indisponível ({exc}). Use comandos digitados.")
            return False
        if self.cfg.get("mode") == "push_to_talk":
            try:
                import keyboard  # noqa: F401
            except ImportError:
                print("[voz] Biblioteca 'keyboard' ausente: usando modo contínuo.")
                self.cfg["mode"] = "continuous"
        self.running = True
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        return True

    def _make_recognizer(self, model):
        import vosk
        rate = self.cfg.get("sample_rate", 16000)
        if self.cfg.get("use_grammar", True) and self.vocabulary:
            grammar = json.dumps(self.vocabulary + ["[unk]"], ensure_ascii=False)
            return vosk.KaldiRecognizer(model, rate, grammar)
        return vosk.KaldiRecognizer(model, rate)

    def _run(self):
        import sounddevice as sd
        import vosk

        vosk.SetLogLevel(-1)
        path = self.cfg.get("vosk_model_path")
        try:
            model = vosk.Model(path)
        except Exception as exc:
            print(f"[voz] Não consegui abrir o modelo Vosk em '{path}': {exc}")
            print("[voz] Baixe o modelo pt-BR (veja o README). Seguindo só com comandos digitados.")
            return
        rec = self._make_recognizer(model)
        audio: "queue.Queue[bytes]" = queue.Queue()
        rate = self.cfg.get("sample_rate", 16000)

        def callback(indata, frames, t, status):
            audio.put(bytes(indata))

        ptt = self.cfg.get("mode") == "push_to_talk"
        key = self.cfg.get("push_to_talk_key", "caps lock")
        if ptt:
            import keyboard
            print(f"[voz] Segure '{key}' para falar.")
        else:
            print("[voz] Ouvindo continuamente.")

        was_pressed = False
        with sd.RawInputStream(samplerate=rate, blocksize=4000, dtype="int16", channels=1,
                               device=self.cfg.get("input_device"), callback=callback):
            while self.running:
                data = audio.get()
                if ptt:
                    pressed = keyboard.is_pressed(key)
                    if pressed:
                        rec.AcceptWaveform(data)
                    elif was_pressed:
                        self._emit(rec.FinalResult())
                        rec = self._make_recognizer(model)
                    was_pressed = pressed
                elif rec.AcceptWaveform(data):
                    self._emit(rec.Result())

    def _emit(self, result_json: str):
        text = json.loads(result_json).get("text", "").replace("[unk]", "").strip()
        if text:
            self.on_text(text)

    def stop(self):
        self.running = False
