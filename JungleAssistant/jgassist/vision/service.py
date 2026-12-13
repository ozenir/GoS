"""Thread que captura o minimapa/tela e entrega o que viu ao laço principal."""

import os
import queue
import threading
import time
from dataclasses import dataclass, field


@dataclass
class VisionFrame:
    mono: float                                   # time.monotonic() da captura
    enemies: dict = field(default_factory=dict)   # nome -> Detection
    me: object = None                             # Detection ou None
    ally_bars: list | None = None   # None = a tela inteira não foi lida neste frame


def vision_available() -> tuple[bool, str]:
    try:
        import cv2  # noqa: F401
        import mss  # noqa: F401
        import numpy  # noqa: F401
    except ImportError as exc:
        return False, f"faltam bibliotecas ({exc.name}); rode o instalador"
    return True, ""


class VisionService:
    def __init__(self, cfg: dict, cache_dir: str, out: "queue.Queue"):
        self.cfg = cfg
        self.cache_dir = cache_dir
        self.out = out
        self.detector = None
        self.enemy_names: list[str] = []
        self.me_name: str | None = None
        self.running = False
        self.ready = False
        self.status = "desligada"
        self.last_found: dict = {}
        self._thread = None
        self._lock = threading.Lock()

    # ------------------------------------------------------------------
    def configure(self, enemies, me):
        """Carrega os ícones dos campeões da partida (em segundo plano)."""
        threading.Thread(target=self._load_icons, args=(list(enemies), me), daemon=True).start()

    def _load_icons(self, enemies, me):
        import cv2

        from .icons import icon_path
        from .minimap import MinimapDetector

        det = MinimapDetector(self.cfg["icon_ratio"], self.cfg["match_threshold"], self.cfg["require_red_ring"])
        names, missing = [], []
        for p in enemies:
            path = icon_path(self.cache_dir, p.champion_id)
            img = cv2.imread(path) if path else None
            if img is None:
                missing.append(p.champion)
                continue
            det.add_champion(p.name, img, "enemy")
            names.append(p.name)
        me_name = None
        if me is not None:
            path = icon_path(self.cache_dir, me.champion_id)
            img = cv2.imread(path) if path else None
            if img is not None:
                det.add_champion(me.name, img, "me")
                me_name = me.name
        if missing:
            print(f"[visão] Sem ícone para: {', '.join(missing)} (sem internet?).")
            jg = next((p for p in enemies if p.position == "JUNGLE"), None)
            if jg is not None and jg.champion in missing and self.cfg.get("enabled", True):
                self.out.put(f"Não consegui baixar o ícone do {jg.champion}. "
                             "Não vou conseguir ver o jungler inimigo no minimapa.")
        with self._lock:
            self.detector, self.enemy_names, self.me_name = det, names, me_name
            self.ready = bool(names)
        if self.ready:
            print(f"[visão] Minimapa ativo para {len(names)} inimigos.")

    def reset(self):
        with self._lock:
            self.ready = False
            self.detector = None
            self.last_found = {}

    def apply_config(self):
        """Aplica mudanças de tamanho de ícone e sensibilidade sem reiniciar."""
        with self._lock:
            if self.detector is not None:
                self.detector.icon_ratio = self.cfg["icon_ratio"]
                self.detector.threshold = self.cfg["match_threshold"]
                self.detector.require_red_ring = self.cfg["require_red_ring"]

    # ------------------------------------------------------------------
    def start(self) -> bool:
        ok, why = vision_available()
        if not ok:
            self.status = f"desligada: {why}"
            print(f"[visão] {self.status}.")
            return False
        if not self.cfg.get("minimap_rect"):
            self.status = "minimapa não calibrado"
            print("[visão] Minimapa não calibrado: use Calibrar Minimapa. Visão desligada.")
            return False
        if self.running:
            return True
        self.running = True
        self.status = "ligada"
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        return True

    def stop(self):
        self.running = False
        if self._thread is not None:
            self._thread.join(timeout=3)
            self._thread = None
        if not self.status.startswith("desligada"):
            self.status = "desligada"

    def restart(self) -> bool:
        self.stop()
        self.apply_config()
        return self.start()

    def _grab_minimap(self, sct):
        import cv2
        import numpy as np

        left, top, width, height = [int(v) for v in self.cfg["minimap_rect"]]
        region = {"left": left, "top": top, "width": width, "height": height}
        return cv2.cvtColor(np.array(sct.grab(region)), cv2.COLOR_BGRA2BGR)

    def snapshot(self):
        """Captura o minimapa agora e devolve (imagem com marcações, detecções) para a interface."""
        import cv2
        import mss

        with _mss_factory(mss)() as sct:
            mini = self._grab_minimap(sct)
        with self._lock:
            det, names, me_name = self.detector, list(self.enemy_names), self.me_name
        found = {}
        if det is not None:
            found = det.detect(mini, names + ([me_name] if me_name else []))
        img = mini.copy()
        h, w = img.shape[:2]
        for name, d in found.items():
            color = (0, 255, 255) if name != me_name else (0, 255, 0)
            cv2.circle(img, (int(d.nx * w), int(d.ny * h)), max(6, int(self.cfg["icon_ratio"] * w / 2)), color, 1)
        return img, found

    def _run(self):
        import cv2
        import mss
        import numpy as np

        from .healthbars import find_ally_bars

        interval = 1.0 / max(0.5, float(self.cfg.get("fps", 4)))
        debug_dir = self.cfg.get("debug_dir")
        last_debug = 0.0
        frame_no = 0
        with _mss_factory(mss)() as sct:
            monitor = sct.monitors[min(self.cfg.get("monitor", 1), len(sct.monitors) - 1)]
            while self.running:
                started = time.monotonic()
                with self._lock:
                    det, names, me_name, ready = self.detector, self.enemy_names, self.me_name, self.ready
                if not ready:
                    self.status = "ligada, esperando a partida"
                    time.sleep(0.5)
                    continue
                try:
                    mini = self._grab_minimap(sct)
                    found = det.detect(mini, names + ([me_name] if me_name else []))
                    self.last_found = found
                    self.status = f"ligada, vendo {len([n for n in found if n != me_name])} inimigo(s)"
                    frame = VisionFrame(started, {n: d for n, d in found.items() if n != me_name},
                                        found.get(me_name) if me_name else None)
                    frame_no += 1
                    hp_cfg = self.cfg.get("ally_health", {})
                    if self.cfg.get("alerts", {}).get("ally_health", False) and frame_no % 2 == 0:
                        screen = cv2.cvtColor(np.array(sct.grab(monitor)), cv2.COLOR_BGRA2BGR)
                        frame.ally_bars = find_ally_bars(
                            screen, hp_cfg["hsv_low"], hp_cfg["hsv_high"],
                            hp_cfg.get("bar_width_ratio", (0.035, 0.08)),
                            height_ratio=hp_cfg.get("bar_height_ratio", (0.0065, 0.016)))
                    self.out.put(frame)
                    if debug_dir and started - last_debug > 5:
                        last_debug = started
                        self._save_debug(debug_dir, mini, found)
                except Exception as exc:  # captura falhou (jogo minimizado, tela bloqueada...)
                    self.status = f"erro na captura: {exc}"
                    print(f"[visão] {self.status}")
                    time.sleep(2)
                time.sleep(max(0.0, interval - (time.monotonic() - started)))

    @staticmethod
    def _save_debug(folder, mini, found):
        import cv2

        os.makedirs(folder, exist_ok=True)
        img = mini.copy()
        h, w = img.shape[:2]
        for name, d in found.items():
            cv2.circle(img, (int(d.nx * w), int(d.ny * h)), 10, (0, 255, 255), 1)
            cv2.putText(img, name[:6], (int(d.nx * w) - 10, int(d.ny * h) - 12),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.3, (0, 255, 255), 1)
        cv2.imwrite(os.path.join(folder, "minimapa_debug.png"), img)


def _mss_factory(mss_module):
    """mss 10+ usa mss.MSS; versões antigas, mss.mss."""
    return getattr(mss_module, "MSS", None) or mss_module.mss
