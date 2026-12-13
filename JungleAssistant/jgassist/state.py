"""Leitura e modelo do estado da partida vindo da Live Client Data API."""

from dataclasses import dataclass, field

from .data import ROLES, SUMMONER_HASTE_ITEMS, other_team, spell_from_raw


def norm_name(name: str) -> str:
    return (name or "").strip().lower()


@dataclass
class Player:
    name: str
    champion: str
    team: str
    champion_id: str = ""      # id do Data Dragon (ex.: "MonkeyKing"), usado nos ícones
    position: str = ""
    level: int = 1
    is_dead: bool = False
    respawn_timer: float = 0.0
    spells: list = field(default_factory=list)
    items: list = field(default_factory=list)
    kills: int = 0
    deaths: int = 0
    assists: int = 0
    creep_score: int = 0
    aliases: set = field(default_factory=set)
    riot_id: str = ""          # "Nome#TAG" (para buscar o elo na API da Riot)

    @property
    def summoner_haste(self) -> int:
        return sum(SUMMONER_HASTE_ITEMS.get(i, 0) for i in self.items)

    @property
    def has_smite(self) -> bool:
        return "smite" in self.spells


def _player_from_json(p: dict) -> Player:
    spells = []
    for key in ("summonerSpellOne", "summonerSpellTwo"):
        s = (p.get("summonerSpells") or {}).get(key) or {}
        sid = spell_from_raw(s.get("rawDisplayName", ""), s.get("displayName", ""))
        if sid:
            spells.append(sid)
    riot_id = p.get("riotId") or ""
    game_name = p.get("riotIdGameName") or riot_id.split("#")[0]
    summoner = p.get("summonerName") or ""
    name = game_name or summoner or p.get("championName", "?")
    aliases = {norm_name(x) for x in (riot_id, game_name, summoner, riot_id.split("#")[0]) if x}
    scores = p.get("scores") or {}
    raw_champ = p.get("rawChampionName") or ""
    champ_id = raw_champ.split("game_character_displayname_")[-1] if raw_champ else ""
    if not champ_id:
        champ_id = "".join(c for c in p.get("championName", "") if c.isalnum())
    return Player(
        name=name,
        champion=p.get("championName", "?"),
        champion_id=champ_id,
        team=p.get("team", "ORDER"),
        position=(p.get("position") or "").upper(),
        level=int(p.get("level") or 1),
        is_dead=bool(p.get("isDead")),
        respawn_timer=float(p.get("respawnTimer") or 0.0),
        spells=spells,
        items=[int(i.get("itemID", 0)) for i in (p.get("items") or [])],
        kills=int(scores.get("kills", 0)),
        deaths=int(scores.get("deaths", 0)),
        assists=int(scores.get("assists", 0)),
        creep_score=int(scores.get("creepScore", 0)),
        aliases=aliases,
        riot_id=riot_id if "#" in riot_id else (f"{game_name}#{p['riotIdTagLine']}"
                                                if game_name and p.get("riotIdTagLine") else ""),
    )


def _assign_roles(players: list[Player]) -> None:
    """Garante que cada jogador tenha um papel, mesmo sem 'position' na API."""
    if all(p.position in ROLES for p in players) and len({p.position for p in players}) == len(players):
        return
    taken = {p.position for p in players if p.position in ROLES}
    if "JUNGLE" not in taken:
        for p in players:
            if p.has_smite and p.position not in ROLES:
                p.position = "JUNGLE"
                taken.add("JUNGLE")
                break
    free = [r for r in ROLES if r not in taken]
    for p in players:
        if p.position not in ROLES and free:
            p.position = free.pop(0)


class GameState:
    def __init__(self):
        self.reset()

    def reset(self):
        self.game_time = 0.0
        self.players: list[Player] = []
        self.me: Player | None = None
        self.my_team = "ORDER"
        self.enemy_team = "CHAOS"
        self.events: list[dict] = []
        self._last_event_id = -1
        self.signature = None
        self.my_hp = 0.0
        self.my_max_hp = 1.0
        self.my_gold = 0.0

    # ------------------------------------------------------------------
    def update(self, data: dict) -> list[dict]:
        """Atualiza o estado e retorna a lista de eventos novos."""
        self.game_time = float((data.get("gameData") or {}).get("gameTime", 0.0))
        self.players = [_player_from_json(p) for p in data.get("allPlayers", [])]
        for team in ("ORDER", "CHAOS"):
            _assign_roles([p for p in self.players if p.team == team])

        active = data.get("activePlayer") or {}
        stats = active.get("championStats") or {}
        self.my_hp = float(stats.get("currentHealth", 0.0) or 0.0)
        self.my_max_hp = float(stats.get("maxHealth", 0.0) or 0.0)
        self.my_gold = float(active.get("currentGold", 0.0) or 0.0)
        active_ids = {norm_name(active.get(k, "")) for k in ("riotId", "riotIdGameName", "summonerName")}
        active_ids.discard("")
        self.me = next((p for p in self.players if p.aliases & active_ids), None)
        if self.me is None and self.players:
            # Sem identificação: assume o jogador com golpear do time ORDER.
            self.me = next((p for p in self.players if p.has_smite), self.players[0])
        if self.me:
            self.my_team = self.me.team
            self.enemy_team = other_team(self.my_team)

        self.signature = tuple(sorted((p.team, p.champion) for p in self.players))

        new_events = []
        for ev in (data.get("events") or {}).get("Events", []):
            eid = int(ev.get("EventID", -1))
            if eid > self._last_event_id:
                new_events.append(ev)
        if new_events:
            self._last_event_id = max(int(e.get("EventID", -1)) for e in new_events)
            self.events.extend(new_events)
        return new_events

    # ------------------------------------------------------------------
    def allies(self) -> list[Player]:
        return [p for p in self.players if p.team == self.my_team]

    def enemies(self) -> list[Player]:
        return [p for p in self.players if p.team == self.enemy_team]

    def enemy_by_role(self, role: str) -> Player | None:
        return next((p for p in self.enemies() if p.position == role), None)

    def enemy_jungler(self) -> Player | None:
        return self.enemy_by_role("JUNGLE") or next((p for p in self.enemies() if p.has_smite), None)

    def find_player(self, name: str) -> Player | None:
        key = norm_name(name)
        if not key:
            return None
        for p in self.players:
            if key in p.aliases:
                return p
        return None

    def enemy_by_champion(self, champion: str) -> Player | None:
        key = norm_name(champion).replace(" ", "").replace("'", "").replace(".", "")
        for p in self.enemies():
            if norm_name(p.champion).replace(" ", "").replace("'", "").replace(".", "") == key:
                return p
        return None

    @property
    def my_hp_ratio(self) -> float:
        return self.my_hp / self.my_max_hp if self.my_max_hp > 0 else 1.0

    def alive_counts(self) -> tuple[int, int]:
        allies = sum(1 for p in self.allies() if not p.is_dead)
        enemies = sum(1 for p in self.enemies() if not p.is_dead)
        return allies, enemies
