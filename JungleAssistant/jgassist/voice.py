"""Voz: síntese (TTS) e reconhecimento (STT) offline.

- TTS: voz do Windows (SAPI) direto, com PowerShell e pyttsx3 como reserva (tts.py).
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
    """Fila de falas em uma thread própria, com descarte de avisos repetidos ou velhos.

    Usa o primeiro motor de fala que funcionar (veja tts.py). Se um motor der erro ao
    falar, passa para o próximo e repete a fala.
    """

    def __init__(self, cfg: dict, min_gap: float = 20.0, backends=None):
        self.cfg = cfg
        self.min_gap = min_gap
        self.muted = False
        self.last_text = ""
        self.listeners = []          # funções chamadas a cada fala: f(texto, tempo_de_jogo)
        self.voices: list[tuple[str, str]] = []
        self.status = "iniciando"
        self.backend_name = ""
        self.voice_name = ""
        self.last_error = ""
        self.test_result = ""        # resultado do botão "Testar voz"
        self._backends = backends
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
        self._put(priority, text, group)

    def test(self, text: str = "Teste de voz. Dragão nasce em 30 segundos.") -> str:
        """Fala mesmo com a voz desligada ou em silêncio. Devolve o que mostrar na tela."""
        if self.status.startswith("indisponível"):
            self.test_result = f"Sem voz: {self.status}. {self.last_error}".strip()
            return self.test_result
        notes = []
        if not self.cfg.get("enabled", True):
            notes.append("a fala dos avisos está desligada (este teste fala assim mesmo)")
        if self.muted:
            notes.append("o assistente está em silêncio; diga \"pode falar\"")
        if float(self.cfg.get("volume", 1.0)) < 0.3:
            notes.append("o volume do assistente está baixo")
        self.test_result = "Falando..." + (" Atenção: " + "; ".join(notes) + "." if notes else "")
        print(f"🔊 {text}", flush=True)
        self._put(-1, text, "__test__")
        return self.test_result

    def _put(self, priority, text, group):
        self._counter += 1
        if group:
            self._latest[group] = self._counter
        self._queue.put((priority, self._counter, time.monotonic(), text, group))

    def configure(self):
        """Reaplica volume, velocidade e voz do config (vale para a próxima fala)."""
        self._counter += 1
        self._queue.put((_CONTROL, self._counter, time.monotonic(), None, None))

    # ------------------------------------------------------------------
    def _apply(self, engine):
        from .tts import pick_voice
        wanted = pick_voice(self.voices, self.cfg.get("voice_id"), self.cfg.get("voice_hints"))
        engine.apply(self.cfg.get("rate", 200), self.cfg.get("volume", 1.0), wanted)
        self.voice_name = engine.current_name()
        self.status = f"ok: {self.voice_name}"

    def _start_engine(self, skip=0):
        """Liga o primeiro motor que funcionar, a partir da posição `skip` da lista."""
        from .tts import candidates
        options = self._backends if self._backends is not None else candidates()
        errors = []
        for i, (label, make) in enumerate(options):
            if i < skip:
                continue
            try:
                engine = make()
                self.voices = engine.voices()
                self.backend_name = label
                self._apply(engine)
                print(f"[voz] Fala pelo {label}, voz: {self.voice_name}.")
                return engine, i
            except Exception as exc:
                errors.append(f"{label}: {exc}")
        self.last_error = " | ".join(errors)[:400]
        self.status = "indisponível (nenhum motor de voz funcionou)"
        print(f"[voz] TTS {self.status}. Os avisos aparecem só na tela. Detalhes: {self.last_error}")
        return None, len(options)

    def _run(self):
        engine, index = self._start_engine()
        while engine is not None:
            priority, counter, created, text, group = self._queue.get()
            if priority == _CONTROL:
                try:
                    self._apply(engine)
                except Exception as exc:
                    print(f"[voz] erro ao aplicar a voz: {exc}")
                continue
            age = time.monotonic() - created
            if group and group != "__test__" and (self._latest.get(group) != counter or age > 5):
                continue   # já existe uma posição mais nova (ou esta ficou velha demais)
            if priority > 1 and age > self.cfg.get("max_queue_age", 8):
                continue
            while engine is not None:
                started = time.monotonic()
                try:
                    engine.speak(text)
                    if group == "__test__":
                        self.test_result = (f"Falou pelo {self.backend_name} com a voz {self.voice_name} "
                                            f"({time.monotonic() - started:.1f} s). Se não ouviu nada, confira o "
                                            "volume e a saída de som do Windows.")
                    break
                except Exception as exc:
                    self.last_error = f"{self.backend_name}: {exc}"
                    print(f"[voz] erro no {self.backend_name}: {exc}. Tentando outro jeito de falar...")
                    engine, index = self._start_engine(skip=index + 1)
                    if engine is None and group == "__test__":
                        self.test_result = f"Não consegui falar. {self.last_error}"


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
