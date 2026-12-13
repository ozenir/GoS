"""Dicas de build pela composição do time inimigo.

Usa a classe e o tipo de dano de cada campeão (Data Dragon) e listas curtas de
campeões com cura, escudo, supressão e invisibilidade. Os nomes dos itens vêm do
Data Dragon em português; itens que saíram do jogo no patch atual são pulados.
Os ids e nomes abaixo são só a reserva para quando não houver internet.
"""

from dataclasses import dataclass, field

# Campeões (id do Data Dragon) por característica que muda a build.
HEALERS = {"Aatrox", "Briar", "DrMundo", "Fiddlesticks", "Illaoi", "Maokai", "Nami", "Olaf", "Sona",
           "Soraka", "Swain", "Sylas", "Trundle", "Vladimir", "Volibear", "Warwick", "Yuumi", "Zac",
           "Seraphine", "Senna", "Milio", "Samira", "Gwen", "Taric", "Kayn", "Nidalee", "Udyr",
           "Belveth", "Darius", "Renekton", "Irelia", "Hecarim", "Viego", "Mordekaiser"}
SHIELDERS = {"Lulu", "Janna", "Karma", "Sett", "Yasuo", "Yone", "Seraphine", "Lux", "Orianna",
             "Rakan", "Ivern", "Shen", "Riven", "Camille", "Sion", "Skarner", "Renata", "Milio",
             "TahmKench", "Braum", "Mordekaiser", "Malphite", "Rell"}
# Supressão e controles que o Faixa de Mercúrio remove (arremessos não contam).
SUPPRESSION = {"Malzahar", "Warwick", "Skarner", "Urgot", "Mordekaiser", "TwistedFate", "Leona",
               "Ashe", "Sejuani", "Morgana", "Lux"}
STEALTH = {"Evelynn", "Twitch", "Shaco", "Akshan", "KhaZix", "Rengar", "Pyke", "Talon", "Wukong",
           "MonkeyKing", "Vayne", "Kindred", "Teemo", "Neeko", "Senna", "Qiyana", "Nocturne"}
AUTO_ATTACK = {"Yasuo", "Yi", "MasterYi", "Tryndamere", "Jax", "Fiora", "Kayle", "Vayne", "Twitch",
               "KogMaw", "Jinx", "Kaisa", "Xayah", "Belveth", "Gwen", "Warwick", "Udyr", "Lillia",
               "Nilah", "Smolder", "Zeri", "Aphelios", "Samira", "Draven"}
# Campeões que a classe do Data Dragon engana no tipo de dano.
FORCE_AP = {"Kayle", "Katarina", "Corki", "Diana", "Ekko", "Evelynn", "Fizz", "Gragas", "Kennen",
            "Mordekaiser", "Nidalee", "Rumble", "Sylas", "Teemo", "Elise", "Lillia",
            "Fiddlesticks", "Amumu", "Zac", "Sejuani", "Maokai", "Gwen", "Akali", "Vladimir"}
FORCE_AD = {"Ezreal", "Kaisa", "Varus", "Kindred", "Graves", "Talon", "Zed", "Qiyana", "Rengar",
            "KhaZix", "Pantheon", "Nocturne", "Viego", "Yasuo", "Yone", "Sett", "Briar", "Naafiri"}

# id do item -> nome de reserva (pt-BR)
ITEMS = {
    3033: "Lembrete Mortal", 3123: "Chamado do Carrasco", 6609: "Serra-Cadeia Quimpunk",
    3165: "Morellonomicon", 3916: "Orbe do Esquecimento", 3075: "Armadura de Espinhos",
    3076: "Colete de Espinhos", 3047: "Botas Galvanizadas de Aço", 3111: "Botas de Mercúrio",
    3156: "Mandíbula de Malmortius", 3102: "Véu da Banshee", 3157: "Ampulheta de Zhonya",
    3026: "Anjo Guardião", 6333: "Dança da Morte", 3143: "Presságio de Randuin",
    3110: "Coração Congelado", 3036: "Lembranças do Lorde Dominik", 3071: "Cutelo Negro",
    3135: "Cajado do Vazio", 6653: "Tormento de Liandry", 3153: "Lâmina do Rei Destruído",
    6695: "Presa da Serpente", 3140: "Faixa de Mercúrio", 3139: "Cimitarra Mercurial",
    4401: "Força da Natureza", 2504: "Rookern Kaênica", 3364: "Lente do Oráculo",
    2055: "Sentinela de Controle", 3091: "Fim da Razão", 3065: "Visage Espiritual",
}

# Tipo do seu dano -> itens de cada situação (em ordem de preferência).
BY_SITUATION = {
    "antiheal": {"ad": [3033, 3123, 6609], "ap": [3165, 3916], "tank": [3075, 3076]},
    "magic_heavy": {"ad": [3111, 3156], "ap": [3111, 3102], "tank": [3111, 4401, 2504, 3065]},
    "physical_heavy": {"ad": [3047, 3026, 6333], "ap": [3047, 3157], "tank": [3047, 3143, 3110]},
    "tanks": {"ad": [3036, 3071, 3153], "ap": [3135, 6653], "tank": [3071]},
    "shields": {"ad": [6695], "ap": [], "tank": []},
    "suppression": {"ad": [3140, 3139, 3111], "ap": [3111, 3102], "tank": [3111]},
    "assassins": {"ad": [3026, 6333], "ap": [3157], "tank": []},
    "auto_attack": {"ad": [6333], "ap": [3157], "tank": [3143, 3110, 3091]},
    "stealth": {"ad": [3364, 2055], "ap": [3364, 2055], "tank": [3364, 2055]},
}
TITLE = {
    "antiheal": "Anticura",
    "magic_heavy": "Muito dano mágico",
    "physical_heavy": "Muito dano físico",
    "tanks": "Tanques",
    "shields": "Escudos",
    "suppression": "Supressão/controle pesado",
    "assassins": "Assassinos",
    "auto_attack": "Dano de ataque básico",
    "stealth": "Invisíveis",
}
SPOKEN = {
    "antiheal": "anticura",
    "magic_heavy": "resistência mágica",
    "physical_heavy": "armadura",
    "tanks": "penetração contra tanques",
    "shields": "algo contra escudos",
    "suppression": "proteção contra controle",
    "assassins": "proteção contra assassinos",
    "auto_attack": "armadura contra ataques básicos",
    "stealth": "Lente do Oráculo e sentinela de controle",
}


@dataclass
class Tip:
    situation: str
    reason: list = field(default_factory=list)     # nomes dos campeões inimigos
    items: list = field(default_factory=list)      # nomes dos itens
    score: float = 0.0
    item_ids: list = field(default_factory=list)
    reason_ids: list = field(default_factory=list)  # ids do Data Dragon (ícones)
    costs: list = field(default_factory=list)

    def as_dict(self) -> dict:
        """Para o painel desenhado (ícones dos itens e campeões)."""
        return {"situation": self.situation, "title": self.title,
                "reason": [{"id": i, "name": n} for i, n in zip(self.reason_ids, self.reason)],
                "items": [{"id": i, "name": n, "cost": c} for i, n, c in zip(self.item_ids, self.items, self.costs)]}

    @property
    def title(self) -> str:
        return TITLE[self.situation]

    def line(self) -> str:
        """Linha curta do overlay: 'Anticura: Lembrete Mortal / Chamado do Carrasco (Soraka, Aatrox)'."""
        who = f" ({', '.join(self.reason[:2])})" if self.reason else ""
        return f"{self.title}: {' / '.join(self.items[:2])}{who}"

    def spoken(self) -> str:
        who = " e ".join(self.reason[:2])
        return f"{SPOKEN[self.situation]}, por causa de {who}" if who else SPOKEN[self.situation]


def damage_type(champ_id: str, info: dict | None, tags: list) -> str:
    if champ_id in FORCE_AP:
        return "ap"
    if champ_id in FORCE_AD:
        return "ad"
    if info:
        return "ap" if info.get("magic", 0) > info.get("attack", 0) else "ad"
    return "ap" if "Mage" in tags else "ad"


def my_style(me, data, configured: str = "auto") -> str:
    if configured in ("ad", "ap", "tank"):
        return configured
    c = data.champion(me.champion_id, me.champion) if (me and data) else None
    if c is None:
        return "ad"
    if "Tank" in c["tags"] and c["info"].get("defense", 0) >= 7:
        return "tank"
    return damage_type(c["id"], c["info"], c["tags"])


def analyze(enemies, me, data, style: str = "auto", limit: int = 4) -> list[Tip]:
    """Dicas mais importantes primeiro."""
    style = my_style(me, data, style)
    ap, ad, tanks, assassins = [], [], [], []
    healers, shields, supp, stealth, autos = [], [], [], [], []
    idmap = {}
    for p in enemies:
        c = data.champion(p.champion_id, p.champion) if data else None
        cid = c["id"] if c else p.champion_id
        idmap[p.champion] = cid
        tags = c["tags"] if c else []
        info = c["info"] if c else None
        (ap if damage_type(cid, info, tags) == "ap" else ad).append(p.champion)
        if "Tank" in tags or (info and info.get("defense", 0) >= 8):
            tanks.append(p.champion)
        if "Assassin" in tags:
            assassins.append(p.champion)
        if cid in HEALERS:
            healers.append(p.champion)
        if cid in SHIELDERS:
            shields.append(p.champion)
        if cid in SUPPRESSION:
            supp.append(p.champion)
        if cid in STEALTH:
            stealth.append(p.champion)
        if cid in AUTO_ATTACK or "Marksman" in tags:
            autos.append(p.champion)

    found: list[Tip] = []

    def add(situation, who, score):
        if score <= 0:
            return
        ids = [i for i in BY_SITUATION[situation][style] if (data is None or data.item_available(i))][:3]
        if ids:
            names = [data.item_name(i, ITEMS[i]) if data else ITEMS[i] for i in ids]
            costs = [data.item_cost(i) if data else 0 for i in ids]
            found.append(Tip(situation, who, names, score, ids, [idmap.get(n, n) for n in who], costs))

    add("antiheal", healers, len(healers) * 1.2 - 0.5)
    add("magic_heavy", ap, len(ap) - 2.5)
    add("physical_heavy", ad, len(ad) - 2.5)
    add("tanks", tanks, len(tanks) - 1.2)
    add("shields", shields, len(shields) - 1.5)
    add("suppression", supp, 0.9 if supp else 0)
    add("assassins", assassins, len(assassins) - 1.2)
    add("auto_attack", autos, len(autos) - 1.5 if style == "tank" else len(autos) - 2.5)
    add("stealth", stealth, 0.8 if stealth else 0)
    found.sort(key=lambda t: -t.score)
    return found[:limit]
