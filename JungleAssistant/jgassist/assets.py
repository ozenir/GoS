"""Imagens do jogo (ícones de itens e campeões) do Data Dragon, com cache em disco.

Os pedidos nunca travam a tela: se a imagem ainda não está no disco, ela entra numa
fila de download e o painel desenha um marcador no lugar até ela chegar
(`version` aumenta a cada imagem nova, para o painel se redesenhar).
"""

import os
import queue
import threading
import urllib.request

DDRAGON = "https://ddragon.leagueoflegends.com"


def _get(url: str, timeout: float = 10.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "jungle-assistant"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


class Assets:
    def __init__(self, cache_dir: str | None, gamedata=None, fetch=_get):
        self.cache_dir = cache_dir
        self.gamedata = gamedata
        self._fetch = fetch
        self.version = 0
        self._mem: dict = {}
        self._pending: set = set()
        self._failed: set = set()
        self._q: "queue.Queue" = queue.Queue()
        self._lock = threading.Lock()
        self._worker = None

    # ------------------------------------------------------------------
    def item(self, item_id):
        return self._image("item", str(int(item_id))) if item_id else None

    def champion(self, champ_id: str):
        return self._image("champion", champ_id) if champ_id else None

    def _paths(self, kind: str, key: str) -> list[str]:
        if not self.cache_dir:
            return []
        paths = [os.path.join(self.cache_dir, "img", kind, f"{key}.png")]
        if kind == "champion":
            paths.append(os.path.join(self.cache_dir, "icons", f"{key}.png"))  # baixados pela visão
        return paths

    def _image(self, kind: str, key: str):
        k = (kind, key)
        with self._lock:
            if k in self._mem:
                return self._mem[k]
        for path in self._paths(kind, key):
            if os.path.exists(path):
                img = _load(path)
                if img is not None:
                    with self._lock:
                        self._mem[k] = img
                    return img
        with self._lock:
            if k in self._pending or k in self._failed or not self.cache_dir:
                return None
            self._pending.add(k)
        self._q.put(k)
        self._start()
        return None

    def _ddragon_version(self) -> str | None:
        v = getattr(self.gamedata, "version", None)
        if v:
            return v
        path = os.path.join(self.cache_dir or "", "ddragon_version.txt")
        try:
            with open(path, encoding="utf-8") as fh:
                return fh.read().strip() or None
        except OSError:
            pass
        try:
            import json
            return json.loads(self._fetch(f"{DDRAGON}/api/versions.json"))[0]
        except Exception:
            return None

    def _start(self):
        if self._worker is None or not self._worker.is_alive():
            self._worker = threading.Thread(target=self._run, daemon=True)
            self._worker.start()

    def _run(self):
        while True:
            try:
                kind, key = self._q.get(timeout=5)
            except queue.Empty:
                return
            ok = False
            version = self._ddragon_version()
            if version:
                try:
                    data = self._fetch(f"{DDRAGON}/cdn/{version}/img/{kind}/{key}.png")
                    path = self._paths(kind, key)[0]
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as fh:
                        fh.write(data)
                    img = _load(path)
                    if img is not None:
                        with self._lock:
                            self._mem[(kind, key)] = img
                        ok = True
                except Exception:
                    ok = False
            with self._lock:
                self._pending.discard((kind, key))
                if ok:
                    self.version += 1
                else:
                    self._failed.add((kind, key))


def _load(path: str):
    try:
        from PIL import Image
        with Image.open(path) as im:
            return im.convert("RGBA")
    except Exception:
        return None
