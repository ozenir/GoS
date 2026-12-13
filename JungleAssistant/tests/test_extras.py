"""Elo, dicas de build, economia e lembrete de mapa (sem internet, com dados falsos)."""

import json
import os
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "tests"))

from jgassist.builds import analyze  # noqa: E402
from jgassist.config import load_config  # noqa: E402
from jgassist.ddragon import StaticData  # noqa: E402
from jgassist.economy import Economy  # noqa: E402
from jgassist.mapcheck import MapReminder, tone_wav  # noqa: E402
from jgassist.rank import Rank, RankService, _from_command_line, rank_from_score  # noqa: E402
from jgassist.state import GameState, Player  # noqa: E402

CHAMPS = {
    "Shaco": (35, ["Assassin"], {"attack": 8, "defense": 4, "magic": 6}),
    "LeeSin": (64, ["Fighter", "Assassin"], {"attack": 8, "defense": 5, "magic": 3}),
    "Soraka": (16, ["Support", "Mage"], {"attack": 2, "defense": 5, "magic": 7}),
    "Aatrox": (266, ["Fighter", "Tank"], {"attack": 8, "defense": 4, "magic": 3}),
    "Malphite": (54, ["Tank", "Fighter"], {"attack": 5, "defense": 9, "magic": 7}),
    "Ornn": (516, ["Tank"], {"attack": 5, "defense": 9, "magic": 3}),
    "Zed": (238, ["Assassin"], {"attack": 9, "defense": 2, "magic": 1}),
    "Jinx": (222, ["Marksman"], {"attack": 9, "defense": 2, "magic": 4}),
    "Lux": (99, ["Mage", "Support"], {"attack": 2, "defense": 4, "magic": 9}),
}
ITEMS = {
    "1055": {"name": "Lâmina de Doran", "gold": {"total": 450}, "tags": ["Lane"], "into": []},
    "1036": {"name": "Espada Longa", "gold": {"total": 350}, "tags": ["Damage"], "into": ["3071"]},
    "3133": {"name": "Martelo de Guerra de Caulfield", "gold": {"total": 1100}, "into": ["3071"], "depth": 2},
    "3071": {"name": "Cutelo Negro", "gold": {"total": 3000}, "depth": 3, "tags": ["Damage"]},
    "3047": {"name": "Botas Galvanizadas de Aço", "gold": {"total": 1200}, "tags": ["Boots", "Armor"], "depth": 2},
    "3033": {"name": "Lembrete Mortal", "gold": {"total": 3000}, "depth": 3},
    "3123": {"name": "Chamado do Carrasco", "gold": {"total": 800}, "into": ["3033"], "depth": 2},
    "3036": {"name": "Lembranças do Lorde Dominik", "gold": {"total": 3000}, "depth": 3},
    "3364": {"name": "Lente do Oráculo", "gold": {"total": 0}, "tags": ["Trinket", "Vision"]},
    "2055": {"name": "Sentinela de Controle", "gold": {"total": 75}, "tags": ["Consumable", "Vision"]},
    "3111": {"name": "Botas de Mercúrio", "gold": {"total": 1250}, "tags": ["Boots"], "depth": 2},
    "3156": {"name": "Mandíbula de Malmortius", "gold": {"total": 3100}, "depth": 3},
    "3140": {"name": "Faixa de Mercúrio", "gold": {"total": 1300}, "into": ["3139"], "depth": 2},
    "3139": {"name": "Cimitarra Mercurial", "gold": {"total": 3200}, "depth": 3},
    "6695": {"name": "Presa da Serpente", "gold": {"total": 2500}, "depth": 3},
    # 6609 (Serra-Cadeia) "saiu do jogo": não pode aparecer nas dicas.
}


def fake_data() -> StaticData:
    d = StaticData(None)
    d.set_champions({"data": {cid: {"key": str(k), "name": cid, "tags": tags, "info": info}
                              for cid, (k, tags, info) in CHAMPS.items()}})
    d.set_items({"data": ITEMS})
    d.ready = True
    return d


def player(champ, team="CHAOS", pos="JUNGLE", items=()):
    return Player(name=champ.lower(), champion=champ, team=team, champion_id=champ, position=pos,
                  items=list(items))


def state_with(me, enemies, allies=(), gold=0.0):
    s = GameState()
    s.players = [me, *allies, *enemies]
    s.me = me
    s.my_team = me.team
    s.enemy_team = "CHAOS" if me.team == "ORDER" else "ORDER"
    s.my_gold = gold
    return s


class StaticDataTests(unittest.TestCase):
    def test_load_from_fetch_and_cache(self):
        calls = []

        def fetch(url):
            calls.append(url)
            if url.endswith("versions.json"):
                return json.dumps(["99.1.1"]).encode()
            if url.endswith("champion.json"):
                return json.dumps({"data": {"Zed": {"key": "238", "name": "Zed", "tags": ["Assassin"],
                                                    "info": {"attack": 9}}}}).encode()
            return json.dumps({"data": ITEMS}).encode()

        tmp = tempfile.mkdtemp()
        d = StaticData(tmp, fetch=fetch)
        self.assertTrue(d.load())
        self.assertIn("pt_BR/champion.json", calls[1])
        self.assertEqual(d.by_key[238]["id"], "Zed")
        self.assertTrue(d.is_legendary(3071))
        self.assertFalse(d.is_legendary(3047))      # bota
        self.assertFalse(d.is_legendary(3133))      # componente
        self.assertFalse(d.is_legendary(1055))      # inicial

        def offline(url):
            raise OSError("sem rede")
        d2 = StaticData(tmp, fetch=offline)
        self.assertTrue(d2.load())                  # usa o cache
        self.assertEqual(d2.item_name(3071), "Cutelo Negro")


class EconomyTests(unittest.TestCase):
    def setUp(self):
        self.cfg = load_config(None)
        self.data = fake_data()

    def test_first_item_good_and_late(self):
        me = player("Shaco", team="ORDER", items=[1036])
        st = state_with(me, [player("LeeSin")])
        eco = Economy(self.cfg, self.data)
        eco.cfg["gpm_alert"] = False
        self.assertEqual(eco.update(st, 300), [])
        me.items = [3071, 3047]
        msgs = eco.update(st, 9 * 60 + 42)
        self.assertEqual(msgs, ["Primeiro item, Cutelo Negro, fechado aos 9:42: bom."])
        me.items = [3071, 3036]
        self.assertEqual(eco.update(st, 20 * 60)[:1], [])  # só o primeiro conta (relatório de ouro vem depois)

        eco2 = Economy(self.cfg, self.data)
        eco2.cfg["gpm_alert"] = False
        me.items = [1036]
        eco2.update(st, 300)
        me.items = [3071]
        text = eco2.update(st, 13 * 60)[0]
        self.assertIn("atrasado", text)
        self.assertIn("O bom é até 10:30", text)

    def test_late_join_does_not_grade(self):
        me = player("Shaco", team="ORDER", items=[3071])
        eco = Economy(self.cfg, self.data)
        self.assertFalse(any("Primeiro item" in m for m in eco.update(state_with(me, []), 900)))
        self.assertIn("não sei o tempo", eco.first_item_text())

    def test_gpm_grades_and_compare(self):
        # 10 min: Cutelo (3000) + botas (1200) + 600 no bolso - 500 iniciais = 4300 -> 430/min.
        me = player("Shaco", team="ORDER", items=[3071, 3047])
        rival = player("LeeSin", items=[3133])
        st = state_with(me, [rival], gold=600)
        eco = Economy(self.cfg, self.data)
        msgs = eco.update(st, 600)
        gpm = [m for m in msgs if m.startswith("Ouro por minuto")]
        self.assertEqual(gpm, ["Ouro por minuto: 430, excelente. 3100 de ouro em itens a mais que o LeeSin."])
        self.assertEqual(eco.update(st, 700), [])           # só a cada 5 minutos
        st.my_gold = 0
        me.items = [3047]
        self.assertIn("baixo", eco.gpm_text(st, 600))        # 700/10 = 70
        self.assertIn("Ouro/min", eco.overlay_line(st, 600))


class BuildTests(unittest.TestCase):
    def test_antiheal_tanks_and_removed_items(self):
        me = player("Shaco", team="ORDER")
        enemies = [player("Soraka", pos="UTILITY"), player("Aatrox", pos="TOP"), player("Malphite", pos="MIDDLE"),
                   player("Ornn", pos="JUNGLE"), player("Jinx", pos="BOTTOM")]
        tips = analyze(enemies, me, fake_data())
        kinds = [t.situation for t in tips]
        self.assertEqual(kinds[0], "antiheal")
        self.assertIn("tanks", kinds)
        anti = tips[0]
        self.assertEqual(anti.reason, ["Soraka", "Aatrox"])
        self.assertNotIn("Serra-Cadeia Quimpunk", anti.items)    # saiu do jogo
        self.assertEqual(anti.items[0], "Lembrete Mortal")
        self.assertEqual(anti.line(), "Anticura: Lembrete Mortal / Chamado do Carrasco (Soraka, Aatrox)")
        self.assertEqual(anti.spoken(), "anticura, por causa de Soraka e Aatrox")

    def test_magic_heavy_and_stealth(self):
        me = player("Shaco", team="ORDER")
        enemies = [player("Lux", pos="MIDDLE"), player("Soraka", pos="UTILITY"), player("Malphite", pos="TOP"),
                   player("Shaco", pos="JUNGLE")]
        kinds = [t.situation for t in analyze(enemies, me, fake_data(), limit=9)]
        self.assertIn("magic_heavy", kinds)
        self.assertIn("stealth", kinds)

    def test_nothing_special(self):
        me = player("Shaco", team="ORDER")
        self.assertEqual(analyze([player("Zed", pos="MIDDLE")], me, fake_data()), [])


class RankTests(unittest.TestCase):
    def lcu(self, ranks):
        def get(path):
            if path == "/lol-gameflow/v1/session":
                return {"gameData": {"queue": {"type": "RANKED_SOLO_5x5"},
                                     "teamOne": [{"championId": 35, "puuid": "p-shaco"},
                                                 {"championId": 99, "puuid": "p-lux"}],
                                     "teamTwo": [{"championId": 238, "puuid": "p-zed"},
                                                 {"championId": 64, "puuid": "p-lee"},
                                                 {"championId": 16, "puuid": "p-soraka"}]}}
            puuid = path.rsplit("/", 1)[-1]
            return {"queueMap": {"RANKED_SOLO_5x5": ranks.get(puuid, {"tier": "NONE"})}}
        return get

    def test_lcu_highest_enemy_and_averages(self):
        ranks = {
            "p-shaco": {"tier": "PLATINUM", "division": "II", "leaguePoints": 50, "wins": 50, "losses": 50},
            "p-lux": {"tier": "GOLD", "division": "I", "leaguePoints": 10, "wins": 10, "losses": 12},
            "p-zed": {"tier": "DIAMOND", "division": "II", "leaguePoints": 45, "wins": 70, "losses": 30},
            "p-lee": {"tier": "PLATINUM", "division": "I", "leaguePoints": 0, "wins": 30, "losses": 30},
        }
        st = state_with(player("Shaco", team="ORDER"),
                        [player("Zed", pos="MIDDLE"), player("LeeSin"), player("Soraka", pos="UTILITY")],
                        [player("Lux", team="ORDER", pos="MIDDLE")])
        svc = RankService(load_config(None), fake_data(), lcu_get=self.lcu(ranks))
        self.assertTrue(svc.lookup(st))
        text = svc.summary("ORDER", "CHAOS")
        self.assertTrue(text.startswith("Maior elo inimigo: mid Zed, Diamante 2, 70% de vitórias em 100 jogos."),
                        text)
        self.assertIn("Vitórias muito altas: Zed", text)
        self.assertIn("Jungler LeeSin: Platina 1.", text)
        self.assertIn("Média deles: Esmeralda 2; a nossa: Platina 4.", text)  # Soraka sem elo não entra
        self.assertEqual(svc.overlay_lines("CHAOS")[0], "Zed (mid): Diamante 2 · 70% em 100")

    def test_lcu_missing_reports_status(self):
        svc = RankService(load_config(None), fake_data())
        svc.cfg = {"league_dir": tempfile.mkdtemp()}
        import jgassist.rank as rank_mod
        old = rank_mod.discover_lcu
        rank_mod.discover_lcu = lambda dirs=(): None
        try:
            self.assertFalse(svc.lookup(state_with(player("Shaco", team="ORDER"), [player("Zed")])))
        finally:
            rank_mod.discover_lcu = old
        self.assertIn("cliente do LoL não encontrado", svc.status)
        self.assertIn("indisponível", svc.summary("ORDER", "CHAOS"))

    def test_scores_and_command_line(self):
        self.assertGreater(Rank("MASTER", "I", 10).score, Rank("DIAMOND", "I", 99).score)
        self.assertEqual(Rank("DIAMOND", "I", 99).text(), "Diamante 1")
        self.assertEqual(Rank("CHALLENGER", "I", 1200).text(), "Desafiante, 1200 PdL")
        self.assertEqual(rank_from_score(Rank("GOLD", "III", 50).score), "Ouro 3")
        port, token, folder = _from_command_line(
            '"C:/Riot Games/League of Legends/LeagueClientUx.exe" "--riotclient-auth-token=x" '
            '"--app-port=51234" "--remoting-auth-token=AbC-12_x" "--install-directory=C:\\Riot Games\\LoL"')
        self.assertEqual((port, token, folder), (51234, "AbC-12_x", "C:\\Riot Games\\LoL"))

    def test_riot_api_fallback(self):
        class FakeApi:
            def rank(self, name, tag):
                return Rank("EMERALD", "III", 20, 5, 5) if name == "zed" else None

        me = player("Shaco", team="ORDER")
        zed = player("Zed", pos="MIDDLE")
        zed.riot_id = "zed#BR1"
        svc = RankService(load_config(None), fake_data(), lcu_get=None, riot_api=FakeApi())
        import jgassist.rank as rank_mod
        old = rank_mod.discover_lcu
        rank_mod.discover_lcu = lambda dirs=(): None
        try:
            self.assertTrue(svc.lookup(state_with(me, [zed])))
        finally:
            rank_mod.discover_lcu = old
        self.assertEqual(svc.source, "API da Riot")
        self.assertIn("Esmeralda 3", svc.summary("ORDER", "CHAOS"))


class OverlayDrawingTests(unittest.TestCase):
    def test_structured_data_for_icons(self):
        me = player("Shaco", team="ORDER")
        enemies = [player("Soraka", pos="UTILITY"), player("Aatrox", pos="TOP"), player("Zed", pos="MIDDLE")]
        tip = analyze(enemies, me, fake_data())[0].as_dict()
        self.assertEqual(tip["items"][0], {"id": 3033, "name": "Lembrete Mortal", "cost": 3000})
        self.assertEqual(tip["reason"][0], {"id": "Soraka", "name": "Soraka"})

        eco = Economy(load_config(None), fake_data())
        st = state_with(player("Shaco", team="ORDER", items=[1036]), [player("LeeSin")], gold=600)
        eco.update(st, 300)
        st.me.items = [3071, 3047]
        eco.update(st, 600)
        info = eco.overlay_info(st, 600)
        self.assertEqual((info["gpm"], info["grade_text"]), (430, "excelente"))
        self.assertEqual(info["first_item"]["id"], 3071)
        self.assertEqual(info["first_item"]["time"], "10:00")
        self.assertIn("+4200 em itens vs LeeSin", info["compare"])

    def test_rank_rows_sorted_with_unranked_last(self):
        from jgassist.rank import PlayerRank
        svc = RankService(load_config(None))
        svc.players = [PlayerRank("Lux", "UTILITY", "CHAOS", None, "Lux"),
                       PlayerRank("Zed", "MIDDLE", "CHAOS", Rank("DIAMOND", "II", 45, 7, 3), "Zed"),
                       PlayerRank("Shaco", "JUNGLE", "ORDER", Rank("GOLD", "I", 0, 1, 1), "Shaco")]
        rows, avg = svc.overlay_rows("CHAOS", "ORDER")
        self.assertEqual([r["champion"] for r in rows], ["Zed", "Lux"])
        self.assertEqual((rows[0]["tier"], rows[0]["text"], rows[0]["role"]), ("DIAMOND", "Diamante 2", "mid"))
        self.assertIsNone(rows[1]["tier"])
        self.assertEqual(avg, "média Diamante 2 · nós Ouro 1")

    def test_render_with_and_without_icons(self):
        from PIL import Image
        from jgassist.assets import Assets
        from jgassist.overlay_render import KEY, PREVIEW, has_content, rank_badge, render, trim
        img = render(PREVIEW, None, 1.0)                      # sem ícones: marcadores
        self.assertEqual(img.size[0], 300)
        self.assertGreater(img.size[1], 300)
        self.assertEqual(img.getpixel((0, 0))[:3], KEY)       # canto transparente
        self.assertNotEqual(img.getpixel((150, img.size[1] // 2))[:3], KEY)
        self.assertEqual(render(PREVIEW, None, 1.5).size[0], 450)
        cfg = {"max_builds": 1, "show_rank": False}
        self.assertEqual(len(trim(PREVIEW, cfg)["builds"]), 1)
        self.assertTrue(has_content({"rank": PREVIEW["rank"]}, {}))
        self.assertFalse(has_content({"rank": PREVIEW["rank"]}, {"show_rank": False}))
        self.assertEqual(rank_badge("DIAMOND", 40).size, (40, 40))

        # Ícones baixados do Data Dragon e guardados no disco.
        tmp = tempfile.mkdtemp()
        icon = Image.new("RGBA", (64, 64), (200, 30, 30, 255))
        import io
        buf = io.BytesIO()
        icon.save(buf, "PNG")
        urls = []

        def fetch(url):
            urls.append(url)
            return buf.getvalue()
        data = fake_data()
        data.version = "99.1.1"
        a = Assets(tmp, data, fetch=fetch)
        self.assertIsNone(a.item(3071))                       # primeiro pedido: vai baixar
        for _ in range(100):
            if a.version:
                break
            import time
            time.sleep(0.02)
        self.assertEqual(a.version, 1)
        self.assertEqual(urls, ["https://ddragon.leagueoflegends.com/cdn/99.1.1/img/item/3071.png"])
        self.assertIsNotNone(a.item(3071))
        self.assertTrue(os.path.exists(os.path.join(tmp, "img", "item", "3071.png")))
        img = render(PREVIEW, a, 1.0)
        self.assertGreater(img.size[1], 300)


class MapReminderTests(unittest.TestCase):
    def test_interval_dead_and_objectives(self):
        beeps, said = [], []
        cfg = {"map_reminder": {"enabled": True, "interval": 10, "start_at": 90, "mode": "bip"}}
        r = MapReminder(cfg, say=said.append, beep=lambda vol: beeps.append(vol))
        for t in range(0, 120):
            r.tick(float(t))
        self.assertEqual(len(beeps), 3)               # 99, 109 e 119 (começa aos 90)
        r.tick(125, dead=True)
        r.tick(140, dead=True)
        self.assertEqual(len(beeps), 3)               # morto: não lembra
        for t in range(141, 161):
            r.tick(float(t), objective_soon=True)     # metade do intervalo: 145, 150, 155, 160
        self.assertEqual(len(beeps), 7)
        cfg["map_reminder"]["mode"] = "voz"
        r.tick(200)
        self.assertEqual(said, ["Mapa."])
        cfg["map_reminder"]["enabled"] = False
        self.assertFalse(r.tick(300))

    def test_tone_is_valid_wav(self):
        data = tone_wav()
        self.assertTrue(data.startswith(b"RIFF") and b"WAVE" in data[:16])


class AssistantExtrasTests(unittest.TestCase):
    def test_queries_and_overlay(self):
        from test_assistant import assistant_at
        a, sp = assistant_at(700)
        a.gamedata = fake_data()
        a.economy.data = a.gamedata
        a.ranks.busy = False
        a.tick()
        a.handle_text("ouro")
        self.assertTrue(any(s.startswith("Ouro por minuto") for s in sp.said), sp.said)
        a.handle_text("build")
        self.assertTrue(any(s.startswith("Builds:") or s.startswith("Sem dicas") for s in sp.said))
        a.handle_text("elo")
        self.assertTrue(any("elo" in s.lower() or "Elo" in s for s in sp.said[-1:]), sp.said[-1:])
        data = a.overlay_data()
        self.assertEqual(set(data), {"clock", "builds", "rank", "rank_avg", "economy", "jungler"})
        self.assertEqual(data["jungler"]["champion_id"], "LeeSin")
        self.assertFalse(data["jungler"]["text"].startswith("LeeSin"))
        for tip in data["builds"]:
            self.assertTrue(all(isinstance(it["id"], int) for it in tip["items"]))


if __name__ == "__main__":
    unittest.main()
