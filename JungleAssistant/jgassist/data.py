"""Dados estáticos do jogo: feitiços, campos, papéis e zonas do mapa.

Os tempos de nascimento/renascimento ficam em config.json ("timers"),
porque mudam de patch para patch. Aqui ficam só nomes e relações.
"""

# --------------------------------------------------------------------------
# Feitiços de invocador
# --------------------------------------------------------------------------
# id canônico -> (trecho do rawDisplayName da API, nome falado, recarga base em s)
SUMMONER_SPELLS = {
    "flash":    {"raw": "SummonerFlash",    "pt": "flash",     "cd": 300},
    "ignite":   {"raw": "SummonerDot",      "pt": "incendiar", "cd": 180},
    "teleport": {"raw": "Teleport",         "pt": "teleporte", "cd": 360},
    "heal":     {"raw": "SummonerHeal",     "pt": "curar",     "cd": 240},
    "barrier":  {"raw": "SummonerBarrier",  "pt": "barreira",  "cd": 180},
    "exhaust":  {"raw": "SummonerExhaust",  "pt": "exaustão",  "cd": 210},
    "ghost":    {"raw": "SummonerHaste",    "pt": "fantasma",  "cd": 240},
    "cleanse":  {"raw": "SummonerBoost",    "pt": "purificar", "cd": 210},
    "smite":    {"raw": "Smite",            "pt": "golpear",   "cd": 90},
    "clarity":  {"raw": "SummonerMana",     "pt": "clareza",   "cd": 240},
    "mark":     {"raw": "SummonerSnowball", "pt": "marca",     "cd": 80},
}

# Feitiços que importam para decidir um gank (fuga / sobrevivência).
DEFENSIVE_SPELLS = {"flash", "heal", "barrier", "ghost", "cleanse", "exhaust"}

# Itens que dão aceleração de feitiço de invocador (summoner haste).
# 3158 = Botas Ionianas da Lucidez, 3171 = versão aprimorada.
SUMMONER_HASTE_ITEMS = {3158: 10, 3171: 10}


def spell_from_raw(raw_display_name: str, display_name: str = "") -> str | None:
    """Converte o nome do feitiço vindo da API em id canônico."""
    text = f"{raw_display_name} {display_name}"
    for spell_id, info in SUMMONER_SPELLS.items():
        if info["raw"].lower() in text.lower():
            return spell_id
    lowered = display_name.lower()
    for spell_id, info in SUMMONER_SPELLS.items():
        if info["pt"] in lowered or spell_id in lowered:
            return spell_id
    return None


# --------------------------------------------------------------------------
# Papéis e zonas
# --------------------------------------------------------------------------
ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]

ROLE_PT = {
    "TOP": "top",
    "JUNGLE": "jungler",
    "MIDDLE": "mid",
    "BOTTOM": "atirador",
    "UTILITY": "suporte",
}

# Zonas simplificadas do mapa: metade de cima, meio, metade de baixo, base.
ZONES = ["top", "mid", "bot", "base"]
ZONE_PT = {"top": "no lado de cima", "mid": "no meio", "bot": "no lado de baixo", "base": "na base"}
ZONE_SHORT_PT = {"top": "top", "mid": "mid", "bot": "bot", "base": "base"}

ROLE_ZONE = {"TOP": "top", "MIDDLE": "mid", "BOTTOM": "bot", "UTILITY": "bot", "JUNGLE": None}

LANES = {"top": ["TOP"], "mid": ["MIDDLE"], "bot": ["BOTTOM", "UTILITY"]}
LANE_PT = {"top": "top", "mid": "mid", "bot": "bot"}

# --------------------------------------------------------------------------
# Campos da selva
# --------------------------------------------------------------------------
# kind: "buff" ou "small" (usa timers do config); scuttle é neutro.
CAMPS = {
    "blue":    {"kind": "buff",  "own": "seu azul",       "enemy": "azul inimigo",      "plural": False},
    "red":     {"kind": "buff",  "own": "seu vermelho",   "enemy": "vermelho inimigo",  "plural": False},
    "gromp":   {"kind": "small", "own": "seu gromp",      "enemy": "gromp inimigo",     "plural": False},
    "wolves":  {"kind": "small", "own": "seus lobos",     "enemy": "lobos inimigos",    "plural": True},
    "raptors": {"kind": "small", "own": "seus raptores",  "enemy": "raptores inimigos", "plural": True},
    "krugs":   {"kind": "small", "own": "seus krugs",     "enemy": "krugs inimigos",    "plural": True},
}
SCUTTLES = {
    "scuttle_top": {"label": "caranguejo de cima", "zone": "top"},
    "scuttle_bot": {"label": "caranguejo de baixo", "zone": "bot"},
}

# Em que metade do mapa fica cada campo, dependendo do time dono.
# ORDER = time azul (base embaixo à esquerda), CHAOS = time vermelho.
CAMP_HALF = {
    "ORDER": {"blue": "top", "gromp": "top", "wolves": "top",
              "red": "bot", "raptors": "bot", "krugs": "bot"},
    "CHAOS": {"blue": "bot", "gromp": "bot", "wolves": "bot",
              "red": "top", "raptors": "top", "krugs": "top"},
}

# --------------------------------------------------------------------------
# Objetivos neutros
# --------------------------------------------------------------------------
OBJECTIVES = {
    "dragon": {"pt": "dragão",     "zone": "bot"},
    "grubs":  {"pt": "vastilarvas", "zone": "top", "plural": True},
    "herald": {"pt": "arauto",     "zone": "top"},
    "baron":  {"pt": "barão",      "zone": "top"},
}

DRAGON_PT = {
    "Fire": "de fogo", "Earth": "de montanha", "Water": "do oceano", "Air": "das nuvens",
    "Hextech": "hextec", "Chemtech": "quimtec", "Elder": "ancião",
}

TEAMS = ("ORDER", "CHAOS")


def other_team(team: str) -> str:
    return "CHAOS" if team == "ORDER" else "ORDER"
