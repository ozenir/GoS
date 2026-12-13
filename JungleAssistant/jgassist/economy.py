"""Economia: ouro por minuto e tempo do primeiro item.

A Live Client Data API não informa o ouro total ganho, só o ouro no bolso
(`currentGold`) e os itens. Estimativa: valor dos itens + ouro no bolso - 500
iniciais. Fica um pouco abaixo do real (poções e sentinelas de controle usadas
não entram), por isso as faixas já levam isso em conta.
"""

from .util import clock

DEFAULTS_GPM = {
    # (excelente, bom, na média) em ouro por minuto; abaixo disso = baixo.
    "JUNGLE": (420, 370, 320),
    "TOP": (440, 390, 340),
    "MIDDLE": (450, 400, 350),
    "BOTTOM": (460, 410, 360),
    "UTILITY": (300, 260, 220),
}
GRADE_PT = ("excelente", "bom", "na média", "baixo")
# Primeiro item lendário (segundos): excelente, bom, na média; depois disso = atrasado.
FIRST_ITEM = (9 * 60, 10 * 60 + 30, 12 * 60)
FIRST_GRADE_PT = ("excelente", "bom", "na média", "atrasado")


def grade(value: float, cuts, higher_is_better: bool = True) -> int:
    for i, cut in enumerate(cuts):
        if (value >= cut) if higher_is_better else (value <= cut):
            return i
    return len(cuts)


class Economy:
    def __init__(self, cfg: dict, data):
        self.cfg = cfg.get("economy", {})
        self.data = data
        self.first_item: tuple[float, int] | None = None   # (tempo, id)
        self.first_item_late_join = False
        self._known: set[int] | None = None
        self._last_report = None
        self.gpm = None

    # ------------------------------------------------------------------
    def _cuts(self, role: str):
        custom = (self.cfg.get("gpm_grades") or {}).get(role)
        return tuple(custom) if custom else DEFAULTS_GPM.get(role, DEFAULTS_GPM["JUNGLE"])

    def items_value(self, player) -> int:
        return sum(self.data.item_cost(i) for i in player.items) if self.data else 0

    def earned(self, state) -> float:
        me = state.me
        if me is None:
            return 0.0
        return max(0.0, self.items_value(me) + state.my_gold - 500)

    def gpm_now(self, state, now: float) -> float | None:
        if now < 120 or not self.data or not self.data.items:
            return None
        return self.earned(state) / (now / 60.0)

    # ------------------------------------------------------------------
    def update(self, state, now: float) -> list[str]:
        """Chamado a cada leitura da API. Devolve frases para falar."""
        msgs = []
        me = state.me
        if me is None or not self.data or not self.data.items:
            return msgs
        self.gpm = self.gpm_now(state, now)
        items = set(me.items)
        legendary = [i for i in me.items if self.data.is_legendary(i)]
        if self._known is None:
            # Abriu o programa no meio da partida: não dá para saber quando fechou.
            self._known = items
            if legendary:
                self.first_item = (None, legendary[0])
                self.first_item_late_join = True
        new = [i for i in legendary if i not in self._known]
        self._known = items
        if self.first_item is None and new and now > 60:
            self.first_item = (now, new[0])
            if self.cfg.get("first_item_alert", True):
                msgs.append(self.first_item_text())

        every = float(self.cfg.get("report_every", 300))
        start = float(self.cfg.get("report_from", 480))
        if self.cfg.get("gpm_alert", True) and self.gpm is not None and now >= start and every > 0:
            if self._last_report is None or now - self._last_report >= every:
                self._last_report = now
                msgs.append(self.gpm_text(state, now, spoken=True))
        return msgs

    # ------------------------------------------------------------------
    def gpm_text(self, state, now: float, spoken: bool = False) -> str:
        gpm = self.gpm_now(state, now)
        if gpm is None:
            return "Ainda é cedo para medir o ouro por minuto." if now < 120 else \
                "Sem a tabela de itens não consigo calcular o ouro."
        role = state.me.position if state.me else "JUNGLE"
        g = grade(gpm, self._cuts(role))
        text = f"Ouro por minuto: {int(round(gpm))}, {GRADE_PT[g]}."
        if spoken:
            text += self._compare_text(state)
        return text

    def _compare_text(self, state) -> str:
        me = state.me
        if me is None:
            return ""
        rival = next((p for p in state.enemies() if p.position == me.position), None)
        if rival is None:
            return ""
        diff = self.items_value(me) - self.items_value(rival)
        if abs(diff) < 300:
            return f" Itens parecidos com os do {rival.champion}."
        return f" {abs(diff)} de ouro em itens {'a mais' if diff > 0 else 'a menos'} que o {rival.champion}."

    def first_item_text(self) -> str:
        if self.first_item is None:
            return "Você ainda não fechou o primeiro item."
        at, iid = self.first_item
        name = self.data.item_name(iid, "item")
        if at is None:
            return f"Primeiro item: {name}. Abri no meio da partida, então não sei o tempo."
        g = grade(at, tuple(self.cfg.get("first_item_grades") or FIRST_ITEM), higher_is_better=False)
        text = f"Primeiro item, {name}, fechado aos {clock(at)}: {FIRST_GRADE_PT[g]}."
        if g >= 2:
            text += f" O bom é até {clock(FIRST_ITEM[1])}."
        return text

    def overlay_line(self, state, now: float) -> str:
        parts = []
        gpm = self.gpm_now(state, now)
        if gpm is not None:
            role = state.me.position if state.me else "JUNGLE"
            parts.append(f"Ouro/min {int(round(gpm))} ({GRADE_PT[grade(gpm, self._cuts(role))]})")
        if self.first_item and self.first_item[0] is not None:
            at = self.first_item[0]
            g = grade(at, tuple(self.cfg.get("first_item_grades") or FIRST_ITEM), higher_is_better=False)
            parts.append(f"1º item {clock(at)} ({FIRST_GRADE_PT[g]})")
        return " · ".join(parts)

    def overlay_info(self, state, now: float) -> dict:
        """Para o painel desenhado: número, nota, faixas e o primeiro item com ícone."""
        out = {}
        gpm = self.gpm_now(state, now)
        role = state.me.position if state.me else "JUNGLE"
        if gpm is not None:
            g = grade(gpm, self._cuts(role))
            out.update({"gpm": int(round(gpm)), "grade": g, "grade_text": GRADE_PT[g],
                        "cuts": list(self._cuts(role))})
            me = state.me
            rival = next((p for p in state.enemies() if me and p.position == me.position), None)
            if rival is not None:
                diff = self.items_value(me) - self.items_value(rival)
                out["compare"] = (f"itens iguais aos do {rival.champion}" if abs(diff) < 300 else
                                  f"{'+' if diff > 0 else '−'}{abs(diff)} em itens vs {rival.champion}")
        if self.first_item:
            at, iid = self.first_item
            fi = {"id": iid, "name": self.data.item_name(iid, "item") if self.data else "item"}
            if at is not None:
                g = grade(at, tuple(self.cfg.get("first_item_grades") or FIRST_ITEM), higher_is_better=False)
                fi.update({"time": clock(at), "grade": g, "grade_text": FIRST_GRADE_PT[g]})
            out["first_item"] = fi
        return out
