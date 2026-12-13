"""Motor de decisão: gank, objetivo, troca de lado, farm ou cuidado.

Cruza tudo o que o jogador tem à disposição: placar (mortos e tempo de
renascimento, níveis, CS), eventos da partida, o que a visão leu do
minimapa e o que você informou por voz.
"""

from dataclasses import dataclass, field

from .data import CAMPS, LANE_PT, LANES, OBJECTIVES, ROLE_PT, SUMMONER_SPELLS, ZONE_SHORT_PT
from .mapdata import CAMP_POS, classify
from .util import cap, duration_pt

OBJECTIVE_VALUE = {"dragon": 3.0, "grubs": 2.5, "herald": 3.0, "baron": 4.0}
INF = float("inf")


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
    def __init__(self, cfg, state, camps, spells, objectives, jungler, profile, presence=None, cs_change=None):
        self.cfg = cfg
        self.state = state
        self.camps = camps
        self.spells = spells
        self.objectives = objectives
        self.jungler = jungler
        self.profile = profile
        self.presence = presence
        self.cs_change = cs_change if cs_change is not None else {}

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

    def _seen_text(self, seen) -> str:
        return seen.label or ("na base" if seen.zone == "base" else f"no {ZONE_SHORT_PT.get(seen.zone, seen.zone)}")

    def jungler_info(self, now: float) -> str:
        jg = self.state.enemy_jungler()
        if jg is None:
            return "Não sei quem é o jungler inimigo."
        if jg.is_dead:
            return f"{jg.champion} está morto, volta em {duration_pt(jg.respawn_timer)}."
        me = self.state.me
        lvl = f" Nível {jg.level}" + (f", você {me.level}." if me else ".")
        seen = self.jungler.last
        farming = self._farming(jg, now)
        if seen is None:
            return f"Sem informação do {jg.champion}.{lvl}" + (" Está farmando." if farming else "")
        ago = now - seen.at
        old = "" if ago <= self.jungler.ttl else " Informação antiga, cuidado."
        when = "agora" if ago < 5 else f"há {duration_pt(ago)}"
        return f"{jg.champion} visto {self._seen_text(seen)} {when}.{lvl}{old}"

    def _farming(self, p, now: float, window: float = 20) -> bool:
        return now - self.cs_change.get(p.name, -INF) <= window

    def _jg_reason(self, dst_zone: str, jg_time: float | None, now: float) -> str | None:
        jg = self.state.enemy_jungler()
        if jg is None:
            return None
        if jg.is_dead:
            return f"jungler deles morto por {duration_pt(jg.respawn_timer)}"
        seen = self.jungler.fresh(now)
        if seen is None:
            return "jungler deles farmando" if self._farming(jg, now) else None
        if seen.zone == dst_zone:
            return f"jungler deles perto, visto {self._seen_text(seen)}"
        if jg_time is not None and jg_time < 10:
            return f"jungler deles pode já estar chegando, visto {self._seen_text(seen)} há {duration_pt(now - seen.at)}"
        return f"jungler deles visto {self._seen_text(seen)}"

    def _enemies_near(self, dst, now, exclude=(), limit=12.0):
        """Inimigos (vistos recentemente) que chegam em `dst` em menos de `limit` s."""
        if self.presence is None:
            return []
        near = []
        for p in self.state.enemies():
            if p.is_dead or p.name in exclude:
                continue
            t = self.presence.time_to_reach(p.name, dst, now, p)
            if t is not None and t < limit:
                near.append(p)
        return near

    def _enemies_far(self, dst, now, need: float):
        if self.presence is None:
            return []
        far = []
        jg = self.state.enemy_jungler()
        for p in self.state.enemies():
            if p is jg:
                continue
            t = self.presence.time_to_reach(p.name, dst, now, p)
            if t is not None and t >= need:
                far.append(p)
        return far

    # ------------------------------------------------------------------
    # Recomendações
    # ------------------------------------------------------------------
    def recommendations(self, now: float) -> list[Recommendation]:
        recs: list[Recommendation] = []
        allies, enemies, num_window = self.numbers()
        recs += self._objective_recs(now, allies, enemies, num_window)
        recs += self._gank_recs(now)
        recs += self._trade_side_recs(now)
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
            jg_time = self.jungler.time_to_reach(obj, now, jg)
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

            far = [p for p in self._enemies_far(obj, now, rem + kill_time) if not p.is_dead]
            if far:
                score += 0.5 * len(far)
                reasons.append(" e ".join(p.champion for p in far) + " longe")
            contest = self._enemies_near(obj, now, exclude={jg.name} if jg else (), limit=rem + kill_time * 0.5)
            if contest:
                score -= 0.8 * len(contest)
                reasons.append(" e ".join(p.champion for p in contest) + " perto do objetivo")

            if obj == "baron" and not (diff >= 1 and (jg_time or 0) >= kill_time):
                score -= 3.0
            if obj == "grubs":
                theirs = self.objectives.grubs_by_team[self.state.enemy_team]
                if theirs:
                    reasons.append(f"eles já têm {theirs} vastilarva{'s' if theirs > 1 else ''}")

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
                if jg is not None and self._farming(jg, now):
                    score += 0.5
            elif jg_time >= 20:
                score += 2.0
            elif jg_time >= 10:
                score += 1.0
            else:
                score -= 3.0
            jg_reason = self._jg_reason(lane, jg_time, now)
            if jg_reason:
                reasons.append(jg_reason)

            helpers = self._enemies_near(lane, now, exclude={p.name for p in laners} | ({jg.name} if jg else set()))
            if helpers:
                score -= 1.0 * len(helpers)
                reasons.append(" e ".join(p.champion for p in helpers) + " por perto")

            if me:
                if me.level < self.profile.get("gank_min_level", 2):
                    score -= 2.0
                    reasons.append(f"você ainda é nível {me.level}")
                top_level = max(p.level for p in laners)
                if top_level >= me.level + 2:
                    score -= 1.0
                    reasons.append(f"eles estão {top_level - me.level} níveis acima")

            if jg_time is not None and min_flash is not None:
                window = min(jg_time, min_flash)
            else:
                window = jg_time if jg_time is not None else min_flash

            text = f"Gank no {LANE_PT[lane]}"
            text += f": você tem cerca de {duration_pt(window)}." if window and window >= 5 else "."
            if reasons:
                text += " " + cap(", ".join(reasons)) + "."
            tip = tips.get("gank_no_flash") if flash_down else tips.get("gank")
            if tip and score >= 3:
                text += " " + tip
            recs.append(Recommendation("gank", lane, score, window, text, reasons))
        return recs

    def _camp_state(self, cid: str, now: float) -> str:
        """Campo do inimigo: 'up' (sei que está vivo), 'down' ou 'unknown'."""
        timer = self.camps.camps[("enemy", cid)]
        if timer.next_spawn > now:
            return "down"
        return "up" if timer.cleared_at is not None else "unknown"

    def _trade_side_recs(self, now):
        """Trocar de lado: ele está num lado do mapa, você pega os campos dele no outro."""
        jg = self.state.enemy_jungler()
        enemy_team, my_team = self.state.enemy_team, self.state.my_team
        seen = self.jungler.fresh(now)
        invading = False
        if seen is not None:
            place = classify(seen.pos, my_team)
            invading = place.owner == my_team and place.is_jungle
        recs = []
        for half in ("top", "bot"):
            camps = [c for c in CAMPS if self.camps.half(enemy_team, c) == half]
            times = [self.jungler.time_to_reach(CAMP_POS[(enemy_team, c)], now, jg) for c in camps]
            known = [t for t in times if t is not None]
            if not known:
                continue
            jg_time = min(known)
            if jg_time < 20:
                continue
            up = [c for c in camps if self._camp_state(c, now) == "up"]
            unknown = [c for c in camps if self._camp_state(c, now) == "unknown"]
            if not up and not unknown:
                continue
            score = 2.0 + 0.7 * len(up) + 0.3 * len(unknown) + (1.0 if jg_time >= 30 else 0.0)
            where = f"está {self._seen_text(seen)}" if seen else "está longe"
            names = [CAMPS[c]["enemy"] for c in up]
            maybe = [CAMPS[c]["enemy"] for c in unknown]
            if invading:
                score += 1.5
                text = f"Troque de lado: {jg.champion if jg else 'o jungler deles'} está invadindo você."
            else:
                text = f"Troque de lado: {jg.champion if jg else 'o jungler deles'} {where}."
            if names:
                text += f" Vivos no lado de {'cima' if half == 'top' else 'baixo'} dele: {', '.join(names)}."
            if maybe:
                text += f" Talvez vivos: {', '.join(maybe)}."
            text += f" Você tem cerca de {duration_pt(jg_time)}."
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
            text = (f"Sem janela clara. {cap(CAMPS[nxt]['own'])} "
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

    # ------------------------------------------------------------------
    # Modo competitivo: só informação, sem dizer o que fazer
    # ------------------------------------------------------------------
    def numbers_text(self) -> str:
        allies, enemies, _ = self.numbers()
        text = f"{allies} contra {enemies}."
        dead = sorted((p for p in self.state.enemies() if p.is_dead), key=lambda p: p.respawn_timer)
        if dead:
            text += " " + ", ".join(f"{p.champion} morto por {duration_pt(p.respawn_timer)}" for p in dead[:3]) + "."
        return text

    def situation(self, now: float) -> str:
        """Resposta do "o que eu faço" no modo competitivo: números, objetivos e jungler."""
        parts = [self.numbers_text()]
        objs = []
        for obj in ("dragon", "grubs", "herald", "baron"):
            rem = self.objectives.remaining(obj, now)
            if rem is None:
                continue
            name = cap(self.objectives.name(obj))
            plural = self.objectives.plural(obj)
            if rem <= 0:
                objs.append((0, f"{name} {'vivas' if plural else 'vivo'}"))
            else:
                objs.append((rem, f"{name} em {duration_pt(rem)}"))
        objs.sort(key=lambda x: x[0])
        if objs:
            parts.append(". ".join(t for _, t in objs[:2]) + ".")
        parts.append(self.jungler_info(now))
        return " ".join(parts)

    def spells_summary(self, now: float) -> str:
        parts = []
        for p in self.state.enemies():
            down = self.spells.down_spells(p.name, now)
            for spell, rem in sorted(down.items(), key=lambda x: x[1]):
                parts.append(f"{cap(ROLE_PT.get(p.position, ''))} {p.champion} sem "
                             f"{SUMMONER_SPELLS[spell]['pt']} por {duration_pt(rem)}")
        return ". ".join(parts) + "." if parts else "Nenhum feitiço inimigo marcado."
