"""Configuração: valores padrão + sobrescrita por config.json."""

import copy
import json
import os

DEFAULTS = {
    # API oficial do cliente do LoL (só existe durante uma partida).
    "live_client_url": "https://127.0.0.1:2999/liveclientdata/allgamedata",
    "poll_interval": 1.0,

    "voice": {
        "enabled": True,
        # "push_to_talk": só escuta com a tecla apertada; "continuous": sempre ouvindo.
        "mode": "push_to_talk",
        "push_to_talk_key": "caps lock",
        "vosk_model_path": "models/vosk-model-small-pt-0.3",
        "sample_rate": 16000,
        "input_device": None,
        # Restringe o reconhecimento às palavras de comando (bem mais preciso).
        "use_grammar": True,
    },

    "tts": {
        "enabled": True,
        "rate": 200,
        "volume": 1.0,
        # Parte do nome da voz a procurar (Windows: "Maria" = pt-BR).
        "voice_hints": ["maria", "brazil", "portug", "pt-br", "pt_br"],
        # Avisos que ficam na fila mais tempo que isso são descartados.
        "max_queue_age": 8,
    },

    "features": {
        "camp_timers": True,
        "enemy_camp_timers": True,
        "objective_timers": True,
        # Timers de feitiços inimigos informados por voz. Veja o README sobre
        # a política da Riot antes de usar em partidas ranqueadas.
        "enemy_spell_timers": True,
        "jungler_tracker": True,
        "advisor": True,
    },

    "alerts": {
        "camp_lead": 15,
        "enemy_camp_lead": 30,
        "objective_leads": [60, 30],
        "advisor_interval": 40,
        "advisor_min_score": 4.0,
        "min_gap_same_alert": 20,
    },

    # Tempos em segundos de jogo. CONFIRA NO PATCH ATUAL e ajuste aqui.
    "timers": {
        "buff_first_spawn": 90,
        "buff_respawn": 300,
        "small_first_spawn": 90,
        "small_respawn": 135,
        "scuttle_first_spawn": 210,
        "scuttle_respawn": 150,
        "dragon_first_spawn": 300,
        "dragon_respawn": 300,
        "elder_respawn": 360,
        "grubs_spawn": 480,
        "grubs_despawn": 885,
        "grubs_count": 3,
        "herald_spawn": 900,
        "herald_despawn": 1185,
        "baron_spawn": 1200,
        "baron_respawn": 360,
    },

    # Tempo (s) para o seu time matar cada objetivo. Ajuste ao seu nível de jogo.
    "objective_kill_time": {"dragon": 35, "grubs": 40, "herald": 40, "baron": 45},

    # Deslocamento: velocidade média (unidades/s) e fator de caminho (paredes).
    "move_speed": 380,
    "path_factor": 1.3,

    # Por quanto tempo (s) uma posição vista continua valendo.
    "jungler_info_ttl": 60,

    # Mudança de recarga de feitiços, ex.: {"flash": 300}.
    "spell_cooldowns": {},

    # Antes de um objetivo: sugerir voltar à base com este ouro ou vida baixa.
    "recall": {"gold": 1100, "hp_ratio": 0.4, "window": [70, 130]},

    # Visão do minimapa e da tela (opcional, precisa calibrar: veja o README).
    "vision": {
        "enabled": True,
        "fps": 4,
        # [esquerda, topo, largura, altura] do minimapa em pixels da tela. Use calibrar.bat.
        "minimap_rect": None,
        "monitor": 1,
        # Tamanho do ícone do campeão em relação à largura do minimapa (a calibração ajusta).
        "icon_ratio": 0.085,
        "match_threshold": 0.62,
        "require_red_ring": True,
        # Inimigo sumido do minimapa por este tempo (s) = desaparecido.
        "mia_seconds": 7,
        # Jungler inimigo a menos dessa distância (unidades do jogo) de você = perigo.
        "danger_distance": 2600,
        "ally_health": {
            "low_ratio": 0.3,
            # Cor da barra de vida dos aliados em HSV do OpenCV (H 0-180).
            "hsv_low": [90, 90, 110],
            "hsv_high": [115, 255, 255],
            # Largura da barra de vida de campeão em relação à largura da tela.
            "bar_width_ratio": [0.035, 0.08],
            # Altura da barra em relação à altura da tela (a de mana é mais fina e fica de fora).
            "bar_height_ratio": [0.0065, 0.016],
            # Leituras seguidas com a mesma barra baixa antes de avisar.
            "confirm_reads": 2,
        },
        # Quais avisos da visão ficam ligados.
        # "ally_health" é experimental e vem desligado (pode confundir com a barra de mana).
        "alerts": {"jungler": True, "mia": True, "danger": True, "ally_health": False},
        "debug_dir": None,
    },

    "ui": {
        # O assistente começa ligado ao abrir.
        "start_enabled": True,
    },

    # Campeão que você joga; usado para dicas específicas (veja profiles.py).
    "champion_profile": "auto",

    # Modo competitivo: desliga o que pode ir contra as regras da Riot para apps de terceiros
    # (timers de feitiços e de campos inimigos, leitura do minimapa e conselhos do tipo
    # "faça isso"). Os conselhos viram informação: números, timers e onde o jungler foi visto.
    "competitive_mode": True,
    # Exceções que você aceita no modo competitivo (zona cinzenta, por sua conta e risco).
    # jungler_minimap: a visão do minimapa continua ligada só para dizer onde o jungler
    # inimigo apareceu (laners sumidos, perigo e vida de aliado continuam desligados).
    "competitive_exceptions": {"jungler_minimap": True},

    # Lembrete para olhar o minimapa (bip curto ou a voz dizendo "mapa").
    "map_reminder": {
        "enabled": True,
        "mode": "bip",                  # "bip" ou "voz"
        "interval": 10,                 # segundos (treino 5, normal 10, leve 20)
        "faster_near_objectives": True, # metade do intervalo no minuto antes de um objetivo
        "start_at": 90,                 # começa quando os campos nascem
        "volume": 0.35,
    },

    # Ouro por minuto e tempo do primeiro item (estimados pelos itens + ouro no bolso).
    "economy": {
        "enabled": True,
        "gpm_alert": True,
        "report_from": 480,             # primeiro relatório aos 8:00
        "report_every": 300,            # depois a cada 5 minutos
        "first_item_alert": True,
        # Faixas próprias, ex.: {"JUNGLE": [420, 370, 320]} (excelente, bom, na média).
        "gpm_grades": {},
        # Primeiro item lendário em segundos: excelente, bom, na média (depois = atrasado).
        "first_item_grades": [540, 630, 720],
    },

    # Elo dos jogadores da partida (cliente do LoL; chave da API da Riot é opcional).
    "rank": {
        "enabled": True,
        "announce": True,
        "riot_api_key": "",
        "platform": "br1",
        "region": "americas",
        "league_dir": "",               # pasta do LoL, se não for C:\\Riot Games\\League of Legends
    },

    # Dicas de build pela composição inimiga.
    "builds": {
        "enabled": True,
        "announce": True,               # fala a dica principal no começo da partida
        "style": "auto",                # "auto", "ad", "ap" ou "tank"
    },

    # Painel por cima do jogo (precisa do jogo em modo "Sem bordas"/janela).
    "overlay": {
        "enabled": True,
        "position": "direita",          # "direita" ou "esquerda"
        "opacity": 0.92,
        "scale": 1.1,                   # tamanho (já se ajusta à resolução da tela)
        "max_builds": 2,                # quantas dicas de build mostrar
        "show_builds": True,
        "show_rank": True,
        "show_economy": True,
        "show_jungler": True,
    },
}


def _deep_merge(base: dict, override: dict) -> dict:
    out = copy.deepcopy(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = _deep_merge(out[key], value)
        else:
            out[key] = value
    return out


def load_config(path: str | None = None) -> dict:
    cfg = copy.deepcopy(DEFAULTS)
    if path and os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            user = json.load(fh)
        user = {k: v for k, v in user.items() if not k.startswith("_")}
        cfg = _deep_merge(cfg, user)
    return cfg


def save_user_config(path: str, updates: dict) -> dict:
    """Grava `updates` no config.json do usuário, mantendo o que já estava lá."""
    current = {}
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            current = json.load(fh)
    merged = _deep_merge(current, updates)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(merged, fh, ensure_ascii=False, indent=2)
    return merged


def get_path(cfg: dict, path: str):
    node = cfg
    for part in path.split("."):
        node = node[part]
    return node


def set_path(cfg: dict, path: str, value) -> dict:
    """Muda cfg["a"]["b"] = value a partir de "a.b" e devolve o trecho {"a": {"b": value}}."""
    parts = path.split(".")
    node = cfg
    for part in parts[:-1]:
        node = node.setdefault(part, {})
    node[parts[-1]] = value
    patch = value
    for part in reversed(parts):
        patch = {part: patch}
    return patch
