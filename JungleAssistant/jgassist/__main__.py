"""Ponto de entrada: python -m jgassist [opções]"""

import argparse
import os
import sys
import threading

from .app import Assistant
from .commands import vocabulary
from .config import load_config
from .live_client import LiveClient
from .voice import Speaker, VoiceListener

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv=None):
    ap = argparse.ArgumentParser(description="Assistente de voz para jungle no League of Legends.")
    ap.add_argument("--config", default=os.path.join(ROOT, "config.json"))
    ap.add_argument("--url", help="URL da Live Client Data API (ex.: a do simulador)")
    ap.add_argument("--no-mic", action="store_true", help="não usa microfone, só comandos digitados")
    ap.add_argument("--no-tts", action="store_true", help="não fala, só escreve no console")
    ap.add_argument("--no-vision", action="store_true", help="não lê o minimapa/tela")
    args = ap.parse_args(argv)

    try:  # console do Windows com acentos e emojis
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

    cfg = load_config(args.config)
    if args.url:
        cfg["live_client_url"] = args.url
    if args.no_tts:
        cfg["tts"]["enabled"] = False
    model_path = cfg["voice"]["vosk_model_path"]
    if not os.path.isabs(model_path):
        cfg["voice"]["vosk_model_path"] = os.path.join(ROOT, model_path)

    speaker = Speaker(cfg["tts"], min_gap=cfg["alerts"]["min_gap_same_alert"])
    assistant = Assistant(cfg, LiveClient(cfg["live_client_url"]), speaker)

    if cfg["vision"]["enabled"] and not args.no_vision:
        from .vision.service import VisionService
        service = VisionService(cfg["vision"], os.path.join(ROOT, "cache"), assistant.vision_frames)
        if service.start():
            assistant.attach_vision(service)

    if cfg["voice"]["enabled"] and not args.no_mic:
        VoiceListener(cfg["voice"], assistant.submit, vocabulary()).start()

    def read_stdin():
        for line in sys.stdin:
            line = line.strip()
            if line.lower() in ("sair", "quit", "exit"):
                assistant.running = False
                break
            if line:
                assistant.submit(line)

    threading.Thread(target=read_stdin, daemon=True).start()
    print("Assistente de jungle iniciado. Digite comandos aqui ou fale (veja o README). 'sair' encerra.")
    try:
        assistant.run()
    except KeyboardInterrupt:
        pass
    print("Até a próxima!")


if __name__ == "__main__":
    main()
