import json
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from jgassist.commands import parse  # noqa: E402
from jgassist.config import load_config  # noqa: E402
from jgassist.controller import Controller  # noqa: E402


class SettingsParserTests(unittest.TestCase):
    def test_on_off(self):
        self.assertEqual(parse("desligar feitiços").args, {"target": "spells", "value": False})
        self.assertEqual(parse("ligar visão").args, {"target": "vision", "value": True})
        self.assertEqual(parse("desliga os sumidos").args["target"], "mia")
        self.assertEqual(parse("pausar").args, {"target": "assistant", "value": False})
        self.assertEqual(parse("continuar").args, {"target": "assistant", "value": True})

    def test_adjust_and_others(self):
        self.assertEqual(parse("mais alto").args, {"what": "volume", "delta": 1})
        self.assertEqual(parse("mais baixo").args, {"what": "volume", "delta": -1})
        self.assertEqual(parse("mais devagar").args, {"what": "rate", "delta": -1})
        self.assertEqual(parse("modo contínuo").args, {"mode": "continuous"})
        self.assertEqual(parse("calibrar minimapa").kind, "calibrate")
        self.assertEqual(parse("configurações").kind, "settings_status")

    def test_game_commands_still_work(self):
        self.assertEqual(parse("status").args["topic"], "advice")
        self.assertEqual(parse("feitiços").args["topic"], "spells")
        self.assertEqual(parse("jungler inimigo top").kind, "jungler_seen")
        self.assertEqual(parse("mid sem flash").kind, "spell_used")


class ControllerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.path = os.path.join(self.tmp, "config.json")
        cfg = load_config(self.path)
        cfg["tts"]["enabled"] = False
        cfg["live_client_url"] = "http://127.0.0.1:1/nada"
        self.c = Controller(cfg, self.path, self.tmp, use_mic=False, use_vision=False)
        self.spoken = []
        self.c.speaker.listeners.append(lambda text, gt: self.spoken.append(text))

    def saved(self):
        with open(self.path, encoding="utf-8") as fh:
            return json.load(fh)

    def test_voice_toggle_persists(self):
        self.c.assistant.handle_text("desligar feitiços")
        self.assertFalse(self.c.cfg["features"]["enemy_spell_timers"])
        self.assertFalse(self.saved()["features"]["enemy_spell_timers"])
        self.assertIn("Desliguei: timers de feitiços inimigos.", self.spoken)

    def test_pause_blocks_alerts_but_not_settings(self):
        self.c.assistant.handle_text("pausar")
        self.assertFalse(self.c.enabled)
        self.c.assistant.say("aviso qualquer")
        self.assertNotIn("aviso qualquer", self.spoken)
        self.c.assistant.handle_text("continuar")
        self.assertTrue(self.c.enabled)
        self.assertTrue(self.saved()["ui"]["start_enabled"])

    def test_volume_steps_and_limits(self):
        for _ in range(10):
            self.c.adjust("volume", -1, announce=False)
        self.assertAlmostEqual(self.c.cfg["tts"]["volume"], 0.1)
        self.c.assistant.handle_text("mais alto")
        self.assertAlmostEqual(self.c.cfg["tts"]["volume"], 0.25)

    def test_summary(self):
        self.c.set_target("mia", False)
        self.assertIn("avisos de laners sumidos", self.c.settings_summary())


class AutoMinimapTests(unittest.TestCase):
    def test_finds_square_in_corner(self):
        try:
            import cv2
            import numpy as np
            from jgassist.vision.calibrate import auto_find_minimap
        except ImportError:
            self.skipTest("OpenCV não instalado")
        rng = np.random.default_rng(1)
        for (w, h, x, y, s) in [(1920, 1080, 1652, 812, 262), (1366, 768, 1170, 572, 190)]:
            img = cv2.GaussianBlur(rng.integers(20, 90, (h, w, 3)).astype(np.uint8), (7, 7), 0)
            cv2.rectangle(img, (int(w * 0.3), h - 150), (int(w * 0.65), h - 1), (150, 140, 90), 2)
            img[y:y + s, x:x + s] = cv2.resize(rng.integers(30, 120, (20, 20, 3)).astype(np.uint8), (s, s))
            cv2.rectangle(img, (x - 2, y - 2), (x + s + 1, y + s + 1), (120, 150, 170), 2)
            (fx, fy, fs), _ = auto_find_minimap(img)
            self.assertLessEqual(abs(fx - x), 4)
            self.assertLessEqual(abs(fy - y), 4)
            self.assertLessEqual(abs(fs - s), 8)


class FakeBackend:
    spoken: list = []
    fail = False

    def __init__(self):
        pass

    def voices(self):
        return [("id-maria", "Microsoft Maria - Portuguese (Brazil)"), ("id-david", "Microsoft David")]

    def apply(self, rate, volume, voice_id):
        self.current = voice_id

    def current_name(self):
        return dict(self.voices()).get(self.current, "padrão")

    def speak(self, text):
        import time
        if type(self).fail:
            raise RuntimeError("sem saída de som")
        time.sleep(0.3)
        type(self).spoken.append(text)


class BrokenBackend(FakeBackend):
    fail = True


def wait_until(cond, timeout=3.0):
    import time
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        if cond():
            return True
        time.sleep(0.02)
    return False


class SpeakerTests(unittest.TestCase):
    def setUp(self):
        FakeBackend.spoken = []

    def make(self, backends, **cfg):
        from jgassist.voice import Speaker
        conf = {"enabled": True, "voice_hints": ["maria"]}
        conf.update(cfg)
        sp = Speaker(conf, backends=backends)
        self.assertTrue(wait_until(lambda: sp.status != "iniciando"))
        return sp

    def test_picks_portuguese_voice(self):
        sp = self.make([("fake", FakeBackend)])
        self.assertIn("Maria", sp.status)

    def test_newer_jungler_position_replaces_queued_one(self):
        import time
        sp = self.make([("fake", FakeBackend)])
        sp.say("Lee Sin no azul dele.", priority=1, group="jg_pos")
        time.sleep(0.1)                      # já está falando o primeiro
        sp.say("Lee Sin no rio de cima.", priority=1, group="jg_pos")
        sp.say("Lee Sin no mid.", priority=1, group="jg_pos")
        self.assertTrue(wait_until(lambda: len(FakeBackend.spoken) >= 2))
        time.sleep(0.4)
        self.assertEqual(FakeBackend.spoken, ["Lee Sin no azul dele.", "Lee Sin no mid."])

    def test_falls_back_to_next_engine(self):
        sp = self.make([("quebrado", BrokenBackend), ("fake", FakeBackend)])
        sp.say("Dragão em 30 segundos.", priority=1)
        self.assertTrue(wait_until(lambda: FakeBackend.spoken == ["Dragão em 30 segundos."]))
        self.assertEqual(sp.backend_name, "fake")

    def test_voice_test_speaks_even_when_disabled_and_reports(self):
        sp = self.make([("fake", FakeBackend)], enabled=False)
        sp.muted = True
        msg = sp.test()
        self.assertIn("desligada", msg)
        self.assertIn("silêncio", msg)
        self.assertTrue(wait_until(lambda: sp.test_result.startswith("Falou")))
        self.assertEqual(len(FakeBackend.spoken), 1)

    def test_no_engine_reports_reason(self):
        def broken():
            raise ImportError("No module named 'comtypes'")
        sp = self.make([("SAPI", broken)])
        self.assertTrue(sp.status.startswith("indisponível"))
        self.assertIn("comtypes", sp.test())


class CompetitiveModeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.path = os.path.join(self.tmp, "config.json")
        cfg = load_config(self.path)
        cfg["tts"]["enabled"] = False
        cfg["live_client_url"] = "http://127.0.0.1:1/nada"
        self.c = Controller(cfg, self.path, self.tmp, use_mic=False, use_vision=False)
        self.spoken = []
        self.c.speaker.listeners.append(lambda text, gt: self.spoken.append(text))

    def saved(self):
        if not os.path.exists(self.path):
            return {}
        with open(self.path, encoding="utf-8") as fh:
            return json.load(fh)

    def test_on_by_default_and_locks_risky_features(self):
        self.assertTrue(self.c.competitive)
        f = self.c.cfg["features"]
        self.assertFalse(f["enemy_spell_timers"])
        self.assertFalse(f["enemy_camp_timers"])
        self.assertFalse(f["advisor"])
        # Exceção padrão: a visão fica ligada só para o jungler; o resto da visão fica travado.
        self.assertTrue(self.c.cfg["vision"]["enabled"])
        self.assertTrue(self.c.cfg["vision"]["alerts"]["jungler"])
        for alert in ("mia", "danger", "ally_health"):
            self.assertFalse(self.c.cfg["vision"]["alerts"][alert])
        self.assertTrue(f["camp_timers"])            # seus campos continuam
        self.assertTrue(f["objective_timers"])
        self.assertEqual(self.saved(), {})           # nada disso foi gravado no config do usuário

    def test_locked_feature_refused_by_voice(self):
        self.c.assistant.handle_text("ligar feitiços")
        self.assertFalse(self.c.cfg["features"]["enemy_spell_timers"])
        self.assertTrue(any("modo competitivo" in s for s in self.spoken))

    def test_turning_off_restores_and_on_locks_again(self):
        self.c.assistant.handle_text("desligar modo competitivo")
        self.assertFalse(self.c.competitive)
        self.assertTrue(self.c.cfg["features"]["enemy_spell_timers"])
        self.assertTrue(self.c.cfg["vision"]["enabled"])
        self.assertFalse(self.saved()["competitive_mode"])
        self.assertTrue(any("banimento" in s for s in self.spoken))
        self.c.assistant.handle_text("desligar feitiços")           # escolha do usuário fora do modo
        self.c.assistant.handle_text("ligar modo competitivo")
        self.assertFalse(self.c.cfg["features"]["advisor"])
        self.c.set_competitive(False, announce=False)
        self.assertFalse(self.c.cfg["features"]["enemy_spell_timers"])   # respeita o que ele desligou
        self.assertTrue(self.c.cfg["features"]["advisor"])

    def test_jungler_exception_toggle(self):
        self.c.set_target("jungler_minimap", False)
        self.assertFalse(self.c.cfg["vision"]["enabled"])
        self.assertTrue(self.c.is_locked("vision"))
        self.assertFalse(self.saved()["competitive_exceptions"]["jungler_minimap"])
        self.c.set_target("vision", True)                  # travado sem a exceção
        self.assertFalse(self.c.cfg["vision"]["enabled"])
        self.c.set_target("jungler_minimap", True)
        self.assertTrue(self.c.cfg["vision"]["enabled"])
        self.assertFalse(self.c.cfg["vision"]["alerts"]["mia"])
        self.assertFalse(self.c.is_locked("vision"))
        self.assertTrue(self.c.is_locked("mia"))

    def test_extras_allowed_in_competitive(self):
        for target in ("map_reminder", "rank", "builds", "economy", "overlay"):
            self.assertFalse(self.c.is_locked(target))
            self.assertTrue(self.c.target_value(target))

    def test_parser(self):
        self.assertEqual(parse("desligar modo competitivo").args, {"target": "competitive", "value": False})
        self.assertEqual(parse("ligar modo competitivo").args, {"target": "competitive", "value": True})
        self.assertEqual(parse("desligar campos inimigos").args, {"target": "enemy_camps", "value": False})
        self.assertEqual(parse("modo contínuo").kind, "voice_mode")


class CompetitiveAssistantTests(unittest.TestCase):
    """O assistente no modo competitivo: só informação."""

    def make(self, t=600):
        sys.path.insert(0, os.path.join(ROOT, "tests"))
        from test_assistant import FakeSpeaker, FixedClient, load_demo
        from jgassist.app import Assistant
        cfg = load_config(None)
        for path in ("enemy_spell_timers", "enemy_camp_timers", "advisor"):
            cfg["features"][path] = False
        sp = FakeSpeaker()
        a = Assistant(cfg, FixedClient(load_demo(), t), sp)
        a.poll()
        return a, sp

    def test_spell_refused(self):
        a, sp = self.make()
        a.handle_text("mid sem flash")
        self.assertIn("regras da Riot", sp.said[-1])

    def test_what_do_i_do_is_information(self):
        a, sp = self.make()
        a.handle_text("o que eu faço")
        text = sp.said[-1]
        self.assertIn("contra", text)
        for order in ("Gank", "Deixe", "Troque", "Coloque", "Volte", "faça"):
            self.assertNotIn(order, text)

    def test_enemy_camp_is_only_a_sighting(self):
        a, sp = self.make()
        a.handle_text("azul inimigo")
        self.assertIn("jungler deles visto", sp.said[-1])
        self.assertNotIn("volta às", sp.said[-1])


if __name__ == "__main__":
    unittest.main()
