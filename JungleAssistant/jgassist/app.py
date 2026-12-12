"""Laço principal: lê a partida, processa eventos e comandos, e fala os avisos."""

import queue
import time

from .advisor import Advisor
from .commands import parse
from .data import CAMP_HALF, CAMPS, DRAGON_PT, OBJECTIVES, ROLE_PT, ROLE_ZONE, SCUTTLES, SUMMONER_SPELLS, ZONE_SHORT_PT
from .profiles import get_profile
from .state import GameState
from .trackers import CampTracker, JunglerTracker, ObjectiveTracker, SpellTracker
from .util import cap, clock, duration_pt

EVENT_OBJECTIVE = {"DragonKill": "dragon", "HeraldKill": "herald", "BaronKill": "baron", "HordeKill": "grubs"}


class Assistant:
    def __init__(self, cfg: dict, client, speaker):
        self.cfg = cfg
        self.client = client
        self.speaker = speaker
        self.inbox: "queue.Queue[str]" = queue.Queue()
        self.running = True
        self._reset_game()

    # ------------------------------------------------------------------
    # Ciclo de vida da partida
    # ------------------------------------------------------------------
    def _reset_game(self):
        t = self.cfg["timers"]
        self.state = GameState()
        self.camps = CampTracker(t)
        self.spells = SpellTracker(self.cfg.get("spell_cooldowns"))
        self.objectives = ObjectiveTracker(t)
        self.jungler = JunglerTracker(self.cfg["travel"], self.cfg["jungler_info_ttl"])
        self.advisor: Advisor | None = None
        self.in_game = False
        self.alerted: set = set()
        self.prev_dead: dict[str, bool] = {}
        self.last_advice_at = -1e9
        self.last_advice_key = None
        self._poll_mono = time.monotonic()
        self._missing_since = None

    def now(self) -> float:
        """Tempo de jogo atual, interpolado entre as leituras da API."""
        if not self.in_game:
            return 0.0
        elapsed = min(time.monotonic() - self._poll_mono, 2.0)
        return self.state.game_time + elapsed

    def say(self, text, key=None, priority=5, force=False):
        self.speaker.say(text, key=key, priority=priority, game_time=self.now() if self.in_game else None,
                         force=force)

    # ------------------------------------------------------------------
    def poll(self):
        data = self.client.fetch()
        if data is None:
            if self.in_game:
                if self._missing_since is None:
                    self._missing_since = time.monotonic()
                elif time.monotonic() - self._missing_since > 10:
                    print("[jogo] Partida encerrada. Aguardando a próxima...")
                    self._reset_game()
            return
        self._missing_since = None

        game_time = float((data.get("gameData") or {}).get("gameTime", 0.0))
        signature = tuple(sorted((p.get("team"), p.get("championName")) for p in data.get("allPlayers", [])))
        new_game = (not self.in_game or signature != self.state.signature
                    or game_time < self.state.game_time - 5)
        if new_game:
            self._reset_game()

        events = self.state.update(data)
        self._poll_mono = time.monotonic()

        if new_game:
            self.in_game = True
            self._start_game()
            # Eventos antigos (ex.: abriu o programa no meio da partida): só atualiza timers.
            for ev in events:
                self._handle_event(ev, silent=True)
            self.prev_dead = {p.name: p.is_dead for p in self.state.players}
            return

        for ev in events:
            self._handle_event(ev, silent=float(ev.get("EventTime", 0)) < game_time - 60)
        self._check_deaths()

    def _start_game(self):
        me = self.state.me
        profile = get_profile(me.champion if me else None, self.cfg.get("champion_profile", "auto"))
        self.advisor = Advisor(self.cfg, self.state, self.camps, self.spells, self.objectives,
                               self.jungler, profile)
        jg = self.state.enemy_jungler()
        side = "azul" if self.state.my_team == "ORDER" else "vermelho"
        champ = me.champion if me else "?"
        msg = f"Partida detectada. Você é {champ}, lado {side}."
        if jg:
            msg += f" Jungler inimigo: {jg.champion}."
        self.say(msg, priority=1, force=True)

    # ------------------------------------------------------------------
    # Eventos da API
    # ------------------------------------------------------------------
    def _team_of(self, name: str) -> str | None:
        p = self.state.find_player(name)
        return p.team if p else None

    def _jungler_involved(self, ev: dict) -> bool:
        jg = self.state.enemy_jungler()
        if jg is None:
            return False
        names = [ev.get("KillerName", "")] + list(ev.get("Assisters") or [])
        return any(self.state.find_player(n) is jg for n in names)

    def _handle_event(self, ev: dict, silent: bool):
        name = ev.get("EventName")
        at = float(ev.get("EventTime", self.state.game_time))

        if name in EVENT_OBJECTIVE:
            obj = EVENT_OBJECTIVE[name]
            team = self._team_of(ev.get("KillerName", ""))
            self.objectives.on_kill(obj, team, at)
            if self._jungler_involved(ev):
                self.jungler.report(OBJECTIVES[obj]["zone"], at, "objetivo")
            if silent:
                return
            who = "Seu time" if team == self.state.my_team else "O time inimigo" if team else "Alguém"
            stolen = " roubou" if str(ev.get("Stolen", "False")).lower() == "true" else " pegou"
            if obj == "dragon":
                kind = DRAGON_PT.get(ev.get("DragonType", ""), "")
                nxt = self.objectives.remaining("dragon", self.now())
                self.say(f"{who}{stolen} o dragão {kind}. Próximo {self.objectives.name('dragon')} "
                         f"em {duration_pt(nxt or 0)}.", key=f"ev:{ev.get('EventID')}", priority=2)
            elif obj == "baron":
                self.say(f"{who}{stolen} o barão. Próximo em {duration_pt(self.cfg['timers']['baron_respawn'])}.",
                         key=f"ev:{ev.get('EventID')}", priority=2)
            elif obj == "herald":
                self.say(f"{who}{stolen} o arauto.", key=f"ev:{ev.get('EventID')}", priority=3)
            elif obj == "grubs" and self.objectives.gone["grubs"]:
                self.say("Vastilarvas encerradas.", key="grubs_done", priority=4)

        elif name == "ChampionKill":
            victim = self.state.find_player(ev.get("VictimName", ""))
            if self.cfg["features"]["jungler_tracker"] and self._jungler_involved(ev) and victim:
                zone = ROLE_ZONE.get(victim.position)
                if zone:
                    self.jungler.report(zone, at, "abate")
                    if not silent:
                        self._announce_jungler(zone, "participou de um abate")

        elif name == "GameEnd" and not silent:
            self.say("Fim de jogo. Boa partida!", priority=1, force=True)

    def _check_deaths(self):
        now = self.now()
        jg = self.state.enemy_jungler()
        newly_dead_enemies = []
        newly_dead_allies = []
        for p in self.state.players:
            was = self.prev_dead.get(p.name, False)
            if p.is_dead and not was:
                (newly_dead_enemies if p.team == self.state.enemy_team else newly_dead_allies).append(p)
            self.prev_dead[p.name] = p.is_dead

        if jg and jg in newly_dead_enemies:
            self.jungler.report("base", now, "morte")
            self.say(f"Jungler inimigo morreu. {jg.champion} fora por {duration_pt(jg.respawn_timer)}.",
                     key="jg_dead", priority=2)
        if newly_dead_enemies or newly_dead_allies:
            allies, enemies, _ = self.advisor.numbers()
            if (jg and jg in newly_dead_enemies) or allies - enemies >= 2 or enemies - allies >= 2:
                self._advise(force=True)

    # ------------------------------------------------------------------
    # Avisos periódicos
    # ------------------------------------------------------------------
    def tick(self):
        if not self.in_game or self.advisor is None:
            return
        now = self.now()
        a = self.cfg["alerts"]
        f = self.cfg["features"]

        if f["camp_timers"]:
            for cid, t in self.camps.cleared("own"):
                self._camp_alert("own", cid, t.next_spawn, now, a["camp_lead"])
            for sid in SCUTTLES:
                t = self.camps.camps[("neutral", sid)]
                if t.cleared_at is not None:
                    self._camp_alert("neutral", sid, t.next_spawn, now, a["camp_lead"])
        if f["enemy_camp_timers"]:
            for cid, t in self.camps.cleared("enemy"):
                self._camp_alert("enemy", cid, t.next_spawn, now, a["enemy_camp_lead"])

        if f["objective_timers"]:
            for obj in OBJECTIVES:
                rem = self.objectives.remaining(obj, now)
                if rem is None or rem <= 0:
                    continue
                for i, lead in enumerate(sorted(a["objective_leads"], reverse=True)):
                    key = ("obj", obj, self.objectives.next_spawn[obj], lead)
                    if lead - 10 < rem <= lead and key not in self.alerted:
                        self.alerted.add(key)
                        plural = "m" if self.objectives.plural(obj) else ""
                        msg = f"{cap(self.objectives.name(obj))} nasce{plural} em {duration_pt(rem)}."
                        tip = self.advisor.profile.get("tips", {}).get("objective_prep")
                        if i == 0 and tip:
                            msg += " " + tip
                        if i == len(a["objective_leads"]) - 1:
                            rec = next((r for r in self.advisor.recommendations(now)
                                        if r.kind == "objective" and r.target == obj), None)
                            if rec:
                                msg = rec.text
                        self.say(msg, priority=2)

        if f["enemy_spell_timers"]:
            for name, spell in self.spells.pop_returned(now):
                p = self.state.find_player(name)
                who = f"{ROLE_PT.get(p.position, '')} {p.champion}".strip() if p else name
                self.say(f"{SUMMONER_SPELLS[spell]['pt'].capitalize()} do {who} voltou.", priority=4)

        if f["advisor"] and now - self.last_advice_at >= a["advisor_interval"]:
            self._advise(force=False)

    def _camp_alert(self, owner, cid, next_spawn, now, lead):
        rem = next_spawn - now
        key = ("camp", owner, cid, next_spawn)
        if 0 < rem <= lead and key not in self.alerted:
            self.alerted.add(key)
            if owner == "neutral":
                label, plural = SCUTTLES[cid]["label"].capitalize(), False
            else:
                label = CAMPS[cid][owner].capitalize()
                plural = CAMPS[cid]["plural"]
            msg = f"{label} nasce{'m' if plural else ''} em {duration_pt(rem)}."
            if owner == "enemy":
                half = self.camps.half(self.state.enemy_team, cid)
                jg_time = self.jungler.time_to_reach(half, now, self.state.enemy_jungler())
                if jg_time is not None and jg_time > rem + 15:
                    msg += " O jungler deles está longe: dá para roubar."
            self.say(msg, priority=3)

    def _advise(self, force: bool):
        now = self.now()
        recs = self.advisor.recommendations(now)
        best = recs[0]
        self.last_advice_at = now
        if best.kind == "farm":
            return
        min_score = self.cfg["alerts"]["advisor_min_score"]
        if best.score < min_score:
            return
        if not force and best.key == self.last_advice_key:
            return
        self.last_advice_key = best.key
        self.say(best.text, key=f"advice:{best.key}", priority=2)

    def _announce_jungler(self, zone: str, how: str, force: bool = False):
        now = self.now()
        jg = self.state.enemy_jungler()
        name = jg.champion if jg else "Jungler inimigo"
        far = [z for z in ("top", "mid", "bot") if z != zone]
        best_zone = max(far, key=lambda z: self.jungler.time_to_reach(z, now, jg) or 0)
        window = self.jungler.time_to_reach(best_zone, now, jg) or 0
        msg = f"{name} {how} no {ZONE_SHORT_PT[zone]}."
        if window >= 10:
            msg += f" Você tem cerca de {duration_pt(window)} no {ZONE_SHORT_PT[best_zone]}."
        self.say(msg, key=f"jgseen:{zone}", priority=2, force=force)
        # Se isso abriu uma boa oportunidade, já fala.
        recs = self.advisor.recommendations(now)
        if recs and recs[0].kind in ("objective", "gank", "invade") and \
                recs[0].score >= self.cfg["alerts"]["advisor_min_score"]:
            self.last_advice_key = recs[0].key
            self.last_advice_at = now
            self.say(recs[0].text, key=f"advice:{recs[0].key}", priority=2)

    # ------------------------------------------------------------------
    # Comandos de voz / texto
    # ------------------------------------------------------------------
    def submit(self, text: str):
        self.inbox.put(text)

    def process_inbox(self):
        while True:
            try:
                text = self.inbox.get_nowait()
            except queue.Empty:
                return
            self.handle_text(text)

    def handle_text(self, text: str):
        print(f"🎤 \"{text}\"", flush=True)
        champs = [{"name": p.champion, "is_jungler": p.position == "JUNGLE"} for p in self.state.enemies()]
        cmd = parse(text, champs)
        if cmd is None:
            self.say("Não entendi.", priority=1, force=True)
            return
        if cmd.kind in ("mute", "unmute"):
            self.speaker.muted = cmd.kind == "mute"
            print("[voz] mudo" if self.speaker.muted else "[voz] falando")
            if not self.speaker.muted:
                self.say("Voltei.", force=True)
            return
        if cmd.kind == "repeat":
            self.say(self.speaker.last_text or "Nada para repetir.", force=True)
            return
        if cmd.kind == "unknown":
            self.say(cmd.args.get("hint", "Não entendi."), force=True)
            return
        if not self.in_game or self.advisor is None:
            self.say("Nenhuma partida em andamento.", force=True)
            return

        now = self.now()
        handler = getattr(self, f"_cmd_{cmd.kind}", None)
        if handler:
            handler(now, **cmd.args)

    def _cmd_camp_cleared(self, now, owner, camp, by_me=False):
        timer = self.camps.mark_cleared(owner, camp, now)
        if camp in SCUTTLES:
            label = SCUTTLES[camp]["label"]
        else:
            label = CAMPS[camp][owner]
        self.say(f"Anotado: {label}, volta às {clock(timer.next_spawn)}.", priority=1, force=True)
        # Campo inimigo limpo por ELE (não roubado por você) mostra onde o jungler esteve.
        if owner == "enemy" and not by_me and self.cfg["features"]["jungler_tracker"]:
            zone = self.camps.half(self.state.enemy_team, camp)
            self.jungler.report(zone, now, "campo")

    def _resolve_enemy(self, role, champion):
        if champion:
            return self.state.enemy_by_champion(champion["name"])
        if role:
            return self.state.enemy_by_role(role)
        return None

    def _cmd_spell_used(self, now, spell, role, champion):
        if not self.cfg["features"]["enemy_spell_timers"]:
            self.say("Timers de feitiço inimigo estão desligados no config.", force=True)
            return
        p = self._resolve_enemy(role, champion)
        if p is None:
            self.say("Não achei esse inimigo.", force=True)
            return
        ready = self.spells.mark_used(p.name, spell, now, p.summoner_haste)
        self.say(f"{SUMMONER_SPELLS[spell]['pt'].capitalize()} do {p.champion}: volta às {clock(ready)}.",
                 priority=1, force=True)
        # Feitiço importante gasto numa lane? Avalia gank nela.
        lane = ROLE_ZONE.get(p.position)
        if lane:
            rec = next((r for r in self.advisor.recommendations(now)
                        if r.kind == "gank" and r.target == lane), None)
            if rec and rec.score >= self.cfg["alerts"]["advisor_min_score"]:
                self.say(rec.text, key=f"advice:{rec.key}", priority=2)

    def _cmd_spell_reset(self, now, spell, role, champion):
        p = self._resolve_enemy(role, champion)
        if p:
            self.spells.reset(p.name, spell)
            self.say(f"Ok, {SUMMONER_SPELLS[spell]['pt']} do {p.champion} disponível.", force=True)

    def _cmd_jungler_seen(self, now, zone):
        if isinstance(zone, tuple):
            _, owner, camp = zone
            team = self.state.my_team if owner == "own" else self.state.enemy_team
            zone = CAMP_HALF[team][camp]
        self.jungler.report(zone, now, "voz")
        self._announce_jungler(zone, "visto", force=True)

    def _cmd_query(self, now, topic, objective=None):
        if topic == "advice":
            self.say(self.advisor.summary(now), force=True, priority=1)
        elif topic == "jungler":
            self.say(self.advisor.jungler_info(now), force=True, priority=1)
        elif topic == "spells":
            self.say(self.advisor.spells_summary(now), force=True, priority=1)
        elif topic == "timers":
            self.say(self._timers_text(now), force=True, priority=1)
        elif topic == "objective":
            self.say(self._objective_text(objective, now), force=True, priority=1)

    def _timers_text(self, now):
        up, down = [], []
        for cid in CAMPS:
            rem = self.camps.remaining("own", cid, now)
            (up if rem <= 0 else down).append((cid, rem))
        parts = []
        if up:
            parts.append("Vivos: " + ", ".join(CAMPS[c]["own"].split(" ", 1)[1] for c, _ in up))
        for cid, rem in sorted(down, key=lambda x: x[1]):
            parts.append(f"{CAMPS[cid]['own'].split(' ', 1)[1]} em {duration_pt(rem)}")
        for cid, t in self.camps.cleared("enemy"):
            rem = t.next_spawn - now
            parts.append(f"{CAMPS[cid]['enemy']} " + ("vivo" if rem <= 0 else f"em {duration_pt(rem)}"))
        return ". ".join(parts) + "."

    def _objective_text(self, obj, now):
        rem = self.objectives.remaining(obj, now)
        name = cap(self.objectives.name(obj))
        plural = self.objectives.plural(obj)
        if rem is None:
            return f"{name} não nasce{'m' if plural else ''} mais."
        if rem <= 0:
            text = f"{name} {'vivas' if plural else 'vivo'}."
        else:
            text = f"{name} nasce{'m' if plural else ''} em {duration_pt(rem)}, às {clock(now + rem)}."
        if obj == "dragon":
            mine = self.objectives.dragons[self.state.my_team]
            theirs = self.objectives.dragons[self.state.enemy_team]
            text += f" Dragões: {mine} a {theirs}."
        rec = next((r for r in self.advisor.recommendations(now)
                    if r.kind == "objective" and r.target == obj), None)
        if rec and rem <= 45:
            text = rec.text
        return text

    # ------------------------------------------------------------------
    def run(self):
        interval = self.cfg["poll_interval"]
        waiting_printed = False
        while self.running:
            started = time.monotonic()
            self.poll()
            if not self.in_game and not waiting_printed:
                print("[jogo] Aguardando partida (a API só responde com o jogo aberto)...")
                waiting_printed = True
            elif self.in_game:
                waiting_printed = False
            self.process_inbox()
            self.tick()
            # Espera o resto do intervalo, mas reage logo a comandos.
            while self.running and time.monotonic() - started < interval:
                try:
                    text = self.inbox.get(timeout=max(0.05, interval - (time.monotonic() - started)))
                except queue.Empty:
                    break
                self.handle_text(text)
