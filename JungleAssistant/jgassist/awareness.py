"""Consciência de mapa: transforma o que a visão leu do minimapa em avisos.

- Jungler inimigo apareceu: onde (lane, rio, pit, campo) e se está invadindo você.
- Jungler parado num campo: anota o campo como feito (timer para trocar de lado).
- Laner inimigo sumido do minimapa por N segundos: "mid inimigo desaparecido".
- Laner que estava sumido aparece fora da lane: avisa o roam.
- Jungler inimigo perto de você e aliado com pouca vida perto da sua câmera.
"""

from .data import ROLE_PT
from .mapdata import Place, classify, dist, from_minimap

LANER_ROLES = ("TOP", "MIDDLE", "BOTTOM", "UTILITY")
ROLE_LANE = {"TOP": "top", "MIDDLE": "mid", "BOTTOM": "bot", "UTILITY": "bot"}
INF = float("inf")


class Awareness:
    def __init__(self, cfg: dict, state, presence, camps, say, on_jungler_seen=None):
        self.vcfg = cfg["vision"]
        self.state = state
        self.presence = presence
        self.camps = camps
        self.say = say
        self.on_jungler_seen = on_jungler_seen
        self.last_visible: dict[str, float] = {}
        self.last_place: dict[str, Place] = {}
        self.mia: set[str] = set()
        self.cs_change: dict[str, float] = {}
        self.me_pos = None
        self._jg_camp = None          # (dono, campo, desde, último)
        self._jg_last_label = None
        self._jg_last_announce = -INF
        self._jg_said: Place | None = None          # último local falado
        self._jg_candidate = None                   # (rótulo, desde, leituras) ainda não falado
        self._ally_low_at = -INF
        self._ally_low_streak: list = []   # barras baixas das últimas leituras seguidas
        self._danger_at = -INF

    # ------------------------------------------------------------------
    def on_cs(self, name: str, now: float):
        self.cs_change[name] = now

    def on_frame(self, frame, now: float):
        my_team = self.state.my_team
        enemies = {p.name: p for p in self.state.enemies()}
        jg = self.state.enemy_jungler()

        if frame.me is not None:
            self.me_pos = from_minimap(frame.me.nx, frame.me.ny)

        for p in enemies.values():
            if p.is_dead:
                self.last_visible.pop(p.name, None)
                self.mia.discard(p.name)

        for name, det in frame.enemies.items():
            p = enemies.get(name)
            if p is None or p.is_dead:
                continue
            pos = from_minimap(det.nx, det.ny)
            place = classify(pos, my_team)
            gap = now - self.last_visible[name] if name in self.last_visible else INF
            self.presence.report(name, pos, now, "minimapa", place.label)
            self.last_visible[name] = now
            self.last_place[name] = place
            if jg is not None and name == jg.name:
                self._jungler_seen(p, pos, place, gap, now)
            else:
                self._laner_seen(p, place, now)

        if jg is not None and jg.name not in frame.enemies:
            self._jungler_left_camp(now, still_visible=False)

        alerts = self.vcfg.get("alerts", {})
        if alerts.get("mia", True):
            self._check_mia(enemies, now)
        if alerts.get("danger", True):
            self._check_danger(frame, enemies, now)
        if alerts.get("ally_health", False):
            self._check_ally_health(frame, now)

    # ------------------------------------------------------------------
    def _jungler_seen(self, jg, pos, place: Place, gap: float, now: float):
        """Fala onde o jungler inimigo está toda vez que ele muda de lugar no minimapa.

        - Reapareceu depois do fog: fala na hora (mesmo frame).
        - Mudou de lugar estando visível: espera 2 leituras iguais (evita tremida do
          ícone na divisa entre duas áreas) e no mínimo `jungler_repeat_gap` segundos
          entre falas.
        - Saiu de um campo para a selva do mesmo dono: não fala (é ele andando no campo).
        """
        appeared = gap >= 3.0
        said = self._jg_said
        if appeared:
            self._jg_candidate = None
            same_spot = said is not None and said.label == place.label and now - self._jg_last_announce < 15
            if not same_spot:
                self._announce_jungler(jg, place, now, appeared=True)
        elif said is None or place.label != said.label:
            label, first, count = self._jg_candidate or (None, now, 0)
            if label == place.label:
                count += 1
            else:
                first, count = now, 1
            self._jg_candidate = (place.label, first, count)
            stable = count >= 2 or now - first >= 0.6
            min_gap = self.vcfg.get("jungler_repeat_gap", 2.5)
            if stable and now - self._jg_last_announce >= min_gap and self._worth_saying(place, said):
                self._announce_jungler(jg, place, now, appeared=False)
        else:
            self._jg_candidate = None
        self._jg_last_label = place.label

        # Campo: se ele fica uns segundos no campo e sai, o campo foi feito.
        if place.kind == "camp":
            owner = "own" if place.owner == self.state.my_team else "enemy"
            if self._jg_camp and self._jg_camp[:2] == (owner, place.camp):
                self._jg_camp = (owner, place.camp, self._jg_camp[2], now)
            else:
                self._jungler_left_camp(now, still_visible=True)
                self._jg_camp = (owner, place.camp, now, now)
        else:
            self._jungler_left_camp(now, still_visible=True)

    def _jungler_left_camp(self, now: float, still_visible: bool):
        if not self._jg_camp:
            return
        owner, camp, since, last = self._jg_camp
        if not still_visible and now - last < 3:
            return  # pode só ter entrado no fog do campo; espera um pouco
        self._jg_camp = None
        if last - since >= 2.5 and self.camps.is_up(owner, camp, since):
            self.camps.mark_cleared(owner, camp, last)
            label = "seu campo" if owner == "own" else "campo dele"
            print(f"[visão] {label} '{camp}' marcado como feito pelo jungler inimigo.")

    @staticmethod
    def _worth_saying(place: Place, said) -> bool:
        if said is None or place.kind != "jungle":
            return True
        # Andando dentro da selva do mesmo time (saindo de um campo, indo ao próximo): só fala
        # quando chegar no próximo campo, rio ou lane.
        return not (said.kind in ("camp", "jungle") and said.owner == place.owner)

    def _announce_jungler(self, jg, place: Place, now: float, appeared: bool):
        self._jg_said = place
        self._jg_last_announce = now
        if not self.vcfg.get("alerts", {}).get("jungler", True):
            return
        invading = place.owner == self.state.my_team and place.kind in ("camp", "jungle")
        msg = f"{jg.champion} apareceu {place.label}." if appeared else f"{jg.champion} {place.label}."
        if invading:
            msg = msg[:-1] + ". Está invadindo!"
        self.say(msg, key=None, priority=1, group="jg_pos")
        if self.on_jungler_seen:
            self.on_jungler_seen(place)

    def _laner_seen(self, p, place: Place, now: float):
        if p.name in self.mia:
            self.mia.discard(p.name)
            lane = ROLE_LANE.get(p.position)
            if place.zone != lane or place.kind in ("river", "camp", "jungle", "pit"):
                role = ROLE_PT.get(p.position, "")
                self.say(f"{role.capitalize()} {p.champion} apareceu {place.label}.", key=f"roam:{p.name}",
                         priority=1)

    def _check_mia(self, enemies: dict, now: float):
        if now < 90:
            return
        limit = self.vcfg.get("mia_seconds", 7)
        missing = []
        for p in enemies.values():
            if p.position not in LANER_ROLES or p.is_dead or p.name in self.mia:
                continue
            last = self.last_visible.get(p.name)
            if last is None or now - last < limit:
                continue
            place = self.last_place.get(p.name)
            if place is not None and place.kind == "base":
                continue  # sumiu na base (voltou para comprar)
            if self.cs_change.get(p.name, -INF) > last + 1:
                continue  # está farmando no fog: continua na lane
            self.mia.add(p.name)
            missing.append(p)
        if missing:
            names = [ROLE_PT[p.position] for p in missing]
            text = " e ".join(names)
            plural = len(missing) > 1
            self.say(f"{text.capitalize()} inimigo{'s' if plural else ''} desaparecido{'s' if plural else ''}.",
                     key="mia:" + ",".join(sorted(p.name for p in missing)), priority=1)

    def _check_danger(self, frame, enemies: dict, now: float):
        if self.me_pos is None or frame.me is None:
            return
        limit = self.vcfg.get("danger_distance", 2600)
        near = [enemies[n] for n, d in frame.enemies.items()
                if n in enemies and dist(self.me_pos, from_minimap(d.nx, d.ny)) <= limit]
        if not near or now - self._danger_at < 8:
            return
        jg = self.state.enemy_jungler()
        if jg is not None and any(p is jg for p in near):
            self._danger_at = now
            extra = f" e mais {len(near) - 1}" if len(near) > 1 else ""
            self.say(f"Cuidado! {jg.champion}{extra} perto de você.", key="danger", priority=0)
        elif len(near) >= 2:
            self._danger_at = now
            self.say(f"Cuidado! {len(near)} inimigos perto de você.", key="danger", priority=0)

    def _check_ally_health(self, frame, now: float):
        bars = getattr(frame, "ally_bars", None)
        if bars is None:
            return  # tela inteira não foi lida neste frame
        hp = self.vcfg.get("ally_health", {})
        low_ratio = hp.get("low_ratio", 0.3)
        low = [b for b in bars if 0.04 <= b.ratio <= low_ratio]
        # Só avisa se a MESMA barra aparecer baixa em leituras seguidas (evita piscadas,
        # efeitos de habilidade e coisas azuis que passam pela tela).
        prev = self._ally_low_streak[-1] if self._ally_low_streak else []
        confirmed = [b for b in low if any(abs(b.x - o.x) < 40 and abs(b.y - o.y) < 40
                                           and abs(b.width - o.width) <= 6 for o in prev)]
        if not low:
            self._ally_low_streak = []
        elif confirmed or not prev:
            self._ally_low_streak = (self._ally_low_streak + [low])[-5:]
        else:
            self._ally_low_streak = [low]
        if len(self._ally_low_streak) < max(1, int(hp.get("confirm_reads", 2))) or not confirmed:
            return
        if now - self._ally_low_at >= 12:
            self._ally_low_at = now
            pct = int(round(min(b.ratio for b in confirmed) * 100))
            self.say(f"Aliado perto com pouca vida, {pct} por cento.", key="ally_low", priority=1)
