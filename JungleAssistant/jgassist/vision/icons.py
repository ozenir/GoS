"""Baixa e guarda os ícones dos campeões (Data Dragon, servidor público da Riot)."""

import json
import os
import urllib.request

DDRAGON = "https://ddragon.leagueoflegends.com"


def _get(url: str, timeout: float = 10.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "jungle-assistant"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def latest_version(cache_dir: str) -> str | None:
    path = os.path.join(cache_dir, "ddragon_version.txt")
    try:
        versions = json.loads(_get(f"{DDRAGON}/api/versions.json"))
        version = versions[0]
        os.makedirs(cache_dir, exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(version)
        return version
    except Exception:
        if os.path.exists(path):
            with open(path, encoding="utf-8") as fh:
                return fh.read().strip()
        return None


def icon_path(cache_dir: str, champion_id: str) -> str | None:
    """Caminho local do ícone; baixa se ainda não tiver. None se não conseguir."""
    folder = os.path.join(cache_dir, "icons")
    path = os.path.join(folder, f"{champion_id}.png")
    if os.path.exists(path):
        return path
    version = latest_version(cache_dir)
    if not version:
        return None
    try:
        data = _get(f"{DDRAGON}/cdn/{version}/img/champion/{champion_id}.png")
    except Exception:
        return None
    os.makedirs(folder, exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(data)
    return path
