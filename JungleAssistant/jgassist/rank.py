"""Elo dos jogadores da partida.

Fonte 1 (padrão, sem configurar nada): a API local do cliente do LoL (LCU), a mesma
que o cliente usa para mostrar o elo no perfil. Só lê dados públicos de ranqueada.
Fonte 2 (opcional): a API oficial da Riot com uma chave sua (developer.riotgames.com),
pelo Riot ID de cada jogador que a Live Client Data API informa.

Mostrar o elo dos jogadores é o que apps aprovados como Porofessor e OP.GG fazem.
"""

import base64
import json
import os
import re
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass

from .data import ROLE_PT

TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND",
         "MASTER", "GRANDMASTER", "CHALLENGER"]
TIER_PT = {"IRON": "Ferro", "BRONZE": "Bronze", "SILVER": "Prata", "GOLD": "Ouro", "PLATINUM": "Platina",
           "EMERALD": "Esmeralda", "DIAMOND": "Diamante", "MASTER": "Mestre", "GRANDMASTER": "Grão-Mestre",
           "CHALLENGER": "Desafiante"}
DIVISION = {"IV": 4, "III": 3, "II": 2, "I": 1}
APEX = {"MASTER", "GRANDMASTER", "CHALLENGER"}
QUEUES = ("RANKED_SOLO_5x5", "RANKED_FLEX_SR")
QUEUE_PT = {"RANKED_SOLO_5x5": "solo/duo", "RANKED_FLEX_SR": "flex"}

_CTX = ssl.create_default_context()
_CTX.check_hostname = False
_CTX.verify_mode = ssl.CERT_NONE      # certificado autoassinado da Riot, só em 127.0.0.1


@dataclass
class Rank:
    tier: str
    division: str = ""
    lp: int = 0
    wins: int = 0
    losses: int = 0
    queue: str = "RANKED_SOLO_5x5"

    @property
    def score(self) -> float:
        """Número para comparar: Ferro 4 = 0 ... Diamante 1 = 27,99; Mestre+ = 28 + PdL/400."""
        t = TIERS.index(self.tier)
        if self.tier in APEX:
            return 28 + min(self.lp, 2000) / 400
        return t * 4 + (4 - DIVISION.get(self.division, 4)) + min(self.lp, 99) / 100

    @property
    def games(self) -> int:
        return self.wins + self.losses

    @property
    def winrate(self) -> float | None:
        return self.wins / self.games if self.games else None

    def text(self, with_lp: bool = False) -> str:
        name = TIER_PT.get(self.tier, self.tier.title())
        if self.tier not in APEX:
            name += f" {DIVISION.get(self.division, 4)}"
        if with_lp or self.tier in APEX:
            name += f", {self.lp} PdL"
        return name

    def record_text(self) -> str:
        wr = self.winrate
        if wr is None:
            return ""
        return f"{int(round(wr * 100))}% de vitórias em {self.games} jogos"


def rank_from_score(score: float) -> str:
    if score >= 28:
        return "Mestre ou mais"
    t = int(score // 4)
    div = 4 - int(score - t * 4)
    return f"{TIER_PT[TIERS[t]]} {div}"


def parse_rank(entry: dict, queue: str) -> Rank | None:
    tier = (entry.get("tier") or "").upper()
    if tier not in TIERS:
        return None
    return Rank(tier, (entry.get("division") or entry.get("rank") or "").upper(),
                int(entry.get("leaguePoints", 0) or 0), int(entry.get("wins", 0) or 0),
                int(entry.get("losses", 0) or 0), queue)


@dataclass
class PlayerRank:
    champion: str
    position: str
    team: str
    rank: Rank | None
    champion_id: str = ""


# ----------------------------------------------------------------------
# Cliente do LoL (LCU)
# ----------------------------------------------------------------------
LOCKFILE_DIRS = [r"C:\Riot Games\League of Legends", r"D:\Riot Games\League of Legends",
                 r"C:\Program Files\Riot Games\League of Legends", r"E:\Riot Games\League of Legends"]


def _from_command_line(text: str):
    port = re.search(r"--app-port=(\d+)", text or "")
    token = re.search(r"--remoting-auth-token=([\w\-]+)", text or "")
    install = re.search(r'--install-directory=([^"]+?)(?:"|\s--|$)', text or "")
    return (int(port.group(1)) if port else None, token.group(1) if token else None,
            install.group(1).strip() if install else None)


def _read_lockfile(folder: str):
    try:
        with open(os.path.join(folder, "lockfile"), encoding="utf-8") as fh:
            parts = fh.read().strip().split(":")
        return int(parts[2]), parts[3]
    except (OSError, IndexError, ValueError):
        return None


def discover_lcu(extra_dirs=()) -> tuple[int, str] | None:
    """Porta e senha da API local do cliente (muda a cada vez que o cliente abre)."""
    if sys.platform == "win32":
        try:
            out = subprocess.run(
                ["powershell", "-NoProfile", "-Command",
                 "Get-CimInstance Win32_Process -Filter \"Name='LeagueClientUx.exe'\" | "
                 "Select-Object -ExpandProperty CommandLine"],
                capture_output=True, text=True, timeout=10,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)).stdout
            port, token, install = _from_command_line(out)
            if port and token:
                return port, token
            if install:
                found = _read_lockfile(install)
                if found:
                    return found
        except (OSError, subprocess.SubprocessError):
            pass
    for folder in list(extra_dirs) + LOCKFILE_DIRS:
        if folder:
            found = _read_lockfile(folder)
            if found:
                return found
    return None


class LcuClient:
    def __init__(self, port: int, token: str, timeout: float = 4.0):
        self.base = f"https://127.0.0.1:{port}"
        auth = base64.b64encode(f"riot:{token}".encode()).decode()
        self.headers = {"Authorization": f"Basic {auth}", "Accept": "application/json"}
        self.timeout = timeout

    def get(self, path: str):
        req = urllib.request.Request(self.base + path, headers=self.headers)
        with urllib.request.urlopen(req, timeout=self.timeout, context=_CTX) as resp:
            return json.loads(resp.read().decode("utf-8"))


def ranks_from_lcu(get, state, data) -> dict[str, Rank | None]:
    """Nome do jogador (como no GameState) -> elo. `get(path)` faz o GET no LCU."""
    session = get("/lol-gameflow/v1/session") or {}
    game = session.get("gameData") or {}
    queue_type = (game.get("queue") or {}).get("type", "")
    entries = list(game.get("teamOne") or []) + list(game.get("teamTwo") or [])
    out: dict[str, Rank | None] = {}
    for p in state.players:
        c = data.champion(p.champion_id, p.champion) if data else None
        key = c["key"] if c else None
        entry = None
        for e in entries:
            names = {str(e.get(k, "")).lower() for k in ("summonerName", "gameName", "riotIdGameName")}
            if (key and int(e.get("championId", 0) or 0) == key) or p.name.lower() in names:
                entry = e
                break
        puuid = (entry or {}).get("puuid")
        if not puuid:
            continue
        try:
            stats = get(f"/lol-ranked/v1/ranked-stats/{puuid}") or {}
        except Exception:
            continue
        qmap = stats.get("queueMap") or {}
        order = ([queue_type] if queue_type in QUEUES else []) + [q for q in QUEUES if q != queue_type]
        out[p.name] = next((r for q in order if (r := parse_rank(qmap.get(q) or {}, q))), None)
    return out


# ----------------------------------------------------------------------
# API oficial da Riot (chave opcional)
# ----------------------------------------------------------------------
class RiotApi:
    def __init__(self, key: str, platform: str = "br1", region: str = "americas", timeout: float = 6.0):
        self.key = key
        self.platform = platform
        self.region = region
        self.timeout = timeout

    def _get(self, url: str):
        req = urllib.request.Request(url, headers={"X-Riot-Token": self.key, "User-Agent": "jungle-assistant"})
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def rank(self, game_name: str, tag: str) -> Rank | None:
        q = urllib.parse.quote
        acc = self._get(f"https://{self.region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/"
                        f"{q(game_name)}/{q(tag)}")
        entries = self._get(f"https://{self.platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/"
                            f"{acc['puuid']}")
        by_queue = {e.get("queueType"): e for e in entries}
        return next((r for qn in QUEUES if (r := parse_rank(by_queue.get(qn) or {}, qn))), None)


def ranks_from_riot(api: RiotApi, state) -> dict[str, Rank | None]:
    out = {}
    for p in state.players:
        if "#" not in (p.riot_id or ""):
            continue
        name, tag = p.riot_id.split("#", 1)
        try:
            out[p.name] = api.rank(name, tag)
        except urllib.error.HTTPError as exc:
            if exc.code in (401, 403):
                raise RuntimeError("chave da API da Riot inválida ou vencida") from exc
            out[p.name] = None
        except Exception:
            out[p.name] = None
        time.sleep(0.1)
    return out


# ----------------------------------------------------------------------
class RankService:
    """Busca o elo em segundo plano no começo da partida."""

    def __init__(self, cfg: dict, data=None, lcu_get=None, riot_api=None):
        self.cfg = cfg.get("rank", {})
        self.data = data
        self._lcu_get = lcu_get
        self._riot = riot_api
        self.players: list[PlayerRank] = []
        self.status = "aguardando partida"
        self.busy = False
        self.source = ""

    def _riot_client(self):
        if self._riot is not None:
            return self._riot
        key = (self.cfg.get("riot_api_key") or "").strip()
        if not key:
            return None
        return RiotApi(key, self.cfg.get("platform", "br1"), self.cfg.get("region", "americas"))

    def lookup(self, state) -> bool:
        self.busy = True
        self.status = "buscando elo..."
        ranks, errors = {}, []
        try:
            get = self._lcu_get
            if get is None:
                found = discover_lcu([self.cfg.get("league_dir", "")])
                if found:
                    get = LcuClient(*found).get
            if get is not None:
                try:
                    ranks = ranks_from_lcu(get, state, self.data)
                    self.source = "cliente do LoL"
                except Exception as exc:
                    errors.append(f"cliente do LoL: {exc.__class__.__name__}")
            else:
                errors.append("cliente do LoL não encontrado")
            missing = [p for p in state.players if p.name not in ranks]
            api = self._riot_client()
            if missing and api is not None:
                try:
                    more = ranks_from_riot(api, state)
                    for k, v in more.items():
                        ranks.setdefault(k, v)
                    self.source = self.source + " + API da Riot" if self.source else "API da Riot"
                except Exception as exc:
                    errors.append(str(exc))
        finally:
            self.busy = False
        self.players = [PlayerRank(p.champion, p.position, p.team, ranks.get(p.name), p.champion_id)
                        for p in state.players if p.name in ranks]
        if self.players:
            self.status = f"ok ({self.source})"
            return True
        self.status = "indisponível: " + ("; ".join(errors) or "sem dados")
        return False

    def lookup_async(self, state, done=None):
        self.busy = True          # já marca: quem consulta logo depois sabe que está buscando

        def work():
            ok = self.lookup(state)
            if done:
                done(ok)
        threading.Thread(target=work, daemon=True).start()

    # ------------------------------------------------------------------
    def team(self, team: str) -> list[PlayerRank]:
        return [p for p in self.players if p.team == team]

    @staticmethod
    def average(players: list[PlayerRank]) -> float | None:
        scores = [p.rank.score for p in players if p.rank]
        return sum(scores) / len(scores) if scores else None

    def highest(self, team: str) -> PlayerRank | None:
        ranked = [p for p in self.team(team) if p.rank]
        return max(ranked, key=lambda p: p.rank.score) if ranked else None

    def summary(self, my_team: str, enemy_team: str) -> str:
        if not self.players:
            return f"Elo {self.status}."
        top = self.highest(enemy_team)
        if top is None:
            return "Nenhum inimigo tem elo nesta temporada."
        role = ROLE_PT.get(top.position, "")
        text = f"Maior elo inimigo: {role} {top.champion}, {top.rank.text()}".replace("  ", " ")
        rec = top.rank.record_text()
        if rec:
            text += f", {rec}"
        text += "."
        enemy_avg, my_avg = self.average(self.team(enemy_team)), self.average(self.team(my_team))
        if enemy_avg is not None and my_avg is not None:
            text += f" Média deles: {rank_from_score(enemy_avg)}; a nossa: {rank_from_score(my_avg)}."
        hot = [p for p in self.team(enemy_team)
               if p.rank and p.rank.games >= 20 and (p.rank.winrate or 0) >= 0.62 and p is not top]
        if top.rank.games >= 20 and (top.rank.winrate or 0) >= 0.62:
            hot.insert(0, top)
        if hot:
            text += " Vitórias muito altas: " + ", ".join(p.champion for p in hot[:2]) + "."
        jg = next((p for p in self.team(enemy_team) if p.position == "JUNGLE" and p is not top), None)
        if jg and jg.rank:
            text += f" Jungler {jg.champion}: {jg.rank.text()}."
        return text

    def overlay_lines(self, enemy_team: str) -> list[str]:
        ranked = sorted((p for p in self.team(enemy_team) if p.rank), key=lambda p: -p.rank.score)
        lines = []
        for p in ranked[:3]:
            wr = p.rank.winrate
            extra = f" · {int(round(wr * 100))}% em {p.rank.games}" if wr is not None else ""
            lines.append(f"{p.champion} ({ROLE_PT.get(p.position, '')}): {p.rank.text()}{extra}")
        return lines

    def overlay_rows(self, enemy_team: str, my_team: str) -> tuple[list[dict], str]:
        """Linhas do painel desenhado (maior elo primeiro) e o texto das médias."""
        players = self.team(enemy_team)
        if not players:
            return [], ""
        players = sorted(players, key=lambda p: -(p.rank.score if p.rank else -1))
        rows = []
        for p in players:
            r = p.rank
            rows.append({"champion": p.champion, "champion_id": p.champion_id,
                         "role": ROLE_PT.get(p.position, ""), "tier": r.tier if r else None,
                         "text": r.text() if r else "", "wr": r.winrate if r else None,
                         "games": r.games if r else 0})
        enemy_avg, my_avg = self.average(players), self.average(self.team(my_team))
        avg = ""
        if enemy_avg is not None:
            avg = f"média {rank_from_score(enemy_avg)}"
            if my_avg is not None:
                avg += f" · nós {rank_from_score(my_avg)}"
        return rows, avg
