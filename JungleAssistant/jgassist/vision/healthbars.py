"""Barras de vida de aliados na tela (EXPERIMENTAL).

A Live Client Data API não informa a vida dos aliados. Por isso lemos as barras
azuis que aparecem sobre os campeões aliados visíveis na sua tela. Se a barra
está na tela, o aliado está perto da sua câmera.

As cores e larguras ficam no config ("vision.ally_health") e podem precisar de
ajuste (modo daltônico, resolução, escala da interface).
"""

from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class Bar:
    x: int
    y: int
    width: int
    ratio: float


def find_ally_bars(screen_bgr: np.ndarray, hsv_low, hsv_high, width_ratio=(0.035, 0.08),
                   ignore_bottom: float = 0.22) -> list[Bar]:
    h, w = screen_bgr.shape[:2]
    area = screen_bgr[: int(h * (1 - ignore_bottom))]
    hsv = cv2.cvtColor(area, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array(hsv_low, np.uint8), np.array(hsv_high, np.uint8))
    # Junta os pedaços separados pelas marcações de 100 de vida.
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (5, 1)))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    min_h, max_h = max(3, int(h * 0.0035)), max(6, int(h * 0.014))
    min_total, max_total = width_ratio[0] * w, width_ratio[1] * w
    value = hsv[..., 2]
    bars = []
    for i in range(1, n):
        x, y, bw, bh, _ = stats[i]
        if not (min_h <= bh <= max_h) or bw < 2:
            continue
        row = y + bh // 2
        # A parte que falta da barra é escura: anda para a direita enquanto for escuro.
        end = x + bw
        while end < area.shape[1] and value[row, end] < 75 and (end - x) <= max_total:
            end += 1
        total = end - x
        if not (min_total <= total <= max_total):
            continue
        bars.append(Bar(int(x), int(y), int(total), bw / float(total)))
    return bars
