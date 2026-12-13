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


class SpeakerGroupTests(unittest.TestCase):
    def test_newer_jungler_position_replaces_queued_one(self):
        import sys
        import time
        import types

        spoken = []

        class Engine:
            def __init__(self):
                self.pending = []

            def getProperty(self, name):
                return []

            def setProperty(self, *a):
                pass

            def say(self, text):
                self.pending.append(text)

            def runAndWait(self):
                time.sleep(0.3)
                spoken.extend(self.pending)
                self.pending.clear()

        fake = types.ModuleType("pyttsx3")
        fake.init = Engine
        old = sys.modules.get("pyttsx3")
        sys.modules["pyttsx3"] = fake
        try:
            from jgassist.voice import Speaker
            sp = Speaker({"enabled": True})
            for _ in range(50):
                if sp.status == "ok":
                    break
                time.sleep(0.02)
            sp.say("Lee Sin no azul dele.", priority=1, group="jg_pos")
            time.sleep(0.1)                      # já está falando o primeiro
            sp.say("Lee Sin no rio de cima.", priority=1, group="jg_pos")
            sp.say("Lee Sin no mid.", priority=1, group="jg_pos")
            time.sleep(1.0)
        finally:
            if old is None:
                sys.modules.pop("pyttsx3", None)
            else:
                sys.modules["pyttsx3"] = old
        self.assertEqual(spoken, ["Lee Sin no azul dele.", "Lee Sin no mid."])


if __name__ == "__main__":
    unittest.main()
