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

    # Tempo de deslocamento aproximado entre zonas (segundos).
    "travel": {
        "same": 8,
        "adjacent": 18,
        "cross": 35,
        "from_base": {"top": 40, "mid": 30, "bot": 40, "base": 0},
    },

    # Informação sobre o jungler inimigo vale por quanto tempo (s).
    "jungler_info_ttl": 60,

    # Campeão que você joga; usado para dicas específicas (veja profiles.py).
    "champion_profile": "auto",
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
