"""Rastreadores: campos, feitiços inimigos, objetivos e jungler inimigo."""

from dataclasses import dataclass

from .data import CAMP_HALF, CAMPS, OBJECTIVES, SCUTTLES, SUMMONER_SPELLS
from .mapdata import DEST_POS, FOUNTAIN, classify, coarse_zone, travel_seconds


# ==========================================================================
# Campos
# ==========================================================================
@dataclass
class CampTimer:
    next_spawn: float
    known: bool          # True se sabemos de fato quando nasce
    cleared_at: float | None = None


class CampTracker:
    """Timers dos seus campos, dos campos inimigos e dos caranguejos.

    owner: "own" | "enemy" | "neutral" (caranguejos).
    """

    def __init__(self, timers: dict):
        self.t = timers
        self.camps: dict[tuple[str, str], CampTimer] = {}
        for camp_id, info in CAMPS.items():
            first = self.t["buff_first_spawn"] if info["kind"] == "buff" else self.t["small_first_spawn"]
            self.camps[("own", camp_id)] = CampTimer(first, known=True)
            self.camps[("enemy", camp_id)] = CampTimer(first, known=True)
        for sid in SCUTTLES:
            self.camps[("neutral", sid)] = CampTimer(self.t["scuttle_first_spawn"], known=True)

    def respawn_of(self, camp_id: str) -> float:
        if camp_id in SCUTTLES:
            return self.t["scuttle_respawn"]
        return self.t["buff_respawn"] if CAMPS[camp_id]["kind"] == "buff" else self.t["small_respawn"]

    def mark_cleared(self, owner: str, camp_id: str, at: float) -> CampTimer:
        if camp_id in SCUTTLES:
            owner = "neutral"
        timer = self.camps[(owner, camp_id)]
        timer.cleared_at = at
        timer.next_spawn = at + self.respawn_of(camp_id)
        timer.known = True
        return timer

    def remaining(self, owner: str, camp_id: str, now: float) -> float:
        if camp_id in SCUTTLES:
            owner = "neutral"
        return max(0.0, self.camps[(owner, camp_id)].next_spawn - now)

    def is_up(self, owner: str, camp_id: str, now: float) -> bool:
        return self.remaining(owner, camp_id, now) <= 0

    def cleared(self, owner: str) -> list[tuple[str, CampTimer]]:
        return [(cid, t) for (o, cid), t in self.camps.items() if o == owner and t.cleared_at is not None]

    @staticmethod
    def half(team: str, camp_id: str) -> str:
        if camp_id in SCUTTLES:
            return SCUTTLES[camp_id]["zone"]
        return CAMP_HALF[team][camp_id]


# ==========================================================================
# Feitiços inimigos (informados por voz)
# ==========================================================================
class SpellTracker:
    def __init__(self, cooldown_overrides: dict | None = None):
        self.cd = {k: v["cd"] for k, v in SUMMONER_SPELLS.items()}
        self.cd.update(cooldown_overrides or {})
        self.ready_at: dict[tuple[str, str], float] = {}  # (player name, spell) -> tempo

    def cooldown(self, spell: str, haste: int = 0) -> float:
        return self.cd.get(spell, 300) * 100.0 / (100.0 + haste)

    def mark_used(self, player_name: str, spell: str, at: float, haste: int = 0) -> float:
        ready = at + self.cooldown(spell, haste)
        self.ready_at[(player_name, spell)] = ready
        return ready

    def reset(self, player_name: str, spell: str | None = None):
        for key in list(self.ready_at):
            if key[0] == player_name and (spell is None or key[1] == spell):
                del self.ready_at[key]

    def remaining(self, player_name: str, spell: str, now: float) -> float:
        ready = self.ready_at.get((player_name, spell))
        return max(0.0, ready - now) if ready is not None else 0.0

    def down_spells(self, player_name: str, now: float) -> dict[str, float]:
        out = {}
        for (name, spell), ready in self.ready_at.items():
            if name == player_name and ready > now:
                out[spell] = ready - now
        return out

    def pop_returned(self, now: float) -> list[tuple[str, str]]:
        """Remove e retorna feitiços que acabaram de voltar."""
        back = [k for k, ready in self.ready_at.items() if ready <= now]
        for k in back:
            del self.ready_at[k]
        return back


# ==========================================================================
# Objetivos neutros
# ==========================================================================
class ObjectiveTracker:
    def __init__(self, timers: dict):
        self.t = timers
        self.next_spawn = {
            "dragon": timers["dragon_first_spawn"],
            "grubs": timers["grubs_spawn"],
            "herald": timers["herald_spawn"],
            "baron": timers["baron_spawn"],
        }
        self.gone = {"dragon": False, "grubs": False, "herald": False, "baron": False}
        self.dragons = {"ORDER": 0, "CHAOS": 0}
        self.elder_next = False
        self.grubs_killed = 0
        self.grubs_by_team = {"ORDER": 0, "CHAOS": 0}

    def is_available(self, obj: str, now: float) -> bool:
        if self.gone[obj]:
            return False
        if obj == "grubs" and now >= self.t["grubs_despawn"]:
            return False
        if obj == "herald" and now >= self.t["herald_despawn"]:
            return False
        return True

    def remaining(self, obj: str, now: float) -> float | None:
        """Segundos até nascer (0 = vivo). None se não vai mais nascer."""
        if not self.is_available(obj, now):
            return None
        return max(0.0, self.next_spawn[obj] - now)

    def name(self, obj: str) -> str:
        if obj == "dragon" and self.elder_next:
            return "dragão ancião"
        return OBJECTIVES[obj]["pt"]

    @staticmethod
    def plural(obj: str) -> bool:
        return OBJECTIVES[obj].get("plural", False)

    def on_kill(self, obj: str, team: str | None, at: float):
        if obj == "dragon":
            if team in self.dragons:
                self.dragons[team] += 1
                if self.dragons[team] >= 4:
                    self.elder_next = True
            self.next_spawn["dragon"] = at + (self.t["elder_respawn"] if self.elder_next else self.t["dragon_respawn"])
        elif obj == "baron":
            self.next_spawn["baron"] = at + self.t["baron_respawn"]
        elif obj == "herald":
            self.gone["herald"] = True
        elif obj == "grubs":
            self.grubs_killed += 1
            if team in self.grubs_by_team:
                self.grubs_by_team[team] += 1
            if self.grubs_killed >= self.t["grubs_count"]:
                self.gone["grubs"] = True


# ==========================================================================
# Onde cada inimigo foi visto por último
# ==========================================================================
@dataclass
class Sighting:
    pos: tuple
    zone: str
    at: float
    source: str        # minimapa, abate, objetivo, torre, campo, voz, morte
    label: str = ""


class PresenceTracker:
    """Última posição conhecida de cada inimigo, vinda de qualquer fonte."""

    def __init__(self, move_speed: float, path_factor: float, ttl: float):
        self.move_speed = move_speed
        self.path_factor = path_factor
        self.ttl = ttl
        self.last: dict[str, Sighting] = {}

    def report(self, name: str, pos, at: float, source: str, label: str = "") -> Sighting:
        sighting = Sighting(tuple(pos), coarse_zone(pos), at, source, label)
        self.last[name] = sighting
        return sighting

    def get(self, name: str) -> Sighting | None:
        return self.last.get(name)

    def fresh(self, name: str, now: float) -> Sighting | None:
        seen = self.last.get(name)
        if seen and now - seen.at <= self.ttl:
            return seen
        return None

    def travel(self, a, b) -> float:
        return travel_seconds(a, b, self.move_speed, self.path_factor)

    def time_to_reach(self, name: str, dst, now: float, player=None) -> float | None:
        """Segundos que o inimigo `name` leva para chegar em `dst`.

        dst: nome ("top", "mid", "bot", "dragon", "baron"...) ou posição (x, y).
        Retorna None quando não há informação recente (assuma que pode estar perto).
        """
        dst_pos = DEST_POS[dst] if isinstance(dst, str) else dst
        if player is not None and player.is_dead:
            return player.respawn_timer + self.travel(FOUNTAIN[player.team], dst_pos)
        seen = self.fresh(name, now)
        if seen is None:
            return None
        return max(0.0, self.travel(seen.pos, dst_pos) - (now - seen.at))


class JunglerTracker:
    """Atalho para a presença do jungler inimigo."""

    def __init__(self, presence: PresenceTracker, state):
        self.presence = presence
        self.state = state

    @property
    def ttl(self) -> float:
        return self.presence.ttl

    def _player(self):
        return self.state.enemy_jungler()

    @property
    def name(self) -> str:
        jg = self._player()
        return jg.name if jg else "?jungler"

    @property
    def last(self) -> Sighting | None:
        return self.presence.get(self.name)

    def fresh(self, now: float) -> Sighting | None:
        return self.presence.fresh(self.name, now)

    def report(self, where, at: float, source: str, label: str = "") -> Sighting:
        if isinstance(where, str) and not label:
            label = "na base" if where == "base" else f"no {where}"
        pos = zone_pos(where, self._player()) if isinstance(where, str) else where
        if not label:
            label = classify(pos, self.state.my_team).label
        return self.presence.report(self.name, pos, at, source, label)

    def time_to_reach(self, dst, now: float, jungler=None) -> float | None:
        return self.presence.time_to_reach(self.name, dst, now, jungler or self._player())


def zone_pos(zone: str, player=None):
    """Posição representativa de uma zona grossa ("base" = fonte do jogador)."""
    if zone == "base":
        return FOUNTAIN[player.team] if player is not None else DEST_POS["base"]
    return DEST_POS[zone]
