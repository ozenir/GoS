"""Dicas específicas por campeão. Adicione outros campeões seguindo o modelo."""

PROFILES = {
    "Shaco": {
        # Nível mínimo para um gank valer a pena.
        "gank_min_level": 3,
        "tips": {
            "objective_prep": "Coloque duas ou três caixas no pit antes do objetivo nascer.",
            "objective_now": "Deixe uma caixa na entrada do pit para segurar quem vier contestar.",
            "gank": "Chegue pelo Q por trás e guarde o W para a fuga dele.",
            "gank_no_flash": "Sem flash ele não escapa do medo da caixa.",
            "invade": "Deixe uma caixa no campo dele e saia antes que ele chegue.",
            "counter_gank": "Coloque caixas no caminho de onde o jungler deles vai entrar.",
        },
    },
}

DEFAULT_PROFILE = {"gank_min_level": 2, "tips": {}}


def get_profile(champion: str | None, configured: str = "auto") -> dict:
    name = champion if configured in (None, "", "auto") else configured
    return PROFILES.get(name or "", DEFAULT_PROFILE)
