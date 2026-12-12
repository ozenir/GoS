"""Cliente da Live Client Data API (oficial da Riot, roda em 127.0.0.1:2999 durante a partida)."""

import json
import ssl
import urllib.error
import urllib.request


class LiveClient:
    def __init__(self, url: str, timeout: float = 1.5):
        self.url = url
        self.timeout = timeout
        # O cliente do jogo usa um certificado autoassinado da Riot só em localhost.
        self._ctx = ssl.create_default_context()
        self._ctx.check_hostname = False
        self._ctx.verify_mode = ssl.CERT_NONE

    def fetch(self) -> dict | None:
        """Retorna os dados da partida ou None se não houver partida em andamento."""
        try:
            kwargs = {"timeout": self.timeout}
            if self.url.startswith("https"):
                kwargs["context"] = self._ctx
            with urllib.request.urlopen(self.url, **kwargs) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, OSError, ValueError):
            return None
        if not isinstance(data, dict) or "allPlayers" not in data:
            return None  # carregando a partida
        return data
