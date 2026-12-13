"""Ponto de entrada: python -m jgassist [opções]

Sem opções abre a janela (interface gráfica). Com --console roda só no terminal.
"""

import argparse
import os
import sys
import threading

from .config import load_config

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv=None):
    ap = argparse.ArgumentParser(description="Assistente de voz para jungle no League of Legends.")
    ap.add_argument("--config", default=os.path.join(ROOT, "config.json"))
    ap.add_argument("--url", help="URL da Live Client Data API (ex.: a do simulador)")
    ap.add_argument("--console", action="store_true", help="sem janela, só no terminal")
    ap.add_argument("--no-mic", action="store_true", help="não usa microfone, só comandos digitados")
    ap.add_argument("--no-tts", action="store_true", help="não fala, só escreve")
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

    from .controller import Controller
    controller = Controller(cfg, args.config, ROOT, use_mic=not args.no_mic, use_vision=not args.no_vision)

    if not args.console:
        try:
            from .gui import run_gui
        except ImportError as exc:  # sem tkinter
            print(f"Interface gráfica indisponível ({exc}); usando o terminal.")
        else:
            try:
                run_gui(controller, ROOT)
            except Exception:
                _report_crash()
                raise
            return

    def read_stdin():
        for line in sys.stdin:
            line = line.strip()
            if line.lower() in ("sair", "quit", "exit"):
                controller.stop()
                break
            if line:
                controller.assistant.submit(line)

    threading.Thread(target=read_stdin, daemon=True).start()
    print("Assistente de jungle iniciado. Digite comandos aqui ou fale (veja o README). 'sair' encerra.")
    try:
        controller.start(background=False)
    except KeyboardInterrupt:
        pass
    controller.stop()
    print("Até a próxima!")


def _report_crash():
    """Sem terminal (pythonw) o erro sumiria: grava em cache/erro.log e mostra uma janela."""
    import traceback
    path = os.path.join(ROOT, "cache", "erro.log")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "a", encoding="utf-8") as fh:
        traceback.print_exc(file=fh)
    try:
        from tkinter import messagebox
        messagebox.showerror("Assistente de Jungle", f"O assistente fechou com erro.\nDetalhes em:\n{path}")
    except Exception:
        pass


if __name__ == "__main__":
    main()
