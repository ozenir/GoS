import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from jgassist.app import Assistant  # noqa: E402
from jgassist.commands import parse, vocabulary  # noqa: E402
from jgassist.config import load_config  # noqa: E402
from jgassist.mock_server import Simulation  # noqa: E402
from jgassist.mapdata import DEST_POS  # noqa: E402
from jgassist.trackers import CampTracker, ObjectiveTracker, PresenceTracker, SpellTracker  # noqa: E402
from jgassist.util import duration_pt  # noqa: E402

CFG = load_config(None)


class FakeSpeaker:
    muted = False
    last_text = ""

    def __init__(self):
        self.said = []

    def say(self, text, **kw):
        self.said.append(text)
        self.last_text = text


class FixedClient:
    def __init__(self, scenario, t):
        self.sim = Simulation(scenario, speed=0, start=t)

    def fetch(self):
        return self.sim.snapshot()


def load_demo():
    with open(os.path.join(ROOT, "scenarios", "demo.json"), encoding="utf-8") as fh:
        return json.load(fh)


def assistant_at(t, scenario=None):
    sp = FakeSpeaker()
    a = Assistant(load_config(None), FixedClient(scenario or load_demo(), t), sp)
    a.poll()
    a._poll_mono -= 0  # tempo interpolado ~= t
    return a, sp


class ParserTests(unittest.TestCase):
    def test_own_camp(self):
        c = parse("fiz raptores")
        self.assertEqual((c.kind, c.args["owner"], c.args["camp"]), ("camp_cleared", "own", "raptors"))

    def test_enemy_camp_by_them_and_by_me(self):
        c = parse("azul inimigo")
        self.assertEqual((c.args["owner"], c.args["by_me"]), ("enemy", False))
        c = parse("roubei o azul deles")
        self.assertEqual((c.args["owner"], c.args["by_me"]), ("enemy", True))

    def test_spell(self):
        c = parse("Mid sem flash")
        self.assertEqual((c.kind, c.args["spell"], c.args["role"]), ("spell_used", "flash", "MIDDLE"))
        c = parse("suporte usou curar")
        self.assertEqual((c.args["spell"], c.args["role"]), ("heal", "UTILITY"))
        c = parse("flash do mid voltou")
        self.assertEqual(c.kind, "spell_reset")

    def test_spell_by_champion(self):
        c = parse("Lee Sin sem flash", [{"name": "Lee Sin", "is_jungler": True}])
        self.assertEqual(c.kind, "spell_used")
        self.assertEqual(c.args["champion"]["name"], "Lee Sin")

    def test_jungler(self):
        self.assertEqual(parse("jungler inimigo top").args["zone"], "top")
        self.assertEqual(parse("jungler deles no dragão").args["zone"], "bot")
        self.assertEqual(parse("jungler inimigo no meu azul").args["zone"], ("camp", "own", "blue"))
        self.assertEqual(parse("jungler no azul dele").args["zone"], ("camp", "enemy", "blue"))
        self.assertEqual(parse("onde está o jungler").args["topic"], "jungler")
        c = parse("lee sin no bot", [{"name": "Lee Sin", "is_jungler": True}])
        self.assertEqual((c.kind, c.args["zone"]), ("jungler_seen", "bot"))

    def test_queries(self):
        self.assertEqual(parse("o que eu faço?").args["topic"], "advice")
        self.assertEqual(parse("dragão").args["objective"], "dragon")
        self.assertEqual(parse("tempos").args["topic"], "timers")
        self.assertEqual(parse("feitiços").args["topic"], "spells")
        self.assertEqual(parse("caranguejo de baixo").args["camp"], "scuttle_bot")
        self.assertIsNone(parse("blablabla"))

    def test_vocabulary_covers_examples(self):
        vocab = set(vocabulary())
        for word in ["fiz", "raptores", "mid", "sem", "flash", "jungler", "inimigo", "dragão", "faço"]:
            self.assertIn(word, vocab)


class TrackerTests(unittest.TestCase):
    def test_camp_respawn(self):
        camps = CampTracker(CFG["timers"])
        camps.mark_cleared("own", "blue", 100)
        self.assertEqual(camps.remaining("own", "blue", 200), 200)
        camps.mark_cleared("own", "raptors", 100)
        self.assertTrue(camps.is_up("own", "raptors", 100 + CFG["timers"]["small_respawn"]))

    def test_spell_haste(self):
        spells = SpellTracker()
        ready = spells.mark_used("x", "flash", 100, haste=10)
        self.assertAlmostEqual(ready, 100 + 300 * 100 / 110)
        self.assertEqual(spells.pop_returned(ready + 1), [("x", "flash")])

    def test_objectives(self):
        obj = ObjectiveTracker(CFG["timers"])
        self.assertEqual(obj.remaining("dragon", 0), 300)
        for i in range(4):
            obj.on_kill("dragon", "ORDER", 400 + i * 300)
        self.assertTrue(obj.elder_next)
        self.assertEqual(obj.name("dragon"), "dragão ancião")
        for _ in range(3):
            obj.on_kill("grubs", "ORDER", 500)
        self.assertIsNone(obj.remaining("grubs", 510))

    def test_presence_window(self):
        pr = PresenceTracker(CFG["move_speed"], CFG["path_factor"], 60)
        pr.report("lee", DEST_POS["top"], 100, "voz")
        full = pr.time_to_reach("lee", "bot", 100)
        self.assertGreater(full, 30)          # atravessar o mapa leva mais de 30 s
        self.assertAlmostEqual(pr.time_to_reach("lee", "bot", 110), full - 10)
        self.assertLess(pr.time_to_reach("lee", "top", 100), 1)
        self.assertIsNone(pr.time_to_reach("lee", "bot", 200))  # informação velha

    def test_duration_pt(self):
        self.assertEqual(duration_pt(42), "40 segundos")
        self.assertEqual(duration_pt(59), "1 minuto")
        self.assertEqual(duration_pt(130), "2 minutos e 10")


class AssistantTests(unittest.TestCase):
    def test_detects_game_and_me(self):
        a, sp = assistant_at(100)
        self.assertEqual(a.state.me.champion, "Shaco")
        self.assertEqual(a.state.enemy_jungler().champion, "LeeSin")
        self.assertIn("Shaco", sp.said[0])

    def test_kill_event_reveals_jungler(self):
        a, _ = assistant_at(210)
        self.assertEqual(a.jungler.last.zone, "top")

    def test_gank_window_after_flash_and_jungler_top(self):
        a, sp = assistant_at(210)
        a.handle_text("adc sem flash")
        recs = a.advisor.recommendations(a.now())
        best = recs[0]
        self.assertEqual((best.kind, best.target), ("gank", "bot"))
        self.assertIn("Caitlyn sem flash", best.text)

    def test_dragon_with_numbers_advantage(self):
        a, _ = assistant_at(335)
        best = a.advisor.recommendations(a.now())[0]
        self.assertEqual((best.kind, best.target), ("objective", "dragon"))
        self.assertIn("5 contra 3", best.text)

    def test_enemy_jungler_dead(self):
        a, _ = assistant_at(522)
        allies, enemies, window = a.advisor.numbers()
        self.assertEqual((allies, enemies), (5, 4))
        self.assertGreater(window, 20)

    def test_stolen_camp_is_not_a_sighting(self):
        a, _ = assistant_at(100)
        a.handle_text("roubei raptores inimigos")
        self.assertIsNone(a.jungler.last)
        a.handle_text("krugs inimigos")
        self.assertEqual(a.jungler.last.zone, "top")  # krugs do time vermelho ficam em cima


class ApiCrossInfoTests(unittest.TestCase):
    def test_parse_turret(self):
        from jgassist.app import parse_turret
        self.assertEqual(parse_turret("Turret_T2_R_03_A"), ("CHAOS", "bot", "externa"))
        self.assertEqual(parse_turret("Turret_T1_C_05_A"), ("ORDER", "mid", "externa"))
        self.assertIsNone(parse_turret("Barracks_T1_L1"))

    def test_enemy_grub_reveals_jungler_top(self):
        a, sp = assistant_at(500)   # duas vastilarvas do inimigo aos 8:12 e 8:17
        self.assertEqual(a.objectives.grubs_by_team["CHAOS"], 2)
        self.assertEqual(a.jungler.last.zone, "top")

    def test_grub_message_live(self):
        a, sp = assistant_at(480)
        a.client.sim.start = 493
        a.poll()
        self.assertTrue(any("vastilarva, mesmo sem visão" in s for s in sp.said))

    def test_oracle_lens_warning(self):
        a, sp = assistant_at(300)
        a.client.sim.sc["players"][6]["items"] = [3364]
        a.poll()
        self.assertTrue(any("lente do oráculo" in s and "caixas" in s for s in sp.said))

    def test_start_side_from_enemy_camp(self):
        a, sp = assistant_at(100)
        a.handle_text("vermelho inimigo")     # vermelho do time vermelho fica em cima
        self.assertEqual(a.jg_start_half, "top")
        self.assertTrue(any("começou no lado de cima" in s for s in sp.said))

    def test_trade_side_when_jungler_seen_far(self):
        a, sp = assistant_at(400)
        a.handle_text("krugs inimigos")     # ele fez krugs (lado de cima dele)
        a.camps.camps[("enemy", "raptors")].cleared_at = 100   # raptores dele já renasceram
        recs = [r for r in a.advisor.recommendations(a.now()) if r.kind == "invade"]
        self.assertTrue(recs)
        self.assertEqual(recs[0].target, "bot")
        self.assertIn("Troque de lado", recs[0].text)


if __name__ == "__main__":
    unittest.main()
