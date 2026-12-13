"""Simulador da Live Client Data API para testar sem abrir o jogo.

    python -m jgassist.mock_server --speed 10
    python -m jgassist --url http://127.0.0.1:2999/liveclientdata/allgamedata --no-mic

O roteiro fica em scenarios/demo.json: jogadores, abates, mortes e objetivos.
"""

import argparse
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SPELL_RAW = {
    "flash": "SummonerFlash", "smite": "SummonerSmite", "ignite": "SummonerDot",
    "teleport": "SummonerTeleport", "heal": "SummonerHeal", "barrier": "SummonerBarrier",
    "exhaust": "SummonerExhaust", "ghost": "SummonerHaste", "cleanse": "SummonerBoost",
}


class Simulation:
    def __init__(self, scenario: dict, speed: float, start: float):
        self.sc = scenario
        self.speed = speed
        self.start = start
        self.t0 = time.monotonic()

    def game_time(self) -> float:
        return self.start + (time.monotonic() - self.t0) * self.speed

    def snapshot(self) -> dict:
        now = self.game_time()
        players = []
        for p in self.sc["players"]:
            dead_until = 0.0
            for d in self.sc.get("deaths", []):
                if d["name"] == p["name"] and d["t"] <= now < d["t"] + d["duration"]:
                    dead_until = d["t"] + d["duration"]
            spells = {}
            for i, s in enumerate(p["spells"]):
                raw = SPELL_RAW[s]
                spells["summonerSpellOne" if i == 0 else "summonerSpellTwo"] = {
                    "displayName": s.capitalize(),
                    "rawDisplayName": f"GeneratedTip_SummonerSpell_{raw}_DisplayName",
                }
            players.append({
                "championName": p["champion"],
                "rawChampionName": f"game_character_displayname_{p['champion']}",
                "riotId": f"{p['name']}#BR1",
                "riotIdGameName": p["name"],
                "summonerName": f"{p['name']}#BR1",
                "team": p["team"],
                "position": p.get("position", ""),
                "level": min(18, 1 + int(now // 75)),
                "isDead": dead_until > 0,
                "respawnTimer": round(dead_until - now, 2) if dead_until else 0.0,
                "isBot": False,
                "items": [{"itemID": i} for i in p.get("items", [])],
                "scores": {"kills": 0, "deaths": 0, "assists": 0, "creepScore": int(now // 10), "wardScore": 0},
                "summonerSpells": spells,
            })
        events = [dict(e, EventID=i, EventTime=e["t"]) for i, e in
                  enumerate(sorted(self.sc.get("events", []), key=lambda e: e["t"])) if e["t"] <= now]
        for e in events:
            e.pop("t", None)
        me = self.sc["me"]
        return {
            "activePlayer": {"riotId": f"{me}#BR1", "riotIdGameName": me, "summonerName": f"{me}#BR1",
                             "currentGold": 500 + (now * 3) % 900,
                             "championStats": {"currentHealth": 900, "maxHealth": 1200}},
            "allPlayers": players,
            "events": {"Events": events},
            "gameData": {"gameMode": "CLASSIC", "gameTime": now, "mapName": "Map11", "mapNumber": 11},
        }


def serve(scenario_path: str, port: int, speed: float, start: float):
    with open(scenario_path, encoding="utf-8") as fh:
        scenario = json.load(fh)
    sim = Simulation(scenario, speed, start)

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if not self.path.startswith("/liveclientdata/allgamedata"):
                self.send_response(404)
                self.end_headers()
                return
            body = json.dumps(sim.snapshot()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Simulador em http://127.0.0.1:{port}/liveclientdata/allgamedata (velocidade {speed}x)")
    server.serve_forever()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--scenario", default=os.path.join(ROOT, "scenarios", "demo.json"))
    ap.add_argument("--port", type=int, default=2999)
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--start", type=float, default=0.0, help="tempo de jogo inicial em segundos")
    args = ap.parse_args()
    serve(args.scenario, args.port, args.speed, args.start)


if __name__ == "__main__":
    main()
