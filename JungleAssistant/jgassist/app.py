"""Laço principal: lê a partida, cruza as informações e fala os avisos.

Fontes, todas disponíveis ao jogador:
  1. Live Client Data API (placar, eventos, seus status);
  2. visão opcional do minimapa e das barras de vida na tela;
  3. o que você fala.
"""

import queue
import time

from .advisor import Advisor
from .awareness import Awareness
from .builds import analyze as analyze_builds
from .commands import parse
from .data import CAMP_HALF, CAMPS, DRAGON_PT, ROLE_PT, ROLE_ZONE, SCUTTLES, SUMMONER_SPELLS, ZONE_SHORT_PT
from .economy import Economy
from .mapcheck import MapReminder
from .mapdata import CAMP_POS, DEST_POS, PIT_POS
from .profiles import get_profile
from .rank import RankService
from .state import GameState
from .trackers import CampTracker, JunglerTracker, ObjectiveTracker, PresenceTracker, SpellTracker, zone_pos
from .util import cap, clock, duration_pt

SETTING_KINDS = {"setting", "adjust", "calibrate", "voice_mode", "settings_status"}
EVENT_OBJECTIVE = {"DragonKill": "dragon", "HeraldKill": "herald", "BaronKill": "baron", "HordeKill": "grubs"}
OBJECTIVE_PIT = {"dragon": "dragon", "herald": "baron", "baron": "baron", "grubs": "baron"}
ORACLE_LENS = 3364
TURRET_LANE = {"L": "top", "C": "mid", "R": "bot"}
TURRET_TIER = {
    "L": {"03": "externa", "02": "interna", "01": "do inibidor"},
    "R": {"03": "externa", "02": "interna", "01": "do inibidor"},
    "C": {"05": "externa", "04": "interna", "03": "do inibidor", "02": "do nexus", "01": "do nexus"},
}


def parse_turret(name: str):
    """'Turret_T2_R_03_A' -> ("CHAOS", "bot", "externa"). None se não for torre."""
    parts = (name or "").split("_")
    if len(parts) < 4 or parts[0] != "Turret":
        return None
    team = {"T1": "ORDER", "T2": "CHAOS"}.get(parts[1])
    lane = TURRET_LANE.get(parts[2])
    tier = TURRET_TIER.get(parts[2], {}).get(parts[3], "")
    if not team or not lane:
        return None
    return team, lane, tier


class Assistant:
    def __init__(self, cfg: dict, client, speaker):
        self.cfg = cfg
        self.client = client
        self.speaker = speaker
        self.inbox: "queue.Queue[str]" = queue.Queue()
        self.vision_frames: "queue.Queue" = queue.Queue()
        self.vision = None
        self.running = True
        self.enabled = cfg.get("ui", {}).get("start_enabled", True)
        self.on_setting = None      # função do Controller para comandos de configuração
        self.on_vision_problem = None  # função do Controller: f("nao_calibrado" | "sem_voce")
        self.gamedata = None           # ddragon.StaticData (campeões e itens), posto pelo Controller
        self.ranks = RankService(cfg)
        self.map_reminder = MapReminder(cfg, say=lambda t: self.say(t, priority=6, group="map"))
        self._reset_game()

    @property
    def competitive(self) -> bool:
        """Modo competitivo: só informação, sem ordens nem previsões (regras da Riot)."""
        return bool(self.cfg.get("competitive_mode", True))

    def attach_vision(self, service):
        self.vision = service

    # ------------------------------------------------------------------
    # Ciclo de vida da partida
    # ------------------------------------------------------------------
    def _reset_game(self):
        t = self.cfg["timers"]
        self.state = GameState()
        self.camps = CampTracker(t)
        self.spells = SpellTracker(self.cfg.get("spell_cooldowns"))
        self.objectives = ObjectiveTracker(t)
        self.presence = PresenceTracker(self.cfg["move_speed"], self.cfg["path_factor"],
                                        self.cfg["jungler_info_ttl"])
        self.jungler = JunglerTracker(self.presence, self.state)
        self.awareness = Awareness(self.cfg, self.state, self.presence, self.camps,
                                   self._say_from_awareness, self._after_jungler_info)
        self.advisor: Advisor | None = None
        self.in_game = False
        self.alerted: set = set()
        self.prev_dead: dict[str, bool] = {}
        self.prev_cs: dict[str, int] = {}
        self.prev_level: dict[str, int] = {}
        self.prev_items: dict[str, set] = {}
        self.jg_start_half = None
        self._me_seen_at = None
        self._vision_frames_at = None
        self._vision_warned_at = -1e9
        self._vision_recalibrated = False
        self._last_grub_at = -1e9
        self.last_advice_at = -1e9
        self.last_advice_key = None
        self._poll_mono = time.monotonic()
        self._missing_since = None
        self.economy = None
        self.build_tips = []
        self._builds_said = False
        self._builds_at = -1e9
        self._rank_pending = False
        self._rank_said = False
        self.map_reminder.last = None
        self.ranks.players = []
        self.ranks.status = "aguardando partida"
        if self.vision is not None:
            self.vision.reset()
        while not self.vision_frames.empty():
            self.vision_frames.get_nowait()

    def now(self) -> float:
        """Tempo de jogo atual, interpolado entre as leituras da API."""
        if not self.in_game:
            return 0.0
        return self.game_time_at(time.monotonic())

    def game_time_at(self, mono: float) -> float:
        return self.state.game_time + max(-2.0, min(mono - self._poll_mono, 2.0))

    def say(self, text, key=None, priority=5, force=False, group=None):
        if not self.enabled and not force:
            return
        self.speaker.say(text, key=key, priority=priority, game_time=self.now() if self.in_game else None,
                         force=force, group=group)

    def _say_from_awareness(self, text, key=None, priority=3, group=None):
        self.say(text, key=key, priority=priority, group=group)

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
            # Eventos antigos (abriu o programa no meio da partida): só atualiza timers.
            for ev in events:
                self._handle_event(ev, silent=True)
            self._snapshot_scoreboard()
            return

        for ev in events:
            self._handle_event(ev, silent=float(ev.get("EventTime", 0)) < game_time - 60)
        self._check_deaths()
        self._watch_scoreboard()

    def _start_game(self):
        me = self.state.me
        profile = get_profile(me.champion if me else None, self.cfg.get("champion_profile", "auto"))
        self.advisor = Advisor(self.cfg, self.state, self.camps, self.spells, self.objectives,
                               self.jungler, profile, self.presence, self.awareness.cs_change)
        jg = self.state.enemy_jungler()
        side = "azul" if self.state.my_team == "ORDER" else "vermelho"
        champ = me.champion if me else "?"
        msg = f"Partida detectada. Você é {champ}, lado {side}."
        if jg:
            msg += f" Jungler inimigo: {jg.champion}."
        self.say(msg, priority=1, force=True)
        if self.vision is not None:
            self.vision.configure(self.state.enemies(), me)
        self._check_vision_at_start()
        self.economy = Economy(self.cfg, self.gamedata)
        self.ranks.data = self.gamedata
        if self.cfg.get("rank", {}).get("enabled", True):
            self._rank_pending = True
            self.ranks.lookup_async(self.state)

    # ------------------------------------------------------------------
    # Extras: elo, builds, economia e lembrete de mapa (permitidos no modo competitivo)
    # ------------------------------------------------------------------
    def _extras(self, now):
        me = self.state.me
        if self.enabled:
            soon = any(0 < (self.objectives.remaining(o, now) or -1) <= 60
                       for o in ("dragon", "grubs", "herald", "baron"))
            self.map_reminder.tick(now, dead=bool(me and me.is_dead), objective_soon=soon)

        data = self.gamedata
        if self.cfg.get("builds", {}).get("enabled", True) and data is not None and data.ready:
            if now - self._builds_at >= 60:
                self._builds_at = now
                self.build_tips = analyze_builds(self.state.enemies(), me, data,
                                                 self.cfg["builds"].get("style", "auto"))
            if self.build_tips and not self._builds_said and self.cfg["builds"].get("announce", True):
                self._builds_said = True
                self.say("Dica de build: " + self.build_tips[0].spoken() + ". Veja o painel no jogo.",
                         priority=4)

        if self.economy is not None and self.cfg.get("economy", {}).get("enabled", True):
            if self.economy.data is None and data is not None:
                self.economy.data = data
            for msg in self.economy.update(self.state, now):
                self.say(msg, priority=4)

        if self._rank_pending and not self.ranks.busy:
            self._rank_pending = False
            if self.ranks.players and self.cfg.get("rank", {}).get("announce", True) and not self._rank_said:
                self._rank_said = True
                self.say(self.ranks.summary(self.state.my_team, self.state.enemy_team), priority=3)
            elif not self.ranks.players:
                print(f"[elo] {self.ranks.status}")

    def refresh_rank(self):
        """Busca o elo de novo (botão "Buscar agora" ou depois de pôr a chave da API)."""
        if not self.in_game or self.ranks.busy:
            return
        self.ranks.data = self.gamedata
        self._rank_pending = True
        self._rank_said = False
        self.ranks.lookup_async(self.state)

    def overlay_data(self) -> dict:
        """O que o painel por cima do jogo mostra (com ids para os ícones)."""
        if not self.in_game:
            return {}
        now = self.now()
        rows, avg = self.ranks.overlay_rows(self.state.enemy_team, self.state.my_team)
        out = {"clock": clock(now),
               "builds": [t.as_dict() for t in self.build_tips],
               "rank": rows, "rank_avg": avg,
               "economy": self.economy.overlay_info(self.state, now) if self.economy else {},
               "jungler": {}}
        jg = self.state.enemy_jungler()
        if self.advisor is not None and jg is not None:
            text = self.advisor.jungler_info(now).replace(" Informação antiga, cuidado.", " (informação antiga)")
            if text.startswith(jg.champion + " "):
                text = text[len(jg.champion) + 1:]
            out["jungler"] = {"champion": jg.champion, "champion_id": jg.champion_id, "text": cap(text)}
        return out

    def _check_vision_at_start(self):
        """Sem visão o sistema não sabe onde o jungler aparece: avisa em voz e tenta resolver."""
        if not self.cfg["vision"].get("enabled", True):
            return
        if self.vision is None:
            self.say("Atenção: a visão do minimapa não está disponível neste computador. "
                     "Não vou conseguir dizer onde o jungler inimigo aparece.", priority=1, force=True)
            return
        if not self.cfg["vision"].get("minimap_rect"):
            self.say("O minimapa ainda não foi calibrado.", priority=1, force=True)
            if self.on_vision_problem:
                self.on_vision_problem("nao_calibrado")
        elif not self.vision.running:
            self.vision.start()

    # ------------------------------------------------------------------
    # Placar: mortes, CS, nível e itens
    # ------------------------------------------------------------------
    def _snapshot_scoreboard(self):
        for p in self.state.players:
            self.prev_dead[p.name] = p.is_dead
            self.prev_cs[p.name] = p.creep_score
            self.prev_level[p.name] = p.level
            self.prev_items[p.name] = set(p.items)

    def _watch_scoreboard(self):
        now = self.now()
        jg = self.state.enemy_jungler()
        for p in self.state.enemies():
            if p.creep_score > self.prev_cs.get(p.name, p.creep_score):
                self.awareness.on_cs(p.name, now)
            old_level = self.prev_level.get(p.name, p.level)
            if jg is not None and p is jg and p.level > old_level:
                self._jungler_level_up(p, now)
            new_items = set(p.items) - self.prev_items.get(p.name, set())
            if ORACLE_LENS in new_items:
                tip = " Suas caixas e sentinelas podem ser vistas." if self._is_shaco() else ""
                self.say(f"{p.champion} trocou para a lente do oráculo.{tip}", key=f"oracle:{p.name}", priority=3)
        self._snapshot_scoreboard()

    def _is_shaco(self) -> bool:
        return bool(self.state.me and self.state.me.champion_id == "Shaco")

    def _jungler_level_up(self, jg, now):
        """Nível do jungler no começo do jogo indica o progresso da rota."""
        if now > 300:
            return
        if jg.level == 3 and now < 200:
            msg = f"{jg.champion} nível 3 aos {clock(now)}: fez uns três campos."
            if self.jg_start_half:
                lane = "top" if self.jg_start_half == "top" else "bot"
                msg += f" Cuidado com gank no {lane} ou no mid."
            self.say(msg, key="jg_lvl3", priority=2)
        elif jg.level == 4 and now < 260:
            msg = f"{jg.champion} nível 4 aos {clock(now)}: provavelmente terminou o full clear."
            recent = self.jungler.fresh(now)
            if self.jg_start_half and not self.competitive and (recent is None or now - recent.at > 40):
                end = "bot" if self.jg_start_half == "top" else "top"
                msg += f" Deve estar no lado de {'baixo' if end == 'bot' else 'cima'}, perto do caranguejo ou gankando o {end}."
                self.jungler.report(end, now - 10, "rota")
            self.say(msg, key="jg_lvl4", priority=2)

    def _note_start_side(self, half: str, now: float):
        """Primeira informação do jungler antes de 2:00 revela o lado em que ele começou."""
        if self.jg_start_half is not None or now > 120:
            return
        self.jg_start_half = half
        jg = self.state.enemy_jungler()
        name = jg.champion if jg else "O jungler inimigo"
        other = "baixo" if half == "top" else "cima"
        lane = "top" if half == "top" else "bot"
        if self.competitive:
            self.say(f"{name} começou no lado de {'cima' if half == 'top' else 'baixo'}.", key="jg_start", priority=2)
            return
        self.say(f"{name} começou no lado de {'cima' if half == 'top' else 'baixo'}. Se fizer três campos, "
                 f"risco de gank no {lane} perto de 2:45. Se fizer full clear, termina no lado de {other} "
                 f"perto de 3:30.", key="jg_start", priority=2)

    def _check_deaths(self):
        now = self.now()
        jg = self.state.enemy_jungler()
        newly_dead_enemies, newly_dead_allies = [], []
        for p in self.state.players:
            was = self.prev_dead.get(p.name, False)
            if p.is_dead and not was:
                (newly_dead_enemies if p.team == self.state.enemy_team else newly_dead_allies).append(p)
            self.prev_dead[p.name] = p.is_dead
        for p in newly_dead_enemies:
            self.presence.report(p.name, zone_pos("base", p), now, "morte", "na base")

        if jg and jg in newly_dead_enemies:
            self.say(f"Jungler inimigo morreu. {jg.champion} fora por {duration_pt(jg.respawn_timer)}.",
                     key="jg_dead", priority=2)
        if newly_dead_enemies or newly_dead_allies:
            allies, enemies, _ = self.advisor.numbers()
            if (jg and jg in newly_dead_enemies) or allies - enemies >= 2 or enemies - allies >= 2:
                self._advise(force=True)

    # ------------------------------------------------------------------
    # Eventos da API
    # ------------------------------------------------------------------
    def _team_of(self, name: str) -> str | None:
        p = self.state.find_player(name)
        return p.team if p else None

    def _participants(self, ev: dict):
        names = [ev.get("KillerName", "")] + list(ev.get("Assisters") or [])
        found = [self.state.find_player(n) for n in names]
        return [p for p in found if p is not None]

    def _report_enemies(self, players, pos, at, source, label=""):
        jg = self.state.enemy_jungler()
        jungler_there = False
        for p in players:
            if p.team == self.state.enemy_team:
                self.presence.report(p.name, pos, at, source, label)
                jungler_there = jungler_there or p is jg
        return jungler_there

    def _handle_event(self, ev: dict, silent: bool):
        name = ev.get("EventName")
        at = float(ev.get("EventTime", self.state.game_time))
        key = f"ev:{ev.get('EventID')}"

        if name in EVENT_OBJECTIVE:
            obj = EVENT_OBJECTIVE[name]
            team = self._team_of(ev.get("KillerName", ""))
            self.objectives.on_kill(obj, team, at)
            pit = PIT_POS[OBJECTIVE_PIT[obj]]
            pit_label = "no pit do dragão" if obj == "dragon" else "no pit do barão"
            jg_there = self._report_enemies(self._participants(ev), pit, at, "objetivo", pit_label)
            if silent:
                return
            mine = team == self.state.my_team
            who = "Seu time" if mine else "O time inimigo" if team else "Alguém"
            verb = " roubou" if str(ev.get("Stolen", "False")).lower() == "true" else " pegou"
            if obj == "dragon":
                kind = DRAGON_PT.get(ev.get("DragonType", ""), "")
                nxt = self.objectives.remaining("dragon", self.now())
                ours, theirs = self.objectives.dragons[self.state.my_team], self.objectives.dragons[self.state.enemy_team]
                self.say(f"{who}{verb} o dragão {kind}. {ours} a {theirs} em dragões. Próximo "
                         f"{self.objectives.name('dragon')} em {duration_pt(nxt or 0)}.", key=key, priority=2)
            elif obj == "baron":
                self.say(f"{who}{verb} o barão. Próximo em {duration_pt(self.cfg['timers']['baron_respawn'])}.",
                         key=key, priority=2)
            elif obj == "herald":
                self.say(f"{who}{verb} o arauto.", key=key, priority=3)
            elif obj == "grubs":
                ours = self.objectives.grubs_by_team[self.state.my_team]
                theirs = self.objectives.grubs_by_team[self.state.enemy_team]
                recent = at - self._last_grub_at < 20
                self._last_grub_at = at
                if mine:
                    text = f"Vastilarva para o seu time. {ours} a {theirs}."
                elif recent:
                    text = f"Mais uma vastilarva para eles: {theirs} a {ours}."
                else:
                    text = f"O inimigo pegou uma vastilarva, mesmo sem visão: {theirs} para eles, {ours} para vocês."
                    if jg_there:
                        text += (" O jungler deles está no topo." if self.competitive
                                 else " O jungler deles está no topo: o lado de baixo está livre.")
                self.say(text, key=key, priority=2)
                if jg_there:
                    self._after_jungler_info(None)

        elif name == "ChampionKill":
            victim = self.state.find_player(ev.get("VictimName", ""))
            zone = ROLE_ZONE.get(victim.position) if victim else None
            pos = DEST_POS[zone] if zone else None
            if pos is None:
                return
            jg_there = self._report_enemies(self._participants(ev), pos, at, "abate", f"no {zone}")
            if jg_there and self.cfg["features"]["jungler_tracker"] and not silent:
                self._announce_jungler(zone, "participou de um abate")

        elif name == "TurretKilled":
            info = parse_turret(ev.get("TurretKilled", ""))
            if not info:
                return
            owner, lane, tier = info
            self._report_enemies(self._participants(ev), DEST_POS[lane], at, "torre", f"no {lane}")
            if silent:
                return
            if owner == self.state.my_team:
                text = f"Caiu sua torre {tier} do {lane}."
                if lane in ("top", "bot") and not self.competitive:
                    text += f" Sua selva do lado de {'cima' if lane == 'top' else 'baixo'} fica mais exposta."
            else:
                text = f"Seu time derrubou a torre {tier} do {lane} deles."
                if lane in ("top", "bot") and not self.competitive:
                    text += " Fica mais fácil invadir aquele lado."
            self.say(text, key=key, priority=3)

        elif name == "InhibKilled" and not silent:
            self.say("Um inibidor caiu.", key=key, priority=3)

        elif name == "Ace" and not silent:
            team = {"T100": "ORDER", "T200": "CHAOS"}.get(ev.get("AcingTeam"), ev.get("AcingTeam"))
            if team == self.state.my_team:
                self.say("Ace! Time inimigo todo morto: pegue um objetivo grande agora.", key=key, priority=1)

        elif name == "GameEnd" and not silent:
            self.say("Fim de jogo. Boa partida!", priority=1, force=True)

    # ------------------------------------------------------------------
    # Avisos periódicos
    # ------------------------------------------------------------------
    def tick(self):
        if not self.in_game or self.advisor is None:
            return
        self._process_vision()
        now = self.now()
        self._extras(now)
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
            self._objective_alerts(now, a)
            if not self.competitive:
                self._recall_alert(now)

        if f["enemy_spell_timers"]:
            for name, spell in self.spells.pop_returned(now):
                p = self.state.find_player(name)
                who = f"{ROLE_PT.get(p.position, '')} {p.champion}".strip() if p else name
                self.say(f"{cap(SUMMONER_SPELLS[spell]['pt'])} do {who} voltou.", priority=4)

        if f["advisor"] and now - self.last_advice_at >= a["advisor_interval"]:
            self._advise(force=False)

    def _process_vision(self):
        while True:
            try:
                frame = self.vision_frames.get_nowait()
            except queue.Empty:
                return
            if isinstance(frame, str):          # recado da thread da visão
                self.say(frame, key=f"vision:{frame}", priority=1)
                continue
            now = self.game_time_at(frame.mono)
            self._vision_health(frame, now)
            self.awareness.on_frame(frame, now)
            jg = self.state.enemy_jungler()
            if jg is not None and jg.name in frame.enemies:
                seen = self.presence.get(jg.name)
                if seen and seen.zone in ("top", "bot"):
                    self._note_start_side(seen.zone, seen.at)

    def _vision_health(self, frame, now):
        """O seu ícone sempre aparece no minimapa. Se a visão não acha você, a calibração
        provavelmente está errada (resolução mudou, minimapa mudou de tamanho ou de lado)."""
        if self._vision_frames_at is None:
            self._vision_frames_at = now
        me = self.state.me
        if frame.me is not None or (me is not None and me.is_dead) or now < 20:
            self._me_seen_at = now
            return
        if self.vision is None or not getattr(self.vision, "me_name", None):
            return  # sem o ícone do seu campeão não dá para conferir
        since = self._me_seen_at if self._me_seen_at is not None else self._vision_frames_at
        if now - since < 25 or now - self._vision_warned_at < 300:
            return
        self._vision_warned_at = now
        if not self._vision_recalibrated and self.on_vision_problem:
            self._vision_recalibrated = True
            self.say("Não estou achando você no minimapa. Vou recalibrar o minimapa sozinho.", priority=1)
            self.on_vision_problem("sem_voce")
        else:
            self.say("Não estou achando você no minimapa: os avisos de posição podem falhar. "
                     "Use a calibração por clique na janela do assistente.", priority=1)

    def _objective_alerts(self, now, a):
        leads = sorted(a["objective_leads"], reverse=True)
        for obj in ("dragon", "grubs", "herald", "baron"):
            rem = self.objectives.remaining(obj, now)
            if rem is None or rem <= 0:
                continue
            for i, lead in enumerate(leads):
                key = ("obj", obj, self.objectives.next_spawn[obj], lead)
                if not (lead - 10 < rem <= lead) or key in self.alerted:
                    continue
                self.alerted.add(key)
                plural = "m" if self.objectives.plural(obj) else ""
                msg = f"{cap(self.objectives.name(obj))} nasce{plural} em {duration_pt(rem)}."
                tip = self.advisor.profile.get("tips", {}).get("objective_prep")
                if i == 0 and tip and not self.competitive:
                    msg += " " + tip
                if i == len(leads) - 1 and self.competitive:
                    msg += " " + self.advisor.numbers_text()
                elif i == len(leads) - 1:
                    rec = next((r for r in self.advisor.recommendations(now)
                                if r.kind == "objective" and r.target == obj), None)
                    if rec:
                        msg = rec.text
                self.say(msg, priority=2)

    def _recall_alert(self, now):
        """Voltar para a base antes do objetivo, com ouro sobrando ou vida baixa."""
        rc = self.cfg.get("recall", {})
        lo, hi = rc.get("window", [70, 130])
        me = self.state.me
        if me is None or me.is_dead:
            return
        for obj in ("dragon", "grubs", "herald", "baron"):
            rem = self.objectives.remaining(obj, now)
            if rem is None or not (lo <= rem <= hi):
                continue
            key = ("recall", obj, self.objectives.next_spawn[obj])
            if key in self.alerted:
                continue
            gold, hp = self.state.my_gold, self.state.my_hp_ratio
            reasons = []
            if gold >= rc.get("gold", 1100):
                reasons.append(f"você tem {int(gold)} de ouro")
            if hp <= rc.get("hp_ratio", 0.4):
                reasons.append(f"está com {int(hp * 100)} por cento de vida")
            if reasons:
                self.alerted.add(key)
                plural = "m" if self.objectives.plural(obj) else ""
                self.say(f"{cap(self.objectives.name(obj))} nasce{plural} em {duration_pt(rem)} e "
                         f"{' e '.join(reasons)}: bom momento para voltar à base.", priority=3)
            break

    def _camp_alert(self, owner, cid, next_spawn, now, lead):
        rem = next_spawn - now
        key = ("camp", owner, cid, next_spawn)
        if 0 < rem <= lead and key not in self.alerted:
            self.alerted.add(key)
            if owner == "neutral":
                label, plural = cap(SCUTTLES[cid]["label"]), False
            else:
                label, plural = cap(CAMPS[cid][owner]), CAMPS[cid]["plural"]
            msg = f"{label} nasce{'m' if plural else ''} em {duration_pt(rem)}."
            if owner == "enemy":
                cpos = CAMP_POS[(self.state.enemy_team, cid)]
                jg_time = self.jungler.time_to_reach(cpos, now)
                if jg_time is not None and jg_time > rem + 15:
                    msg += " O jungler deles está longe: dá para roubar."
            self.say(msg, priority=3)

    def _advise(self, force: bool):
        if self.competitive:
            # Sem conselhos de jogada: depois de uma luta, só a informação dos números.
            if force:
                text = self.advisor.numbers_text()
                self.say(text, key=f"numbers:{text}", priority=2)
            return
        now = self.now()
        recs = self.advisor.recommendations(now)
        best = recs[0]
        self.last_advice_at = now
        if best.kind == "farm" or best.score < self.cfg["alerts"]["advisor_min_score"]:
            return
        if not force and best.key == self.last_advice_key:
            return
        self.last_advice_key = best.key
        self.say(best.text, key=f"advice:{best.key}", priority=2)

    def _after_jungler_info(self, _place):
        """Nova informação do jungler: se abriu uma boa jogada, fala na hora."""
        if self.advisor is None or not self.cfg["features"]["advisor"]:
            return
        now = self.now()
        recs = self.advisor.recommendations(now)
        if recs and recs[0].kind in ("objective", "gank", "invade") and \
                recs[0].score >= self.cfg["alerts"]["advisor_min_score"]:
            self.last_advice_key = recs[0].key
            self.last_advice_at = now
            self.say(recs[0].text, key=f"advice:{recs[0].key}", priority=2)

    def _announce_jungler(self, zone: str, how: str, force: bool = False):
        now = self.now()
        jg = self.state.enemy_jungler()
        name = jg.champion if jg else "Jungler inimigo"
        far = [z for z in ("top", "mid", "bot") if z != zone]
        best_zone = max(far, key=lambda z: self.jungler.time_to_reach(z, now) or 0)
        window = self.jungler.time_to_reach(best_zone, now) or 0
        msg = f"{name} {how} no {ZONE_SHORT_PT.get(zone, zone)}."
        if window >= 10 and not self.competitive:
            msg += f" Você tem cerca de {duration_pt(window)} no {ZONE_SHORT_PT[best_zone]}."
        self.say(msg, key=f"jgseen:{zone}", priority=2, force=force)
        self._after_jungler_info(None)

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
        if cmd.kind in SETTING_KINDS:
            if self.on_setting is not None:
                self.on_setting(cmd)
            else:
                self.say("Configuração por voz indisponível neste modo.", force=True)
            return
        if not self.enabled:
            self.say("Assistente pausado. Diga continuar para ligar.", force=True)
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
        handler = getattr(self, f"_cmd_{cmd.kind}", None)
        if handler:
            handler(self.now(), **cmd.args)

    def _cmd_camp_cleared(self, now, owner, camp, by_me=False):
        timer = self.camps.mark_cleared(owner, camp, now)
        label = SCUTTLES[camp]["label"] if camp in SCUTTLES else CAMPS[camp][owner]
        if owner == "enemy" and not self.cfg["features"]["enemy_camp_timers"]:
            self.say(f"Anotado: jungler deles visto no {label}." if not by_me else f"Anotado: {label}.",
                     priority=1, force=True)
        else:
            self.say(f"Anotado: {label}, volta às {clock(timer.next_spawn)}.", priority=1, force=True)
        # Campo inimigo limpo por ELE (não roubado por você) mostra onde o jungler esteve.
        if owner == "enemy" and not by_me and self.cfg["features"]["jungler_tracker"]:
            self.jungler.report(CAMP_POS[(self.state.enemy_team, camp)], now, "campo")
            self._note_start_side(self.camps.half(self.state.enemy_team, camp), now)

    def _resolve_enemy(self, role, champion):
        if champion:
            return self.state.enemy_by_champion(champion["name"])
        if role:
            return self.state.enemy_by_role(role)
        return None

    def _cmd_spell_used(self, now, spell, role, champion):
        if not self.cfg["features"]["enemy_spell_timers"]:
            if self.competitive:
                self.say("No modo competitivo não marco feitiços inimigos: isso vai contra as regras da Riot.",
                         force=True)
            else:
                self.say("Timers de feitiço inimigo estão desligados.", force=True)
            return
        p = self._resolve_enemy(role, champion)
        if p is None:
            self.say("Não achei esse inimigo.", force=True)
            return
        ready = self.spells.mark_used(p.name, spell, now, p.summoner_haste)
        self.say(f"{cap(SUMMONER_SPELLS[spell]['pt'])} do {p.champion}: volta às {clock(ready)}.",
                 priority=1, force=True)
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
            pos = CAMP_POS[(team, camp)]
            self.jungler.report(pos, now, "voz")
            zone = CAMP_HALF[team][camp]
            if owner == "enemy":
                self._note_start_side(zone, now)
        else:
            self.jungler.report(zone, now, "voz")
        self._announce_jungler(zone, "visto", force=True)

    def _cmd_query(self, now, topic, objective=None):
        if topic == "advice":
            text = self.advisor.situation(now) if self.competitive else self.advisor.summary(now)
            self.say(text, force=True, priority=1)
        elif topic == "jungler":
            self.say(self.advisor.jungler_info(now), force=True, priority=1)
        elif topic == "spells":
            if not self.cfg["features"]["enemy_spell_timers"]:
                self.say("Timers de feitiços inimigos desligados.", force=True, priority=1)
            else:
                self.say(self.advisor.spells_summary(now), force=True, priority=1)
        elif topic == "timers":
            self.say(self._timers_text(now), force=True, priority=1)
        elif topic == "objective":
            self.say(self._objective_text(objective, now), force=True, priority=1)
        elif topic == "rank":
            if self.ranks.busy:
                self.say("Ainda buscando o elo.", force=True, priority=1)
            else:
                self.say(self.ranks.summary(self.state.my_team, self.state.enemy_team), force=True, priority=1)
        elif topic == "builds":
            tips = self.build_tips
            if not tips:
                self.say("Sem dicas de build: a composição deles não pede nada especial, "
                         "ou ainda não baixei os dados do jogo.", force=True, priority=1)
            else:
                self.say("Builds: " + "; ".join(t.spoken() for t in tips[:3]) + ".", force=True, priority=1)
        elif topic == "economy":
            if self.economy is None or self.gamedata is None or not self.gamedata.items:
                self.say("Ainda não tenho a tabela de itens para calcular o ouro.", force=True, priority=1)
            else:
                self.say(self.economy.gpm_text(self.state, now, spoken=True) + " "
                         + self.economy.first_item_text(), force=True, priority=1)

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
        for cid, t in (self.camps.cleared("enemy") if self.cfg["features"]["enemy_camp_timers"] else []):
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
            text += (f" Dragões: {self.objectives.dragons[self.state.my_team]} a "
                     f"{self.objectives.dragons[self.state.enemy_team]}.")
        if obj == "grubs":
            text += (f" Vastilarvas: {self.objectives.grubs_by_team[self.state.my_team]} a "
                     f"{self.objectives.grubs_by_team[self.state.enemy_team]}.")
        rec = next((r for r in self.advisor.recommendations(now)
                    if r.kind == "objective" and r.target == obj), None)
        if self.competitive:
            text += " " + self.advisor.numbers_text()
        elif rec and rem <= 45:
            text = rec.text
        return text

    def status(self) -> dict:
        """Resumo para a interface gráfica."""
        me = self.state.me
        jg = self.state.enemy_jungler() if self.in_game else None
        return {
            "in_game": self.in_game,
            "game_time": self.now(),
            "champion": me.champion if me else None,
            "team": self.state.my_team,
            "enemy_jungler": jg.champion if jg else None,
            "jungler_info": self.advisor.jungler_info(self.now()) if self.advisor and self.in_game else "",
            "economy": self.economy.overlay_line(self.state, self.now()) if self.economy and self.in_game else "",
            "rank": (self.ranks.overlay_lines(self.state.enemy_team)[:1] or [""])[0] if self.in_game else "",
            "rank_status": self.ranks.status,
        }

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
            # Espera o resto do intervalo, mas reage logo a comandos e à visão.
            while self.running and time.monotonic() - started < interval:
                try:
                    text = self.inbox.get(timeout=0.1)
                except queue.Empty:
                    if self.in_game and self.advisor is not None:
                        self._process_vision()
                    continue
                self.handle_text(text)
