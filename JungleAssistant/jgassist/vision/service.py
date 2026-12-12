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
    ally_bars: list = field(default_factory=list)


def vision_available() -> tuple[bool, str]:
    try:
        import cv2  # noqa: F401
        import mss  # noqa: F401
        import numpy  # noqa: F401
    except ImportError as exc:
        return False, f"faltam bibliotecas ({exc.name}); rode instalar.bat"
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
        names = []
        missing = []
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
        with self._lock:
            self.detector, self.enemy_names, self.me_name = det, names, me_name
            self.ready = bool(names)
        if self.ready:
            print(f"[visão] Minimapa ativo para {len(names)} inimigos.")

    def reset(self):
        with self._lock:
            self.ready = False
            self.detector = None

    # ------------------------------------------------------------------
    def start(self) -> bool:
        ok, why = vision_available()
        if not ok:
            print(f"[visão] Desligada: {why}.")
            return False
        if not self.cfg.get("minimap_rect"):
            print("[visão] Minimapa não calibrado: rode calibrar.bat (veja o README). Visão desligada.")
            return False
        self.running = True
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        return True

    def stop(self):
        self.running = False

    def _run(self):
        import cv2
        import mss
        import numpy as np

        from .healthbars import find_ally_bars

        left, top, width, height = [int(v) for v in self.cfg["minimap_rect"]]
        region = {"left": left, "top": top, "width": width, "height": height}
        interval = 1.0 / max(0.5, float(self.cfg.get("fps", 4)))
        hp_cfg = self.cfg.get("ally_health", {})
        debug_dir = self.cfg.get("debug_dir")
        last_debug = 0.0
        frame_no = 0
        with mss.mss() as sct:
            monitor = sct.monitors[min(self.cfg.get("monitor", 1), len(sct.monitors) - 1)]
            while self.running:
                started = time.monotonic()
                with self._lock:
                    det, names, me_name, ready = self.detector, self.enemy_names, self.me_name, self.ready
                if not ready:
                    time.sleep(0.5)
                    continue
                try:
                    mini = cv2.cvtColor(np.array(sct.grab(region)), cv2.COLOR_BGRA2BGR)
                    found = det.detect(mini, names + ([me_name] if me_name else []))
                    frame = VisionFrame(started, {n: d for n, d in found.items() if n != me_name},
                                        found.get(me_name) if me_name else None)
                    frame_no += 1
                    if hp_cfg.get("enabled") and frame_no % 2 == 0:
                        screen = cv2.cvtColor(np.array(sct.grab(monitor)), cv2.COLOR_BGRA2BGR)
                        frame.ally_bars = find_ally_bars(screen, hp_cfg["hsv_low"], hp_cfg["hsv_high"],
                                                         hp_cfg.get("bar_width_ratio", (0.035, 0.08)))
                    self.out.put(frame)
                    if debug_dir and started - last_debug > 5:
                        last_debug = started
                        self._save_debug(debug_dir, mini, found)
                except Exception as exc:  # captura falhou (jogo minimizado, tela bloqueada...)
                    print(f"[visão] erro na captura: {exc}")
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
