"""Interpreta frases faladas (pt-BR) em comandos.

Exemplos:
    "fiz azul"                 -> seu azul limpo agora
    "raptores"                 -> seus raptores limpos agora
    "azul inimigo"             -> azul do inimigo limpo agora (pelo jungler deles)
    "roubei azul inimigo"      -> você limpou o azul deles
    "caranguejo de baixo"      -> caranguejo de baixo morto agora
    "mid sem flash" / "flash mid" -> flash do mid inimigo usado agora
    "suporte sem curar"
    "flash mid voltou"         -> cancela o timer
    "jungler inimigo top"      -> jungler inimigo visto no lado de cima
    "jungler no meu azul"      -> visto no lado do seu azul
    "o que eu faço" / "status" -> recomendação
    "tempos" / "campos"        -> timers dos seus campos
    "dragão" / "barão" / "arauto" / "larvas" -> tempo do objetivo
    "feitiços"                 -> feitiços inimigos fora
    "onde está o jungler"      -> última informação do jungler
    "elo"                      -> maior elo inimigo e médias dos times
    "build" / "itens"          -> dicas de build contra a composição inimiga
    "ouro" / "primeiro item"   -> ouro por minuto e tempo do primeiro item
    "repete" / "silêncio" / "pode falar"
"""

import re
import unicodedata
from dataclasses import dataclass, field


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-z0-9 ]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


@dataclass
class Command:
    kind: str
    args: dict = field(default_factory=dict)


# ---------------------------------------------------------------- vocabulário
SPELL_WORDS = {
    "flash": "flash", "flesh": "flash", "flax": "flash", "flache": "flash",
    "ignite": "ignite", "incendiar": "ignite", "ignait": "ignite",
    "teleporte": "teleport", "teleport": "teleport", "tp": "teleport", "teleportar": "teleport",
    "curar": "heal", "cura": "heal", "heal": "heal",
    "barreira": "barrier", "barrier": "barrier",
    "exaustao": "exhaust", "exaust": "exhaust", "exhaust": "exhaust", "exausto": "exhaust",
    "fantasma": "ghost", "ghost": "ghost",
    "purificar": "cleanse", "cleanse": "cleanse", "purificador": "cleanse",
}

ROLE_WORDS = {
    "top": "TOP", "topo": "TOP", "toplaner": "TOP",
    "mid": "MIDDLE", "meio": "MIDDLE", "midlaner": "MIDDLE",
    "adc": "BOTTOM", "atirador": "BOTTOM", "ad": "BOTTOM", "bot": "BOTTOM", "carry": "BOTTOM",
    "suporte": "UTILITY", "sup": "UTILITY", "suport": "UTILITY", "support": "UTILITY",
    "jungler": "JUNGLE", "jungle": "JUNGLE", "jg": "JUNGLE", "selva": "JUNGLE", "cacador": "JUNGLE",
}

CAMP_WORDS = {
    "azul": "blue", "blue": "blue", "sentinela": "blue",
    "vermelho": "red", "red": "red", "vermelha": "red",
    "gromp": "gromp", "sapo": "gromp",
    "lobos": "wolves", "lobo": "wolves", "wolves": "wolves",
    "raptores": "raptors", "raptor": "raptors", "galinhas": "raptors", "galinha": "raptors",
    "krugs": "krugs", "krug": "krugs", "pedras": "krugs", "pedra": "krugs", "golens": "krugs",
}
SCUTTLE_WORDS = {"caranguejo", "scuttle", "crab", "carangueijo"}

ZONE_WORDS = {
    "top": "top", "topo": "top", "cima": "top", "superior": "top", "barao": "top", "arauto": "top",
    "larvas": "top", "vastilarvas": "top",
    "mid": "mid", "meio": "mid",
    "bot": "bot", "baixo": "bot", "inferior": "bot", "dragao": "bot", "drag": "bot",
    "base": "base", "fonte": "base",
}

ENEMY_WORDS = {"inimigo", "inimiga", "inimigos", "deles", "dele", "enemy", "adversario", "roubei", "invadi"}
STEAL_WORDS = {"roubei", "invadi", "peguei", "fiz", "limpei", "matei"}
OWN_WORDS = {"meu", "minha", "meus", "minhas", "nosso", "nossa"}
JUNGLER_WORDS = {"jungler", "jungle", "jg", "cacador", "selva"}
RESET_WORDS = {"voltou", "cancela", "cancelar", "volta", "tem", "apaga"}

OBJECTIVE_WORDS = {
    "dragao": "dragon", "drag": "dragon", "dragon": "dragon",
    "barao": "baron", "baron": "baron", "nashor": "baron",
    "arauto": "herald", "herald": "herald",
    "larvas": "grubs", "vastilarvas": "grubs", "grubs": "grubs", "larva": "grubs",
}

# Configurações por voz -------------------------------------------------------
ON_WORDS = {"ligar", "liga", "ligue", "ativar", "ativa", "ative", "habilitar", "habilita"}
OFF_WORDS = {"desligar", "desliga", "desligue", "desativar", "desativa", "desative", "desabilitar", "desabilita"}
SETTING_TARGETS = [
    ({"competitivo", "seguro"}, "competitive"),
    ({"assistente", "sistema", "tudo"}, "assistant"),
    ({"visao", "minimapa"}, "vision"),
    ({"feiticos", "feitico"}, "spells"),
    ({"conselhos", "conselho", "dicas", "sugestoes"}, "advisor"),
    ({"campos", "campo", "acampamentos"}, "camps"),
    ({"objetivos", "objetivo"}, "objectives"),
    ({"sumidos", "sumido", "desaparecidos", "desaparecido"}, "mia"),
    ({"aliados", "aliado", "vida"}, "ally_health"),
    ({"perigo"}, "danger"),
    ({"jungler", "cacador"}, "jungler"),
    ({"mapa", "lembrete", "bip"}, "map_reminder"),
    ({"elo", "ranque", "rank"}, "rank"),
    ({"build", "builds", "itens"}, "builds"),
    ({"ouro", "economia"}, "economy"),
    ({"overlay", "sobreposicao", "sobreposto"}, "overlay"),
]
PAUSE_WORDS = {"pausar", "pausa", "pause"}
RESUME_WORDS = {"continuar", "continua", "retomar", "retoma"}
CALIBRATE_WORDS = {"calibrar", "calibra", "calibre", "recalibrar"}
SETTINGS_STATUS_PHRASES = ["configuracoes", "status do sistema", "como esta o sistema", "o que esta ligado"]

ADVICE_PHRASES = ["o que eu faco", "o que faco", "que eu faco", "o que fazer", "conselho",
                  "decisao", "status", "plano", "proximo passo", "me ajuda", "ajuda", "situacao"]
TIMER_WORDS = {"tempos", "timers", "timer", "campos", "acampamentos"}
SPELL_QUERY_WORDS = {"feiticos", "spells", "feitico"}
WHERE_WORDS = {"onde", "cade"}
RANK_WORDS = {"elo", "ranque", "rank", "elos"}
BUILD_WORDS = {"build", "builds", "itens", "item", "comprar", "compra"}
ECONOMY_WORDS = {"ouro", "economia", "gold", "farm"}
REPEAT_WORDS = {"repete", "repetir", "repita", "denovo"}
MUTE_PHRASES = ["silencio", "cala a boca", "fica quieto", "mudo"]
UNMUTE_PHRASES = ["pode falar", "volta a falar", "fala de novo", "desmuta"]


def vocabulary() -> list[str]:
    """Todas as palavras que o parser entende (usado na gramática do Vosk)."""
    words = set(SPELL_WORDS) | set(ROLE_WORDS) | set(CAMP_WORDS) | SCUTTLE_WORDS | set(ZONE_WORDS)
    words |= ENEMY_WORDS | OWN_WORDS | JUNGLER_WORDS | RESET_WORDS | set(OBJECTIVE_WORDS)
    words |= TIMER_WORDS | SPELL_QUERY_WORDS | WHERE_WORDS | REPEAT_WORDS
    words |= RANK_WORDS | BUILD_WORDS | ECONOMY_WORDS | {"primeiro", "minuto", "por"}
    for phrase in ADVICE_PHRASES + MUTE_PHRASES + UNMUTE_PHRASES:
        words |= set(phrase.split())
    words |= ON_WORDS | OFF_WORDS | PAUSE_WORDS | RESUME_WORDS | CALIBRATE_WORDS
    for keys, _ in SETTING_TARGETS:
        words |= keys
    for phrase in SETTINGS_STATUS_PHRASES:
        words |= set(phrase.split())
    words |= {"volume", "mais", "menos", "alto", "baixo", "aumenta", "aumentar", "diminui", "diminuir",
              "rapido", "devagar", "lento", "modo", "continuo", "sempre", "ouvindo", "tecla", "apertar",
              "para", "falar", "rápido", "contínuo", "visão", "feitiços", "sugestões", "configurações"}
    words |= {"fiz", "limpei", "peguei", "matei", "sem", "usou", "no", "na", "do", "da", "de",
              "esta", "visto", "vi", "o", "a", "eu", "e", "lado", "nasceu", "morto"}
    # Formas acentuadas que o Vosk devolve.
    words |= {"dragão", "barão", "decisão", "situação", "exaustão", "silêncio", "caçador",
              "faço", "feitiços", "feitiço", "cadê", "está", "adversário"}
    return sorted(words)


# ---------------------------------------------------------------- parser
def parse(text: str, enemy_champions: list[str] | None = None) -> Command | None:
    norm = normalize(text)
    if not norm:
        return None
    tokens = norm.split()
    tokset = set(tokens)
    padded = f" {norm} "

    setting = _parse_setting(tokens, tokset, padded)
    if setting is not None:
        return setting
    if any(f" {p} " in padded for p in UNMUTE_PHRASES):
        return Command("unmute")
    if any(f" {p} " in padded for p in MUTE_PHRASES):
        return Command("mute")
    if tokset & REPEAT_WORDS:
        return Command("repeat")
    if any(f" {p} " in padded for p in ADVICE_PHRASES):
        return Command("query", {"topic": "advice"})
    if tokset & SPELL_QUERY_WORDS:
        return Command("query", {"topic": "spells"})
    if tokset & RANK_WORDS:
        return Command("query", {"topic": "rank"})
    if tokset & ECONOMY_WORDS or " primeiro item " in padded:
        return Command("query", {"topic": "economy"})
    if tokset & BUILD_WORDS:
        return Command("query", {"topic": "builds"})

    spell = next((SPELL_WORDS[t] for t in tokens if t in SPELL_WORDS), None)
    champion = _find_champion(norm, enemy_champions or [])

    # --- feitiço inimigo usado / voltou -------------------------------
    if spell:
        role = None
        for t in tokens:
            if t in ROLE_WORDS and t not in SPELL_WORDS:
                role = ROLE_WORDS[t]
                break
        if role or champion:
            kind = "spell_reset" if tokset & RESET_WORDS else "spell_used"
            return Command(kind, {"spell": spell, "role": role, "champion": champion})
        return Command("unknown", {"text": text, "hint": "De quem é o feitiço? Diga o papel, ex.: mid sem flash."})

    # --- jungler inimigo visto -----------------------------------------
    jungler_mentioned = bool(tokset & JUNGLER_WORDS) or (champion is not None and champion.get("is_jungler"))
    if jungler_mentioned:
        zone = _find_zone_ref(tokens, tokset)
        if zone is None or tokset & WHERE_WORDS:
            return Command("query", {"topic": "jungler"})
        return Command("jungler_seen", {"zone": zone})

    # --- consultas de objetivos e timers --------------------------------
    camp = next((CAMP_WORDS[t] for t in tokens if t in CAMP_WORDS), None)
    obj = next((OBJECTIVE_WORDS[t] for t in tokens if t in OBJECTIVE_WORDS), None)
    if obj and not camp:
        return Command("query", {"topic": "objective", "objective": obj})
    if tokset & TIMER_WORDS and not camp:
        return Command("query", {"topic": "timers"})

    # --- caranguejo ------------------------------------------------------
    if tokset & SCUTTLE_WORDS:
        zone = next((ZONE_WORDS[t] for t in tokens if t in ZONE_WORDS and ZONE_WORDS[t] in ("top", "bot")), None)
        if zone is None:
            return Command("unknown", {"text": text, "hint": "Qual caranguejo? De cima ou de baixo?"})
        return Command("camp_cleared", {"owner": "neutral", "camp": f"scuttle_{zone}"})

    # --- campo limpo ------------------------------------------------------
    if camp:
        owner = "enemy" if tokset & ENEMY_WORDS else "own"
        if tokset & OWN_WORDS:
            owner = "own"
        by_me = owner == "enemy" and bool(tokset & STEAL_WORDS)
        return Command("camp_cleared", {"owner": owner, "camp": camp, "by_me": by_me})

    return None


def _parse_setting(tokens, tokset, padded) -> Command | None:
    """Comandos que mudam o próprio assistente (ligar/desligar, volume, calibrar...)."""
    if any(f" {p} " in padded for p in SETTINGS_STATUS_PHRASES):
        return Command("settings_status")
    if tokset & CALIBRATE_WORDS:
        return Command("calibrate")
    if tokset & PAUSE_WORDS:
        return Command("setting", {"target": "assistant", "value": False})
    if tokset & RESUME_WORDS:
        return Command("setting", {"target": "assistant", "value": True})
    if "modo" in tokset or " sempre ouvindo " in padded or " apertar para falar " in padded:
        if tokset & {"continuo", "sempre"}:
            return Command("voice_mode", {"mode": "continuous"})
        if tokset & {"tecla", "apertar"}:
            return Command("voice_mode", {"mode": "push_to_talk"})
    up = bool(tokset & {"aumenta", "aumentar"}) or " mais alto " in padded
    down = bool(tokset & {"diminui", "diminuir"}) or " mais baixo " in padded
    if "volume" in tokset or up or down:
        if up:
            return Command("adjust", {"what": "volume", "delta": 1})
        if down:
            return Command("adjust", {"what": "volume", "delta": -1})
        if tokset & {"mais", "menos"}:
            return Command("adjust", {"what": "volume", "delta": 1 if "mais" in tokset else -1})
    if " mais rapido " in padded or " fala rapido " in padded:
        return Command("adjust", {"what": "rate", "delta": 1})
    if tokset & {"devagar", "lento"}:
        return Command("adjust", {"what": "rate", "delta": -1})

    off = bool(tokset & OFF_WORDS)
    on = bool(tokset & ON_WORDS) and not off
    if not (on or off):
        return None
    if tokset & {"campos", "campo", "acampamentos"} and tokset & ENEMY_WORDS:
        return Command("setting", {"target": "enemy_camps", "value": on})
    for keys, target in SETTING_TARGETS:
        if tokset & keys:
            return Command("setting", {"target": target, "value": on})
    return Command("unknown", {"hint": "Ligar ou desligar o quê? Ex.: desligar feitiços."})


def _find_zone_ref(tokens, tokset):
    """Zona ('top'/'mid'/'bot'/'base') ou referência a um campo ('camp', dono, id)."""
    camp = next((CAMP_WORDS[t] for t in tokens if t in CAMP_WORDS), None)
    if camp:
        # "jungler (inimigo) no meu azul" -> meu campo; "no azul dele/deles" -> campo inimigo.
        # "inimigo" logo depois de "jungler" descreve o jungler, não o campo.
        rest = list(tokens)
        for i, t in enumerate(rest):
            if t in JUNGLER_WORDS and i + 1 < len(rest) and rest[i + 1] in ("inimigo", "inimiga"):
                rest = rest[:i] + rest[i + 2:]
                break
        rest_set = set(rest)
        if rest_set & OWN_WORDS:
            owner = "own"
        elif rest_set & ENEMY_WORDS:
            owner = "enemy"
        else:
            owner = "own"
        return ("camp", owner, camp)
    for t in tokens:
        if t in ZONE_WORDS and t not in JUNGLER_WORDS:
            return ZONE_WORDS[t]
    return None


def _find_champion(norm: str, champions: list) -> dict | None:
    """Procura o nome de um campeão inimigo na frase.

    `champions` pode ser lista de nomes ou de dicts {"name", "is_jungler"}.
    """
    squashed = norm.replace(" ", "")
    best = None
    for champ in champions:
        info = champ if isinstance(champ, dict) else {"name": champ, "is_jungler": False}
        key = normalize(info["name"]).replace(" ", "")
        if len(key) >= 3 and key in squashed:
            if best is None or len(key) > len(normalize(best["name"])):
                best = info
    return best
