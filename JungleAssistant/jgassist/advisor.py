"""Motor de decisão: gank, objetivo, invasão ou farm.

A decisão usa só informação que o jogador tem: placar (quem está morto e
por quanto tempo), eventos da partida e o que você informou por voz
(feitiços usados, onde o jungler inimigo foi visto, campos limpos).
"""

from dataclasses import dataclass, field

from .data import CAMPS, LANE_PT, LANES, OBJECTIVES, ROLE_PT, SUMMONER_SPELLS, ZONE_SHORT_PT
from .util import cap, duration_pt

OBJECTIVE_VALUE = {"dragon": 3.0, "grubs": 2.5, "herald": 3.0, "baron": 4.0}


@dataclass
class Recommendation:
    kind: str            # objective | gank | invade | farm | danger
    target: str
    score: float
    window: float | None
    text: str
    reasons: list = field(default_factory=list)

    @property
    def key(self) -> str:
        return f"{self.kind}:{self.target}"


class Advisor:
    def __init__(self, cfg, state, camps, spells, objectives, jungler, profile):
        self.cfg = cfg
        self.state = state
        self.camps = camps
        self.spells = spells
        self.objectives = objectives
        self.jungler = jungler
        self.profile = profile

    # ------------------------------------------------------------------
    # Situação geral
    # ------------------------------------------------------------------
    def numbers(self):
        """(aliados vivos, inimigos vivos, janela de vantagem em s ou None)."""
        allies, enemies = self.state.alive_counts()
        window = None
        if enemies < allies:
            diff = allies - enemies
            respawns = sorted(p.respawn_timer for p in self.state.enemies() if p.is_dead)
            if len(respawns) >= diff:
                window = respawns[diff - 1]
        return allies, enemies, window

    def jungler_info(self, now: float) -> str:
        jg = self.state.enemy_jungler()
        if jg is None:
            return "Não sei quem é o jungler inimigo."
        if jg.is_dead:
            return f"{jg.champion} está morto, volta em {duration_pt(jg.respawn_timer)}."
        seen = self.jungler.last
        if seen is None:
            return f"Sem informação do {jg.champion}. Nível {jg.level}."
        ago = now - seen.at
        fresh = "" if ago <= self.jungler.ttl else " Informação antiga, cuidado."
        return (f"{jg.champion} visto {ZONE_SHORT_PT.get(seen.zone, seen.zone)} "
                f"há {duration_pt(ago)}. Nível {jg.level}.{fresh}")

    def _jg_reason(self, zone: str, jg_time: float | None, now: float) -> str | None:
        jg = self.state.enemy_jungler()
        if jg is None:
            return None
        if jg.is_dead:
            return f"jungler deles morto por {duration_pt(jg.respawn_timer)}"
        seen = self.jungler.fresh(now)
        if seen is None:
            return None
        if seen.zone == zone or (jg_time is not None and jg_time < 10):
            return f"jungler deles está perto, visto {ZONE_SHORT_PT[seen.zone]}"
        return f"jungler deles visto {ZONE_SHORT_PT[seen.zone]}"

    # ------------------------------------------------------------------
    # Recomendações
    # ------------------------------------------------------------------
    def recommendations(self, now: float) -> list[Recommendation]:
        recs: list[Recommendation] = []
        allies, enemies, num_window = self.numbers()
        recs += self._objective_recs(now, allies, enemies, num_window)
        recs += self._gank_recs(now)
        recs += self._invade_recs(now)
        danger = self._danger_rec(allies, enemies)
        if danger:
            recs.append(danger)
        recs.append(self._farm_rec(now))
        recs.sort(key=lambda r: r.score, reverse=True)
        return recs

    def _objective_recs(self, now, allies, enemies, num_window):
        recs = []
        tips = self.profile.get("tips", {})
        jg = self.state.enemy_jungler()
        for obj, info in OBJECTIVES.items():
            rem = self.objectives.remaining(obj, now)
            if rem is None or rem > 45:
                continue
            zone = info["zone"]
            kill_time = self.cfg["objective_kill_time"][obj]
            jg_time = self.jungler.time_to_reach(zone, now, jg)
            reasons = []
            score = OBJECTIVE_VALUE[obj]

            # Tempo seguro: o maior entre "jungler longe" e "vantagem numérica".
            safe = max(jg_time or 0.0, num_window or 0.0)
            window = max(0.0, safe - rem) if safe else None

            if jg_time is None:
                score -= 1.5
            elif jg_time - rem >= kill_time:
                score += 2.5
            elif jg_time - rem >= kill_time * 0.6:
                score += 1.0
            else:
                score -= 2.0
            jg_reason = self._jg_reason(zone, jg_time, now)
            if jg_reason:
                reasons.append(jg_reason)

            diff = allies - enemies
            if diff > 0:
                score += 1.5 * diff
                reasons.append(f"{allies} contra {enemies}")
                if num_window and num_window - rem >= kill_time:
                    score += 1.0
            elif diff < 0:
                score += 2.0 * diff
                reasons.append(f"desvantagem {allies} contra {enemies}")

            near_dead = [p for p in self.state.enemies()
                         if p.is_dead and p.position in LANES.get(zone, [])]
            if near_dead:
                score += 0.8 * len(near_dead)
                reasons.append(" e ".join(p.champion for p in near_dead) + " morto" +
                               ("s" if len(near_dead) > 1 else ""))

            if obj == "baron" and not (diff >= 1 and (jg_time or 0) >= kill_time):
                score -= 3.0

            name = cap(self.objectives.name(obj))
            plural = self.objectives.plural(obj)
            if rem > 0:
                head = f"{name} nasce{'m' if plural else ''} em {duration_pt(rem)}"
            else:
                head = f"{name} {'estão vivas' if plural else 'está vivo'}"
            if window and window >= 5:
                text = f"{head}. Você tem cerca de {duration_pt(window)} para fazer."
            else:
                text = f"{head}."
            if reasons:
                text += " " + cap(", ".join(reasons)) + "."
            tip = tips.get("objective_now" if rem == 0 else "objective_prep")
            if tip and score >= 3:
                text += " " + tip
            recs.append(Recommendation("objective", obj, score, window, text, reasons))
        return recs

    def _gank_recs(self, now):
        recs = []
        tips = self.profile.get("tips", {})
        jg = self.state.enemy_jungler()
        me = self.state.me
        for lane, roles in LANES.items():
            laners = [self.state.enemy_by_role(r) for r in roles]
            laners = [p for p in laners if p is not None and not p.is_dead]
            if not laners:
                continue
            score = 1.0
            reasons = []
            flash_down = []
            min_flash = None
            for p in laners:
                down = self.spells.down_spells(p.name, now) if self.cfg["features"]["enemy_spell_timers"] else {}
                if "flash" in down:
                    flash_down.append(p)
                    score += 2.5 if len(flash_down) == 1 else 1.0
                    min_flash = down["flash"] if min_flash is None else min(min_flash, down["flash"])
                    reasons.append(f"{p.champion} sem flash por {duration_pt(down['flash'])}")
                for spell in down:
                    if spell != "flash" and spell in ("heal", "barrier", "ghost", "cleanse", "exhaust"):
                        score += 0.8
                        reasons.append(f"{p.champion} sem {SUMMONER_SPELLS[spell]['pt']}")

            jg_time = self.jungler.time_to_reach(lane, now, jg)
            if jg_time is None:
                pass
            elif jg_time >= 20:
                score += 2.0
            elif jg_time >= 10:
                score += 1.0
            else:
                score -= 3.0
            jg_reason = self._jg_reason(lane, jg_time, now)
            if jg_reason:
                reasons.append(jg_reason)

            if me and me.level < self.profile.get("gank_min_level", 2):
                score -= 2.0
                reasons.append(f"você ainda é nível {me.level}")

            if jg_time is not None and min_flash is not None:
                window = min(jg_time, min_flash)
            else:
                window = jg_time if jg_time is not None else min_flash

            text = f"Gank no {LANE_PT[lane]}"
            if window and window >= 5:
                text += f": você tem cerca de {duration_pt(window)}."
            else:
                text += "."
            if reasons:
                text += " " + cap(", ".join(reasons)) + "."
            tip = tips.get("gank_no_flash") if flash_down else tips.get("gank")
            if tip and score >= 3:
                text += " " + tip
            recs.append(Recommendation("gank", lane, score, window, text, reasons))
        return recs

    def _invade_recs(self, now):
        jg = self.state.enemy_jungler()
        enemy_team = self.state.enemy_team
        recs = []
        for half in ("top", "bot"):
            jg_time = self.jungler.time_to_reach(half, now, jg)
            if jg_time is None or jg_time < 20:
                continue
            up = [cid for cid, t in self.camps.cleared("enemy")
                  if self.camps.half(enemy_team, cid) == half and t.next_spawn <= now]
            if not up:
                continue
            names = ", ".join(CAMPS[c]["enemy"] for c in up)
            score = 2.0 + 0.5 * len(up) + (1.0 if jg_time >= 30 else 0.0)
            text = f"Invasão: {names} vivos. Você tem cerca de {duration_pt(jg_time)} antes do jungler deles chegar."
            tip = self.profile.get("tips", {}).get("invade")
            if tip:
                text += " " + tip
            recs.append(Recommendation("invade", half, score, jg_time, text))
        return recs

    def _danger_rec(self, allies, enemies):
        if allies >= enemies or enemies - allies < 2:
            return None
        respawns = sorted(p.respawn_timer for p in self.state.allies() if p.is_dead)
        window = respawns[enemies - allies - 1] if len(respawns) >= enemies - allies else None
        text = f"Cuidado: {allies} contra {enemies}"
        if window:
            text += f" por {duration_pt(window)}"
        text += ". Não conteste objetivo, farme do lado oposto e proteja seus campos."
        tip = self.profile.get("tips", {}).get("counter_gank")
        if tip:
            text += " " + tip
        return Recommendation("danger", "numbers", 3.0 + (enemies - allies), window, text)

    def _farm_rec(self, now):
        up = [cid for cid in CAMPS if self.camps.is_up("own", cid, now)]
        if up:
            text = "Sem janela clara. Farme: " + ", ".join(CAMPS[c]["own"] for c in up) + " vivos."
        else:
            nxt = min(CAMPS, key=lambda c: self.camps.remaining("own", c, now))
            text = (f"Sem janela clara. {CAMPS[nxt]['own'].capitalize()} "
                    f"nasce{'m' if CAMPS[nxt]['plural'] else ''} em "
                    f"{duration_pt(self.camps.remaining('own', nxt, now))}. Fique de olho nas lanes.")
        return Recommendation("farm", "camps", 1.0, None, text)

    # ------------------------------------------------------------------
    def summary(self, now: float) -> str:
        recs = self.recommendations(now)
        best = recs[0]
        text = best.text
        if len(recs) > 1 and recs[1].kind != "farm" and recs[1].score >= best.score - 1 and recs[1].score >= 3:
            text += " Alternativa: " + recs[1].text.split(".")[0] + "."
        return text

    def spells_summary(self, now: float) -> str:
        parts = []
        for p in self.state.enemies():
            down = self.spells.down_spells(p.name, now)
            for spell, rem in sorted(down.items(), key=lambda x: x[1]):
                parts.append(f"{cap(ROLE_PT.get(p.position, ''))} {p.champion} sem "
                             f"{SUMMONER_SPELLS[spell]['pt']} por {duration_pt(rem)}")
        return ". ".join(parts) + "." if parts else "Nenhum feitiço inimigo marcado."
