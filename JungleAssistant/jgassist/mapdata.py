"""Geometria de Summoner's Rift: posições de campos, objetivos, lanes e zonas.

Coordenadas em unidades do jogo: x de 0 (esquerda) a 14870 (direita) e
y de 0 (baixo) a 14870 (cima). A base do time azul (ORDER) fica embaixo à esquerda.
No minimapa, normalizado de 0 a 1: nx = x / 14870 e ny = 1 - y / 14870.
"""

import math
from dataclasses import dataclass

MAP_SIZE = 14870.0

CAMP_POS = {
    ("ORDER", "blue"): (3821, 8101), ("ORDER", "gromp"): (2288, 8448),
    ("ORDER", "wolves"): (3783, 6495), ("ORDER", "raptors"): (6954, 5460),
    ("ORDER", "red"): (7772, 4030), ("ORDER", "krugs"): (8394, 2641),
    ("CHAOS", "blue"): (11032, 6990), ("CHAOS", "gromp"): (12703, 6444),
    ("CHAOS", "wolves"): (11008, 8387), ("CHAOS", "raptors"): (7852, 9450),
    ("CHAOS", "red"): (7101, 10900), ("CHAOS", "krugs"): (6317, 12146),
}
SCUTTLE_POS = {"scuttle_top": (4400, 9600), "scuttle_bot": (10500, 5100)}
PIT_POS = {"dragon": (9866, 4414), "baron": (5007, 10471)}
FOUNTAIN = {"ORDER": (400, 420), "CHAOS": (14340, 14390)}
MID_CENTER = (7435, 7435)
LANE_EDGE = 2400          # faixa (em unidades) junto à borda que conta como lane do top/bot

# Destinos usados no cálculo de "quanto tempo ele leva para chegar".
DEST_POS = {
    "top": (2600, 11600),     # lane do top, perto do tribush
    "mid": (7400, 7400),
    "bot": (11600, 2600),
    "base": FOUNTAIN["CHAOS"],
    "dragon": PIT_POS["dragon"],
    "baron": PIT_POS["baron"],
    "grubs": PIT_POS["baron"],
    "herald": PIT_POS["baron"],
}

CAMP_NAMES = {"blue": "azul", "red": "vermelho", "gromp": "gromp", "wolves": "lobos",
              "raptors": "raptores", "krugs": "krugs"}
# Artigo para falar "no seu azul", "nos krugs dele".
CAMP_PREP = {"blue": "no", "red": "no", "gromp": "no", "wolves": "nos", "raptors": "nos", "krugs": "nos"}


def to_minimap(x: float, y: float) -> tuple[float, float]:
    return x / MAP_SIZE, 1.0 - y / MAP_SIZE


def from_minimap(nx: float, ny: float) -> tuple[float, float]:
    return nx * MAP_SIZE, (1.0 - ny) * MAP_SIZE


def dist(a, b) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def coarse_zone(pos) -> str:
    """Zona grossa usada pelo motor de decisão: top, mid, bot ou base."""
    x, y = pos
    if dist(pos, FOUNTAIN["ORDER"]) < 4200 or dist(pos, FOUNTAIN["CHAOS"]) < 4200:
        return "base"
    if abs(x - y) < 1100:
        return "mid"
    return "top" if y > x else "bot"


@dataclass
class Place:
    zone: str            # top / mid / bot / base
    kind: str            # base, camp, scuttle, pit, lane, river, jungle
    owner: str | None    # time dono (campo/selva/base) ou None
    camp: str | None     # id do campo, quando kind == camp/scuttle
    label: str           # descrição falada, relativa a você

    @property
    def is_jungle(self) -> bool:
        return self.kind in ("camp", "jungle")


def classify(pos, my_team: str) -> Place:
    """Descreve um ponto do mapa em português, do ponto de vista do seu time."""
    x, y = pos
    zone = coarse_zone(pos)

    def whose(team):
        return "seu" if team == my_team else "dele"

    for team, fpos in FOUNTAIN.items():
        if dist(pos, fpos) < 4200:
            return Place("base", "base", team, None, "na sua base" if team == my_team else "na base deles")

    for pit, ppos in PIT_POS.items():
        if dist(pos, ppos) < 800:
            name = "do dragão" if pit == "dragon" else "do barão"
            return Place(zone, "pit", None, None, f"no pit {name}")

    best = None
    for (team, camp), cpos in CAMP_POS.items():
        d = dist(pos, cpos)
        if d < 950 and (best is None or d < best[0]):
            best = (d, team, camp)
    if best:
        _, team, camp = best
        prep = CAMP_PREP[camp]
        if team == my_team:
            label = f"{prep} {'seus' if prep == 'nos' else 'seu'} {CAMP_NAMES[camp]}"
        else:
            label = f"{prep} {CAMP_NAMES[camp]} dele"
        return Place(zone, "camp", team, camp, label)

    for sid, spos in SCUTTLE_POS.items():
        if dist(pos, spos) < 900:
            where = "de cima" if sid == "scuttle_top" else "de baixo"
            return Place(zone, "scuttle", None, sid, f"no caranguejo {where}")

    if x < LANE_EDGE or y > MAP_SIZE - LANE_EDGE:
        return Place("top", "lane", None, None, "na lane do top")
    if y < LANE_EDGE or x > MAP_SIZE - LANE_EDGE:
        return Place("bot", "lane", None, None, "na lane do bot")
    if abs(x - y) < 1100:
        return Place("mid", "lane", None, None, "no mid")
    if abs(x + y - MAP_SIZE) < 1500:
        upper = y > x
        label = "no rio de cima" if upper else "no rio de baixo"
        if dist(pos, MID_CENTER) < 2600:
            label += ", perto do mid"
        elif (upper and x < 4300) or (not upper and y < 4300):
            label += ", perto do top" if upper else ", perto do bot"
        return Place(zone, "river", None, None, label)

    owner = "ORDER" if x + y < MAP_SIZE else "CHAOS"
    near = None
    for (team, camp), cpos in CAMP_POS.items():
        d = dist(pos, cpos)
        if team == owner and d < 2200 and (near is None or d < near[0]):
            near = (d, camp)
    if near:
        camp = near[1]
        if owner == my_team:
            label = f"na sua selva, perto {'dos seus' if CAMP_PREP[camp] == 'nos' else 'do seu'} {CAMP_NAMES[camp]}"
        else:
            label = f"na selva dele, perto {'dos' if CAMP_PREP[camp] == 'nos' else 'do'} {CAMP_NAMES[camp]} dele"
    else:
        half = "de cima" if y > x else "de baixo"
        label = f"na sua selva, lado {half}" if owner == my_team else f"na selva dele, lado {half}"
    return Place(zone, "jungle", owner, None, label)


def travel_seconds(a, b, move_speed: float, path_factor: float) -> float:
    """Tempo aproximado de caminhada entre dois pontos (paredes = path_factor)."""
    return dist(a, b) * path_factor / move_speed
