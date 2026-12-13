"""Controlador: liga as peças (assistente, voz, microfone, visão) e aplica configurações ao vivo.

É usado pela interface gráfica e pelos comandos de voz de configuração, para que
os dois façam exatamente a mesma coisa e salvem no mesmo config.json.
"""

import os
import threading
import time

from .app import Assistant
from .commands import vocabulary
from .config import get_path, save_user_config, set_path
from .assets import Assets
from .ddragon import StaticData
from .live_client import LiveClient
from .voice import Speaker, VoiceListener

# Alvos de "ligar/desligar" (voz e interface) -> caminhos no config.
TARGETS = {
    "vision": ["vision.enabled"],
    "spells": ["features.enemy_spell_timers"],
    "advisor": ["features.advisor"],
    "camps": ["features.camp_timers"],
    "enemy_camps": ["features.enemy_camp_timers"],
    "objectives": ["features.objective_timers"],
    "jungler": ["features.jungler_tracker", "vision.alerts.jungler"],
    "mia": ["vision.alerts.mia"],
    "danger": ["vision.alerts.danger"],
    "ally_health": ["vision.alerts.ally_health"],
    "map_reminder": ["map_reminder.enabled"],
    "rank": ["rank.enabled"],
    "builds": ["builds.enabled"],
    "economy": ["economy.enabled"],
    "overlay": ["overlay.enabled"],
    "tts": ["tts.enabled"],
    "mic": ["voice.enabled"],
}
TARGET_PT = {
    "assistant": "assistente",
    "vision": "visão do minimapa",
    "spells": "timers de feitiços inimigos",
    "advisor": "conselhos automáticos",
    "camps": "timers dos seus campos",
    "enemy_camps": "timers de campos inimigos",
    "competitive": "modo competitivo",
    "objectives": "timers de objetivos",
    "jungler": "avisos do jungler inimigo",
    "mia": "avisos de laners sumidos",
    "danger": "avisos de perigo",
    "ally_health": "aviso de aliado com pouca vida",
    "map_reminder": "lembrete de olhar o mapa",
    "rank": "elo dos jogadores",
    "builds": "dicas de build",
    "economy": "ouro por minuto e primeiro item",
    "overlay": "painel por cima do jogo",
    "jungler_minimap": "jungler no minimapa durante o modo competitivo",
    "tts": "voz",
    "mic": "microfone",
}
VOLUME_STEP, RATE_STEP = 0.15, 25

# O que o modo competitivo desliga (pode ir contra as regras da Riot para apps de terceiros).
COMPETITIVE_LOCKED = ("spells", "enemy_camps", "advisor", "vision", "mia", "danger", "ally_health")
COMPETITIVE_PATHS = [p for t in COMPETITIVE_LOCKED for p in TARGETS[t]]
# Exceção opcional: a visão continua ligada só para o jungler inimigo (zona cinzenta).
EXCEPTION_PATH = "competitive_exceptions.jungler_minimap"
COMPETITIVE_WARNING = ("Modo competitivo desligado. Timers de feitiços e de campos inimigos, leitura do "
                       "minimapa e conselhos de jogada podem ir contra as regras da Riot e dar banimento. "
                       "Use por sua conta e risco.")


class Controller:
    def __init__(self, cfg: dict, config_path: str, root_dir: str, use_mic: bool = True,
                 use_vision: bool = True):
        self.cfg = cfg
        self.config_path = config_path
        self.root_dir = root_dir
        self.cache_dir = os.path.join(root_dir, "cache")
        self.use_mic = use_mic
        self.use_vision = use_vision
        self.speaker = Speaker(cfg["tts"], min_gap=cfg["alerts"]["min_gap_same_alert"])
        self.assistant = Assistant(cfg, LiveClient(cfg["live_client_url"]), self.speaker)
        self.assistant.on_setting = self.handle_voice_setting
        self.gamedata = StaticData(self.cache_dir)
        self.assistant.gamedata = self.gamedata
        self.assets = Assets(self.cache_dir, self.gamedata)
        self.listener = VoiceListener(cfg["voice"], self.assistant.submit, vocabulary())
        self.vision = None
        if use_vision:
            from .vision.service import VisionService, vision_available
            if vision_available()[0]:
                self.vision = VisionService(cfg["vision"], self.cache_dir, self.assistant.vision_frames)
                self.assistant.attach_vision(self.vision)
        self.assistant.on_vision_problem = self._vision_problem
        self.calibration_busy = False
        self.last_calibration = None
        self._unlocked: dict[str, object] = {}     # valores do usuário guardados enquanto travados
        self.on_overlay_change = None               # a janela redesenha o overlay
        if self.competitive:
            self._lock(apply=False)
        self._thread = None

    # ------------------------------------------------------------------
    def start(self, background: bool = True):
        self.gamedata.load_async()
        if self.vision is not None and self.cfg["vision"]["enabled"]:
            self.vision.start()
        if self.use_mic and self.cfg["voice"]["enabled"]:
            self.listener.start()
        if background:
            self._thread = threading.Thread(target=self.assistant.run, daemon=True)
            self._thread.start()
        else:
            self.assistant.run()

    def stop(self):
        self.assistant.running = False
        self.listener.stop()
        if self.vision is not None:
            self.vision.stop()

    def say(self, text: str):
        self.assistant.say(text, priority=0, force=True)

    def test_voice(self) -> str:
        """Botão "Testar voz": fala mesmo pausado ou em silêncio e diz o que aconteceu."""
        return self.speaker.test()

    # ------------------------------------------------------------------
    # Configurações
    # ------------------------------------------------------------------
    def get(self, path: str):
        try:
            return get_path(self.cfg, path)
        except (KeyError, TypeError):
            return None

    # ------------------------------------------------------------------
    # Modo competitivo
    # ------------------------------------------------------------------
    @property
    def competitive(self) -> bool:
        return bool(self.cfg.get("competitive_mode", True))

    @property
    def jungler_exception(self) -> bool:
        return bool(self.cfg.get("competitive_exceptions", {}).get("jungler_minimap", True))

    def locked_targets(self) -> tuple:
        if self.jungler_exception:
            return tuple(t for t in COMPETITIVE_LOCKED if t != "vision")
        return COMPETITIVE_LOCKED

    def locked_paths(self) -> list:
        return [p for t in self.locked_targets() for p in TARGETS[t]]

    def is_locked(self, target: str) -> bool:
        return self.competitive and target in self.locked_targets()

    def set_jungler_exception(self, value: bool, announce: bool = True):
        """Liga/desliga a exceção 'jungler no minimapa' do modo competitivo."""
        if self.competitive:
            self._unlock()
        save_user_config(self.config_path, set_path(self.cfg, EXCEPTION_PATH, bool(value)))
        if self.competitive:
            self._lock()
        if announce:
            self.say("Modo competitivo: vou avisar onde o jungler inimigo aparece no minimapa. "
                     "Isso é zona cinzenta nas regras da Riot." if value else
                     "Modo competitivo: leitura do minimapa desligada.")

    def _lock(self, apply: bool = True):
        """Desliga na memória (sem salvar) o que o modo competitivo não permite."""
        for path in self.locked_paths():
            if path not in self._unlocked:
                self._unlocked[path] = self.get(path)
            set_path(self.cfg, path, False)
            if apply:
                self._apply(path, False)

    def _unlock(self):
        """Volta às escolhas do usuário de antes do modo competitivo."""
        for path, value in self._unlocked.items():
            set_path(self.cfg, path, value)
            self._apply(path, value)
        self._unlocked = {}

    def set_competitive(self, value: bool, announce: bool = True):
        save_user_config(self.config_path, set_path(self.cfg, "competitive_mode", bool(value)))
        if value:
            self._lock()
        else:
            self._unlock()
        if announce:
            self.say("Modo competitivo ligado. Só avisos permitidos pelas regras da Riot." if value
                     else COMPETITIVE_WARNING)

    def set(self, path: str, value, persist: bool = True):
        locked = self.locked_paths()
        if self.competitive and path in locked and value:
            self._unlocked[path] = value      # vale quando o modo competitivo for desligado
            if persist:
                save_user_config(self.config_path, set_path({}, path, value))
            return False
        if self.competitive and path in locked:
            self._unlocked[path] = value
        patch = set_path(self.cfg, path, value)
        if persist:
            save_user_config(self.config_path, patch)
        self._apply(path, value)
        return True

    def _apply(self, path: str, value):
        if path == "vision.enabled" and self.vision is not None:
            if value:
                self.vision.start()
            else:
                self.vision.stop()
        elif path in ("vision.icon_ratio", "vision.match_threshold", "vision.require_red_ring") and self.vision:
            self.vision.apply_config()
        elif path == "voice.enabled" and self.use_mic:
            if value:
                self.listener.start()
            else:
                self.listener.stop()
        elif path.startswith("tts."):
            self.speaker.configure()
        elif path.startswith("overlay.") and self.on_overlay_change:
            self.on_overlay_change()

    @property
    def enabled(self) -> bool:
        return self.assistant.enabled

    def set_enabled(self, value: bool, announce: bool = True):
        self.assistant.enabled = value
        save_user_config(self.config_path, set_path(self.cfg, "ui.start_enabled", value))
        if announce:
            self.say("Assistente ligado." if value else "Assistente pausado. Diga continuar para ligar.")

    def target_value(self, target: str) -> bool:
        if target == "assistant":
            return self.enabled
        if target == "competitive":
            return self.competitive
        if target == "jungler_minimap":
            return self.jungler_exception
        return all(bool(self.get(p)) for p in TARGETS[target])

    def set_target(self, target: str, value: bool, announce: bool = False):
        if target == "assistant":
            self.set_enabled(value, announce)
            return
        if target == "competitive":
            self.set_competitive(value, announce)
            return
        if target == "jungler_minimap":
            self.set_jungler_exception(value, announce)
            return
        if value and self.is_locked(target):
            if announce:
                self.say(f"No modo competitivo, {TARGET_PT[target]} fica desligado. "
                         "Diga desligar modo competitivo para liberar, por sua conta e risco.")
            return
        for path in TARGETS[target]:
            self.set(path, value)
        if announce:
            self.say(f"{'Liguei' if value else 'Desliguei'}: {TARGET_PT[target]}.")

    def adjust(self, what: str, delta: int, announce: bool = True):
        if what == "volume":
            value = round(min(1.0, max(0.1, float(self.cfg["tts"].get("volume", 1.0)) + delta * VOLUME_STEP)), 2)
            self.set("tts.volume", value)
            msg = f"Volume {int(value * 100)} por cento."
        else:
            value = int(min(320, max(120, int(self.cfg["tts"].get("rate", 200)) + delta * RATE_STEP)))
            self.set("tts.rate", value)
            msg = "Falando mais rápido." if delta > 0 else "Falando mais devagar."
        if announce:
            self.say(msg)

    def settings_summary(self) -> str:
        on = [TARGET_PT[t] for t in TARGETS if t not in ("tts", "mic") and self.target_value(t)]
        off = [TARGET_PT[t] for t in TARGETS if t not in ("tts", "mic") and not self.target_value(t)]
        parts = ["Assistente " + ("ligado" if self.enabled else "pausado") + "."]
        parts.append("Modo competitivo " + ("ligado." if self.competitive else "desligado."))
        if self.vision is not None:
            parts.append(f"Visão: {self.vision.status}.")
        if off:
            parts.append("Desligados: " + ", ".join(off) + ".")
        else:
            parts.append("Todos os avisos ligados.")
        return " ".join(parts)

    # ------------------------------------------------------------------
    # Calibração
    # ------------------------------------------------------------------
    def calibrate_auto(self, delay: int = 0, done=None):
        """Calibração automática em segundo plano. `done(resultado_ou_None)` é chamado no fim."""
        if self.calibration_busy:
            return
        if self.vision is None:
            self.say("A visão não está disponível neste computador.")
            return
        self.calibration_busy = True

        def work():
            result = None
            try:
                from .vision.calibrate import auto_calibrate
                if delay:
                    self.say(f"Calibrando o minimapa em {delay} segundos. Deixe o jogo na tela.")
                    time.sleep(delay)
                result = auto_calibrate(self.cfg, self.config_path, self.cache_dir)
                if result is None:
                    if not self.assistant.in_game:
                        self.say("Para calibrar, entre numa partida. A ferramenta de prática serve.")
                    else:
                        self.say("Não achei o minimapa sozinho. Use a calibração por clique na janela do assistente.")
                else:
                    self._after_calibration(result)
            except Exception as exc:
                self.say(f"Erro na calibração: {exc}")
            finally:
                self.calibration_busy = False
                if done:
                    done(result)

        threading.Thread(target=work, daemon=True).start()

    def calibrate_with_rect(self, img, offset, rect):
        from .vision.calibrate import calibrate_with_rect
        result = calibrate_with_rect(img, offset, rect, self.cfg, self.config_path, self.cache_dir)
        self._after_calibration(result)
        return result

    def _after_calibration(self, result):
        self.last_calibration = result
        if self.vision is not None:
            if self.cfg["vision"]["enabled"]:
                self.vision.restart()
            else:
                self.vision.apply_config()
        n = len(result["found"])
        if result["ratio"]:
            self.say(f"Minimapa calibrado. Encontrei {n} campeões.")
        else:
            self.say("Minimapa calibrado. Entre numa partida e calibre de novo para ajustar o tamanho dos ícones.")

    def _vision_problem(self, why: str):
        """Chamado pelo assistente na partida: minimapa sem calibração ou você sumiu do minimapa."""
        if self.vision is None or self.calibration_busy:
            return
        # Espera a tela da partida aparecer (a API responde um pouco antes).
        self.calibrate_auto(delay=4 if why == "nao_calibrado" else 0)

    # ------------------------------------------------------------------
    # Comandos de voz de configuração
    # ------------------------------------------------------------------
    def handle_voice_setting(self, cmd):
        if cmd.kind == "setting":
            self.set_target(cmd.args["target"], cmd.args["value"], announce=True)
        elif cmd.kind == "adjust":
            self.adjust(cmd.args["what"], cmd.args["delta"])
        elif cmd.kind == "voice_mode":
            self.set("voice.mode", cmd.args["mode"])
            self.say("Agora sempre ouvindo." if cmd.args["mode"] == "continuous"
                     else f"Agora segure {self.cfg['voice']['push_to_talk_key']} para falar.")
        elif cmd.kind == "calibrate":
            self.calibrate_auto(delay=0)
        elif cmd.kind == "settings_status":
            self.say(self.settings_summary())

    # ------------------------------------------------------------------
    def status(self) -> dict:
        st = self.assistant.status()
        st.update({
            "enabled": self.enabled,
            "vision": self.vision.status if self.vision is not None else "indisponível neste computador",
            "mic": self.listener.status if self.use_mic else "desligado (--no-mic)",
            "listening": self.listener.listening and self.cfg["voice"].get("mode") == "push_to_talk",
            "tts": self.speaker.status,
            "minimap_rect": self.cfg["vision"].get("minimap_rect"),
            "icon_ratio": self.cfg["vision"].get("icon_ratio"),
            "calibrating": self.calibration_busy,
        })
        return st
