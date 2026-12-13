"""Testes da visão com um minimapa sintético (não precisa do jogo)."""

import copy
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from jgassist.awareness import Awareness  # noqa: E402
from jgassist.config import load_config  # noqa: E402
from jgassist.mapdata import CAMP_POS, classify, to_minimap  # noqa: E402
from jgassist.state import GameState, Player  # noqa: E402
from jgassist.trackers import CampTracker, PresenceTracker  # noqa: E402

try:
    import cv2
    import numpy as np

    from jgassist.vision.healthbars import find_ally_bars
    from jgassist.vision.minimap import Detection, MinimapDetector
    from jgassist.vision.service import VisionFrame
    HAS_CV = True
except ImportError:  # pragma: no cover
    HAS_CV = False

CFG = load_config(None)


def fake_icon(seed: int) -> "np.ndarray":
    rng = np.random.default_rng(seed)
    small = rng.integers(0, 255, (6, 6, 3), dtype=np.uint8)
    return cv2.resize(small, (120, 120), interpolation=cv2.INTER_CUBIC)


def paste_icon(img, icon, nx, ny, size, ring_bgr):
    h, w = img.shape[:2]
    cx, cy = int(nx * w), int(ny * h)
    m = int(round(120 * 0.08))
    face = cv2.resize(icon[m:120 - m, m:120 - m], (size, size), interpolation=cv2.INTER_AREA)
    x0, y0 = cx - size // 2, cy - size // 2
    mask = np.zeros((size, size), np.uint8)
    cv2.circle(mask, (size // 2, size // 2), int(size * 0.46), 255, -1)
    roi = img[y0:y0 + size, x0:x0 + size]
    roi[mask > 0] = face[mask > 0]
    cv2.circle(img, (cx, cy), int(size * 0.52), ring_bgr, 2)


def minimap_background(size=300):
    rng = np.random.default_rng(0)
    base = np.full((size, size, 3), (40, 70, 45), np.uint8)
    noise = rng.integers(0, 25, (size, size, 3), dtype=np.uint8)
    return cv2.add(base, noise)


@unittest.skipUnless(HAS_CV, "OpenCV não instalado")
class MinimapDetectorTests(unittest.TestCase):
    def test_detects_enemy_and_ignores_ally_ring(self):
        img = minimap_background()
        size = int(round(0.085 * 300))
        lee, zed, ahri = fake_icon(1), fake_icon(2), fake_icon(3)
        paste_icon(img, lee, 0.30, 0.40, size, (0, 0, 230))    # inimigo: anel vermelho
        paste_icon(img, zed, 0.70, 0.55, size, (230, 120, 0))  # anel azul: não deve contar como inimigo
        det = MinimapDetector(icon_ratio=0.085, threshold=0.6)
        det.add_champion("Lee", lee, "enemy")
        det.add_champion("Zed", zed, "enemy")
        det.add_champion("Ahri", ahri, "enemy")
        found = det.detect(img)
        self.assertIn("Lee", found)
        self.assertAlmostEqual(found["Lee"].nx, 0.30, delta=0.02)
        self.assertAlmostEqual(found["Lee"].ny, 0.40, delta=0.02)
        self.assertNotIn("Zed", found)     # anel azul
        self.assertNotIn("Ahri", found)    # não está no mapa

    def test_auto_scale(self):
        img = minimap_background()
        icon = fake_icon(7)
        paste_icon(img, icon, 0.5, 0.5, 30, (0, 0, 230))
        det = MinimapDetector()
        det.add_champion("X", icon, "enemy")
        ratio, score = det.auto_scale(img)
        self.assertAlmostEqual(ratio * 300, 30, delta=2)
        self.assertGreater(score, 0.8)


@unittest.skipUnless(HAS_CV, "OpenCV não instalado")
class HealthBarTests(unittest.TestCase):
    def test_low_ally_bar(self):
        screen = np.full((1080, 1920, 3), (60, 90, 70), np.uint8)
        x, y, total, hgt = 800, 400, 105, 9
        cv2.rectangle(screen, (x - 2, y - 2), (x + total + 1, y + hgt + 1), (5, 5, 5), -1)   # moldura
        cv2.rectangle(screen, (x, y), (x + total - 1, y + hgt - 1), (20, 20, 20), -1)        # vida perdida
        fill = int(total * 0.25)
        cv2.rectangle(screen, (x, y), (x + fill - 1, y + hgt - 1), (220, 150, 40), -1)       # azul aliado
        cfg = CFG["vision"]["ally_health"]
        bars = find_ally_bars(screen, cfg["hsv_low"], cfg["hsv_high"], cfg["bar_width_ratio"])
        self.assertEqual(len(bars), 1)
        self.assertAlmostEqual(bars[0].ratio, 0.25, delta=0.05)

    def test_mana_bar_and_blue_things_are_not_health(self):
        cfg = CFG["vision"]["ally_health"]
        screen = np.full((1080, 1920, 3), (60, 90, 70), np.uint8)
        # Barra de mana: azul, fina (4 px), com a parte gasta escura -> parecia "vida baixa".
        x, y, total = 800, 420, 105
        cv2.rectangle(screen, (x - 1, y - 1), (x + total, y + 4), (5, 5, 5), -1)
        cv2.rectangle(screen, (x, y), (x + 20, y + 3), (220, 150, 40), -1)
        # Ícone azul com uma faixa escura fina à direita (não é retângulo de barra).
        cv2.rectangle(screen, (300, 300), (320, 310), (220, 150, 40), -1)
        cv2.line(screen, (321, 305), (400, 305), (5, 5, 5), 1)
        # Mancha azul irregular (água do rio).
        cv2.circle(screen, (1200, 500), 6, (220, 150, 40), -1)
        cv2.rectangle(screen, (1207, 494), (1290, 506), (10, 10, 10), -1)
        bars = find_ally_bars(screen, cfg["hsv_low"], cfg["hsv_high"], cfg["bar_width_ratio"],
                              height_ratio=cfg["bar_height_ratio"])
        self.assertEqual(bars, [])


class MapTests(unittest.TestCase):
    def test_classify_camps_and_lanes(self):
        p = classify(CAMP_POS[("ORDER", "raptors")], "ORDER")
        self.assertEqual((p.kind, p.camp, p.owner), ("camp", "raptors", "ORDER"))
        self.assertEqual(p.label, "nos seus raptores")
        p = classify(CAMP_POS[("ORDER", "raptors")], "CHAOS")
        self.assertEqual(p.label, "nos raptores dele")
        self.assertEqual(classify((1000, 9000), "ORDER").label, "na lane do top")
        self.assertEqual(classify((7400, 7400), "ORDER").label, "no mid")
        self.assertEqual(classify((9866, 4414), "ORDER").label, "no pit do dragão")
        self.assertEqual(classify((300, 300), "ORDER").kind, "base")


def make_state():
    st = GameState()
    roles = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]
    champs_a = ["Garen", "Shaco", "Ahri", "Jinx", "Thresh"]
    champs_b = ["Darius", "LeeSin", "Zed", "Caitlyn", "Lux"]
    for r, c in zip(roles, champs_a):
        st.players.append(Player(name=f"a{r}", champion=c, team="ORDER", position=r))
    for r, c in zip(roles, champs_b):
        st.players.append(Player(name=f"b{r}", champion=c, team="CHAOS", position=r))
    st.me = st.players[1]
    return st


def det_at(pos):
    nx, ny = to_minimap(*pos)
    return Detection(nx, ny, 0.9)


@unittest.skipUnless(HAS_CV, "OpenCV não instalado")
class AwarenessTests(unittest.TestCase):
    def setUp(self):
        self.state = make_state()
        self.said = []
        self.camps = CampTracker(CFG["timers"])
        self.presence = PresenceTracker(CFG["move_speed"], CFG["path_factor"], 60)
        self.aw = Awareness(CFG, self.state, self.presence, self.camps,
                            lambda text, key=None, priority=3, group=None: self.said.append(text))

    def frame(self, enemies, me=None, bars=None):
        return VisionFrame(0.0, {n: det_at(p) for n, p in enemies.items()},
                           det_at(me) if me else None, None if bars is None else list(bars))

    def test_jungler_invading_and_camp_marked(self):
        raptors = CAMP_POS[("ORDER", "raptors")]
        self.aw.on_frame(self.frame({"bJUNGLE": raptors}), 200)
        self.assertIn("LeeSin apareceu nos seus raptores. Está invadindo!", self.said)
        for t in (201, 202, 203):
            self.aw.on_frame(self.frame({"bJUNGLE": raptors}), t)
        self.aw.on_frame(self.frame({"bJUNGLE": (9866, 4414)}), 206)   # foi para o dragão
        self.assertFalse(self.camps.is_up("own", "raptors", 210))
        self.assertTrue(any("pit do dragão" in s for s in self.said))

    def jg_path(self, points):
        """Jungler visível andando: (tempo, posição) a cada 0,25 s."""
        for t, pos in points:
            self.aw.on_frame(self.frame({"bJUNGLE": pos}), t)

    def test_jungler_every_place_announced_while_visible(self):
        # Começa no azul dele (CHAOS), vai para o mid, depois para o rio de baixo e o bot.
        steps = []
        t = 300.0
        for pos in (CAMP_POS[("CHAOS", "blue")], (7435, 7435), (8800, 6000), (12000, 1200),
                    CAMP_POS[("ORDER", "krugs")], CAMP_POS[("CHAOS", "raptors")]):
            for _ in range(4):
                steps.append((t, pos))
                t += 0.25
            t += 2.0
        self.jg_path(steps)
        self.assertEqual(self.said, [
            "LeeSin apareceu no azul dele.",
            "LeeSin no mid.",
            "LeeSin no rio de baixo, perto do mid.",
            "LeeSin na lane do bot.",
            "LeeSin nos seus krugs. Está invadindo!",
            "LeeSin nos raptores dele.",
        ])

    def test_jungler_lanes_top_mid_bot(self):
        for i, (pos, text) in enumerate((((1000, 9000), "na lane do top"), ((7400, 7400), "no mid"),
                                         ((12000, 1200), "na lane do bot"))):
            self.said.clear()
            self.aw.on_frame(self.frame({}), 500 + i * 20)
            self.aw.on_frame(self.frame({"bJUNGLE": pos}), 510 + i * 20)
            self.assertEqual(self.said, [f"LeeSin apareceu {text}."])

    def test_jungler_no_spam_on_flicker_or_walking_in_camp(self):
        blue = CAMP_POS[("CHAOS", "blue")]
        near = (blue[0] + 1200, blue[1] - 300)      # selva dele, ainda perto do azul
        self.jg_path([(300, blue), (300.25, blue), (300.5, near), (300.75, near), (301, near),
                      (301.25, blue), (301.5, near), (301.75, blue)])
        self.assertEqual(self.said, ["LeeSin apareceu no azul dele."])
        # Some no fog e volta no mesmo lugar logo depois: não repete.
        self.aw.on_frame(self.frame({}), 303)
        self.aw.on_frame(self.frame({"bJUNGLE": blue}), 306)
        self.assertEqual(len(self.said), 1)

    def test_mia_after_seven_seconds_and_roam(self):
        lane = (7400, 7400)
        self.aw.on_frame(self.frame({"bMIDDLE": lane}), 300)
        self.aw.on_frame(self.frame({}), 305)
        self.assertFalse(any("desaparecido" in s for s in self.said))
        self.aw.on_frame(self.frame({}), 308)
        self.assertIn("Mid inimigo desaparecido.", self.said)
        self.aw.on_frame(self.frame({"bMIDDLE": (10500, 5100)}), 315)
        self.assertTrue(any("Zed apareceu no caranguejo de baixo" in s for s in self.said))

    def test_mia_suppressed_when_farming(self):
        self.aw.on_frame(self.frame({"bTOP": (1000, 9000)}), 300)
        self.aw.on_cs("bTOP", 304)
        self.aw.on_frame(self.frame({}), 309)
        self.assertFalse(any("desaparecido" in s for s in self.said))

    def test_danger_and_low_ally(self):
        from jgassist.vision.healthbars import Bar
        self.assertFalse(CFG["vision"]["alerts"]["ally_health"])   # experimental: desligado por padrão
        cfg = copy.deepcopy(CFG)
        cfg["vision"]["alerts"]["ally_health"] = True
        self.aw = Awareness(cfg, self.state, self.presence, self.camps,
                            lambda text, key=None, priority=3, group=None: self.said.append(text))
        me = (4000, 7000)
        self.aw.on_frame(self.frame({"bJUNGLE": (4500, 7400)}, me=me, bars=[Bar(500, 300, 100, 0.2)]), 400)
        self.assertTrue(any(s.startswith("Cuidado! LeeSin") for s in self.said))
        # Uma leitura só não basta.
        self.assertFalse(any("pouca vida" in s for s in self.said))
        self.aw.on_frame(self.frame({}, me=me), 400.25)                        # frame sem leitura da tela
        self.aw.on_frame(self.frame({}, me=me, bars=[Bar(503, 298, 101, 0.2)]), 400.5)
        self.assertTrue(any("pouca vida" in s for s in self.said))

    def test_low_ally_needs_same_bar(self):
        from jgassist.vision.healthbars import Bar
        cfg = copy.deepcopy(CFG)
        cfg["vision"]["alerts"]["ally_health"] = True
        self.aw = Awareness(cfg, self.state, self.presence, self.camps,
                            lambda text, key=None, priority=3, group=None: self.said.append(text))
        # Coisas diferentes piscando em lugares diferentes não viram aviso.
        for i, t in enumerate((400, 400.5, 401, 401.5)):
            self.aw.on_frame(self.frame({}, bars=[Bar(100 + i * 300, 300, 100, 0.2)]), t)
        self.aw.on_frame(self.frame({}, bars=[]), 402)
        self.aw.on_frame(self.frame({}, bars=[Bar(500, 300, 100, 0.2)]), 402.5)
        self.assertFalse(any("pouca vida" in s for s in self.said))


if __name__ == "__main__":
    unittest.main()
