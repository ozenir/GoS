"""Detecção dos ícones de campeões no minimapa por correspondência de modelo (OpenCV).

O minimapa mostra só o que o seu time enxerga. Este módulo apenas lê o que
já está na sua tela, para avisar quando você não está olhando o minimapa.
"""

from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class Detection:
    nx: float      # 0..1, da esquerda para a direita
    ny: float      # 0..1, de cima para baixo
    score: float


class MinimapDetector:
    def __init__(self, icon_ratio: float = 0.085, threshold: float = 0.62, require_red_ring: bool = True,
                 crop: float = 0.08):
        self.icon_ratio = icon_ratio
        self.threshold = threshold
        self.require_red_ring = require_red_ring
        self.crop = crop
        self.sources: dict[str, tuple[np.ndarray, str]] = {}   # nome -> (ícone BGR, "enemy"/"me")
        self._cache: dict[tuple[str, int], tuple[np.ndarray, np.ndarray]] = {}

    # ------------------------------------------------------------------
    def add_champion(self, name: str, icon_bgr: np.ndarray, kind: str = "enemy"):
        self.sources[name] = (icon_bgr, kind)
        self._cache = {k: v for k, v in self._cache.items() if k[0] != name}

    def _template(self, name: str, size: int):
        key = (name, size)
        if key not in self._cache:
            icon, _ = self.sources[name]
            h, w = icon.shape[:2]
            m = int(round(min(h, w) * self.crop))
            face = icon[m:h - m, m:w - m]
            tpl = cv2.resize(face, (size, size), interpolation=cv2.INTER_AREA)
            mask = np.zeros((size, size), np.uint8)
            cv2.circle(mask, (size // 2, size // 2), max(2, int(size * 0.40)), 255, -1)
            self._cache[key] = (tpl, mask)
        return self._cache[key]

    def icon_size(self, minimap_width: int, ratio: float | None = None) -> int:
        return max(8, int(round((ratio or self.icon_ratio) * minimap_width)))

    # ------------------------------------------------------------------
    def _match(self, img: np.ndarray, name: str, size: int):
        if img.shape[0] < size or img.shape[1] < size:
            return 0.0, (0, 0)
        tpl, mask = self._template(name, size)
        res = cv2.matchTemplate(img, tpl, cv2.TM_CCOEFF_NORMED, mask=mask)
        res = np.nan_to_num(res, nan=0.0, posinf=0.0, neginf=0.0)
        _, score, _, loc = cv2.minMaxLoc(res)
        return float(score), (loc[0] + size / 2.0, loc[1] + size / 2.0)

    @staticmethod
    def red_ring(img: np.ndarray, cx: float, cy: float, size: int) -> bool:
        """O anel em volta do ícone é vermelho (inimigo)?"""
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        h, w = img.shape[:2]
        yy, xx = np.ogrid[:h, :w]
        r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        ring = (r >= size * 0.44) & (r <= size * 0.60)
        if not ring.any():
            return False
        hue, sat, val = hsv[..., 0][ring], hsv[..., 1][ring], hsv[..., 2][ring]
        red = ((hue <= 8) | (hue >= 170)) & (sat >= 110) & (val >= 90)
        return red.mean() >= 0.22

    def detect(self, minimap_bgr: np.ndarray, names=None) -> dict[str, Detection]:
        h, w = minimap_bgr.shape[:2]
        size = self.icon_size(w)
        found = {}
        for name in names or list(self.sources):
            if name not in self.sources:
                continue
            best = (0.0, (0, 0), size)
            for s in (size - 1, size, size + 1):
                score, center = self._match(minimap_bgr, name, s)
                if score > best[0]:
                    best = (score, center, s)
            score, (cx, cy), s = best
            if score < self.threshold:
                continue
            kind = self.sources[name][1]
            if kind == "enemy" and self.require_red_ring and not self.red_ring(minimap_bgr, cx, cy, s):
                continue
            found[name] = Detection(cx / w, cy / h, score)
        return found

    def auto_scale(self, minimap_bgr: np.ndarray, ratios=None) -> tuple[float, float]:
        """Acha o tamanho de ícone que melhor casa com a imagem. Retorna (ratio, nota média)."""
        w = minimap_bgr.shape[1]
        ratios = ratios or [round(0.055 + 0.0025 * i, 4) for i in range(30)]
        best = (self.icon_ratio, -1.0)
        for ratio in ratios:
            size = self.icon_size(w, ratio)
            scores = sorted((self._match(minimap_bgr, n, size)[0] for n in self.sources), reverse=True)
            top = scores[: max(1, min(4, len(scores)))]
            avg = float(np.mean(top)) if top else 0.0
            if avg > best[1]:
                best = (ratio, avg)
        return best
