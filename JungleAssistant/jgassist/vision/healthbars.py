"""Barras de vida de aliados na tela (EXPERIMENTAL, desligado por padrão).

A Live Client Data API não informa a vida dos aliados. Por isso lemos as barras
azuis que aparecem sobre os campeões aliados visíveis na sua tela. Se a barra
está na tela, o aliado está perto da sua câmera.

Falsos positivos que este filtro evita:
- barra de mana (azul e fina, fica logo abaixo da barra de vida; inclusive a sua);
- qualquer coisa azul com um fundo escuro à direita (ícones, texto, água do rio);
- barras de tropas e torres (largura diferente da barra de campeão).

As cores, larguras e alturas ficam no config ("vision.ally_health") e podem
precisar de ajuste (modo daltônico, resolução, escala da interface).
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
                   ignore_bottom: float = 0.22, height_ratio=(0.0065, 0.016),
                   ignore_top: float = 0.05) -> list[Bar]:
    h, w = screen_bgr.shape[:2]
    top = int(h * ignore_top)
    area = screen_bgr[top: int(h * (1 - ignore_bottom))]
    hsv = cv2.cvtColor(area, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array(hsv_low, np.uint8), np.array(hsv_high, np.uint8))
    # Junta os pedaços separados pelas marcações de 100 de vida.
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (5, 1)))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    # Altura mínima alta o bastante para descartar a barra de mana (bem mais fina).
    min_h = max(5, int(round(h * height_ratio[0])))
    max_h = max(min_h + 2, int(round(h * height_ratio[1])))
    min_total, max_total = width_ratio[0] * w, width_ratio[1] * w
    value = hsv[..., 2]
    bars = []
    for i in range(1, n):
        x, y, bw, bh, filled = stats[i]
        if not (min_h <= bh <= max_h) or bw < 4:
            continue
        if filled < 0.75 * bw * bh:
            continue  # mancha irregular (água, efeito), não um retângulo cheio
        row = y + bh // 2
        # A parte que falta da barra é escura: anda para a direita enquanto for escuro.
        end = x + bw
        while end < area.shape[1] and value[row, end] < 75 and (end - x) <= max_total:
            end += 1
        total = end - x
        if not (min_total <= total <= max_total):
            continue
        if not 5 <= total / bh <= 22:
            continue  # barra de campeão tem proporção ~10:1; mana é bem mais fina
        if end > x + bw:
            # A parte "perdida" tem que ser um retângulo escuro da mesma altura,
            # não só uma linha escura qualquer.
            lost = value[y:y + bh, x + bw:end]
            if (lost < 75).mean() < 0.9:
                continue
        bars.append(Bar(int(x), int(y + top), int(total), bw / float(total)))
    return bars
