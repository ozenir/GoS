"""Lembrete para olhar o minimapa.

Quanto olhar: jogadores de alto elo olham o minimapa a cada 3 a 5 segundos, e sempre
depois de cada abate de tropa, de cada campo e antes de entrar numa luta. O lembrete
treina esse hábito: um bip curto (ou a voz dizendo "mapa") no intervalo escolhido,
mais frequente quando falta pouco para um objetivo nascer.
Isso não lê nada da tela nem do jogo além do tempo de partida: é permitido no
modo competitivo.
"""

import io
import math
import struct
import sys
import threading
import wave

PRESETS = {"treino": 5, "normal": 10, "leve": 20}


def tone_wav(freq: float = 1180.0, ms: int = 70, volume: float = 0.35, rate: int = 22050) -> bytes:
    """Bip curto e suave (com entrada e saída em rampa para não estalar)."""
    n = int(rate * ms / 1000)
    fade = max(1, n // 5)
    frames = bytearray()
    for i in range(n):
        env = min(1.0, i / fade, (n - i) / fade)
        sample = int(32767 * volume * env * math.sin(2 * math.pi * freq * i / rate))
        frames += struct.pack("<h", sample)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(bytes(frames))
    return buf.getvalue()


def play_beep(volume: float = 0.35):
    def work():
        try:
            if sys.platform == "win32":
                import winsound
                winsound.PlaySound(tone_wav(volume=volume), winsound.SND_MEMORY | winsound.SND_NODEFAULT)
            else:
                sys.stdout.write("\a")
                sys.stdout.flush()
        except Exception as exc:          # sem placa de som etc.: não derruba o assistente
            print(f"[mapa] bip falhou: {exc}")
    threading.Thread(target=work, daemon=True).start()


class MapReminder:
    def __init__(self, cfg: dict, say=None, beep=play_beep):
        self.cfg = cfg.setdefault("map_reminder", {})
        self.say = say
        self.beep = beep
        self.last = None
        self.count = 0

    def interval(self, objective_soon: bool = False) -> float:
        base = float(self.cfg.get("interval", 10))
        if objective_soon and self.cfg.get("faster_near_objectives", True):
            base = max(4.0, base / 2)
        return max(3.0, base)

    def tick(self, now: float, dead: bool = False, objective_soon: bool = False) -> bool:
        """Chamado várias vezes por segundo. True quando lembrou."""
        if not self.cfg.get("enabled", True):
            return False
        if now < float(self.cfg.get("start_at", 90)) or dead:
            self.last = now
            return False
        if self.last is None:
            self.last = now
            return False
        if now - self.last < self.interval(objective_soon):
            return False
        self.last = now
        self.count += 1
        mode = self.cfg.get("mode", "bip")
        if mode == "voz" and self.say:
            self.say("Mapa.")
        elif self.beep:
            self.beep(float(self.cfg.get("volume", 0.35)))
        return True
