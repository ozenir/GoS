"""Dados públicos do jogo (Data Dragon da Riot): campeões e itens em português.

Usado pela economia (preço dos itens, item lendário), pelas dicas de build (tipo de
dano e classe dos campeões inimigos) e pelo elo (id numérico do campeão).
Tudo fica guardado em cache/ddragon para funcionar sem internet depois da 1ª vez.
"""

import glob
import json
import os
import threading
import urllib.request

DDRAGON = "https://ddragon.leagueoflegends.com"

# Itens que não contam como "primeiro item" (botas, iniciais, consumíveis, sentinelas).
_SKIP_TAGS = {"Boots", "Consumable", "Trinket", "Jungle", "Lane", "GoldPer", "Vision"}


def _get(url: str, timeout: float = 15.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "jungle-assistant"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


class StaticData:
    def __init__(self, cache_dir: str | None, lang: str = "pt_BR", fetch=_get):
        self.cache_dir = os.path.join(cache_dir, "ddragon") if cache_dir else None
        self.lang = lang
        self._fetch = fetch
        self.version: str | None = None
        self.items: dict[int, dict] = {}
        self.champions: dict[str, dict] = {}      # id ("MonkeyKing") -> dados
        self.by_key: dict[int, dict] = {}         # chave numérica (62) -> dados
        self.ready = False
        self.error = ""

    # ------------------------------------------------------------------
    def load_async(self):
        threading.Thread(target=self.load, daemon=True).start()

    def load(self) -> bool:
        try:
            self.version = json.loads(self._fetch(f"{DDRAGON}/api/versions.json"))[0]
        except Exception as exc:
            self.error = f"sem internet ({exc.__class__.__name__})"
        champs = self._json("champion")
        items = self._json("item")
        if champs:
            self.set_champions(champs)
        if items:
            self.set_items(items)
        self.ready = bool(champs and items)
        if not self.ready and not self.error:
            self.error = "dados do jogo indisponíveis"
        return self.ready

    def _json(self, name: str) -> dict | None:
        if self.version:
            path = self._cache_path(self.version, name)
            if path and os.path.exists(path):
                return _read(path)
            try:
                data = json.loads(self._fetch(f"{DDRAGON}/cdn/{self.version}/data/{self.lang}/{name}.json"))
                if path:
                    os.makedirs(self.cache_dir, exist_ok=True)
                    with open(path, "w", encoding="utf-8") as fh:
                        json.dump(data, fh, ensure_ascii=False)
                return data
            except Exception as exc:
                self.error = f"não baixei {name}.json ({exc.__class__.__name__})"
        # Sem internet: usa o cache mais novo.
        if self.cache_dir:
            files = sorted(glob.glob(os.path.join(self.cache_dir, f"*_{self.lang}_{name}.json")),
                           key=os.path.getmtime)
            if files:
                return _read(files[-1])
        return None

    def _cache_path(self, version: str, name: str) -> str | None:
        if not self.cache_dir:
            return None
        return os.path.join(self.cache_dir, f"{version}_{self.lang}_{name}.json")

    # ------------------------------------------------------------------
    def set_champions(self, data: dict):
        self.champions = {}
        self.by_key = {}
        for cid, c in (data.get("data") or {}).items():
            info = {"id": cid, "key": int(c.get("key", 0) or 0), "name": c.get("name", cid),
                    "tags": list(c.get("tags") or []), "info": dict(c.get("info") or {})}
            self.champions[cid] = info
            self.by_key[info["key"]] = info

    def set_items(self, data: dict):
        self.items = {}
        for iid, it in (data.get("data") or {}).items():
            try:
                key = int(iid)
            except ValueError:
                continue
            gold = it.get("gold") or {}
            self.items[key] = {
                "name": it.get("name", iid),
                "total": int(gold.get("total", 0) or 0),
                "purchasable": bool(gold.get("purchasable", True)),
                "into": list(it.get("into") or []),
                "from": list(it.get("from") or []),
                "tags": set(it.get("tags") or []),
                "depth": int(it.get("depth", 1) or 1),
                "sr": bool((it.get("maps") or {}).get("11", True)),
                "in_store": it.get("inStore", True) is not False,
            }

    # ------------------------------------------------------------------
    def champion(self, champ_id: str = "", name: str = "") -> dict | None:
        if champ_id and champ_id in self.champions:
            return self.champions[champ_id]
        low = (champ_id or name or "").lower().replace(" ", "").replace("'", "").replace(".", "")
        for c in self.champions.values():
            if c["id"].lower() == low or c["name"].lower().replace(" ", "").replace("'", "") == low:
                return c
        return None

    def item_name(self, item_id: int, fallback: str = "") -> str:
        it = self.items.get(int(item_id))
        return it["name"] if it else fallback

    def item_available(self, item_id: int) -> bool:
        """O item existe no patch atual e dá para comprar na Summoner's Rift."""
        if not self.items:
            return True        # sem dados: confia na lista interna
        it = self.items.get(int(item_id))
        return bool(it and it["purchasable"] and it["sr"] and it["in_store"])

    def item_cost(self, item_id: int) -> int:
        it = self.items.get(int(item_id))
        return it["total"] if it else 0

    def is_legendary(self, item_id: int) -> bool:
        """Item completo (não vira outro), caro, e que não é bota/inicial/consumível."""
        it = self.items.get(int(item_id))
        if not it or it["tags"] & _SKIP_TAGS:
            return False
        return not it["into"] and it["total"] >= 2000 and it["depth"] >= 2


def _read(path: str) -> dict | None:
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None
