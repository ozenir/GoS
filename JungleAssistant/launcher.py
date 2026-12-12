"""Abre o assistente e, antes, verifica se há versão nova no GitHub.

Quando existe uma versão nova, mostra o que mudou e pergunta se quer atualizar.
A atualização mantém seus arquivos: config.json, models/, cache/ e .venv/.
Só usa a biblioteca padrão do Python (funciona mesmo se as dependências quebrarem).
"""

import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
KEEP = {"config.json", "models", "cache", ".venv", "update.json"}


def read(path, default=""):
    try:
        with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
            return fh.read().strip()
    except OSError:
        return default


def version_tuple(text: str):
    parts = []
    for p in text.strip().split("."):
        try:
            parts.append(int(p))
        except ValueError:
            parts.append(0)
    return tuple(parts)


def fetch(url: str, timeout: float = 6.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "assistente-jungle-updater"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def remote_info(cfg):
    """(branch, versão remota, changelog) ou None se estiver sem internet."""
    for branch in (cfg["branch"], cfg.get("fallback_branch")):
        if not branch:
            continue
        base = f"https://raw.githubusercontent.com/{cfg['repo']}/{branch}/{cfg['subdir']}"
        try:
            version = fetch(f"{base}/VERSION").decode("utf-8").strip()
        except (urllib.error.URLError, OSError):
            continue
        try:
            changelog = fetch(f"{base}/CHANGELOG.md").decode("utf-8")
        except (urllib.error.URLError, OSError):
            changelog = ""
        return branch, version, changelog
    return None


def changes_since(changelog: str, local: str) -> str:
    """Trechos do CHANGELOG das versões mais novas que a sua."""
    out, keep = [], False
    for line in changelog.splitlines():
        if line.startswith("## "):
            ver = line[3:].split(" ")[0].strip("[]v")
            keep = version_tuple(ver) > version_tuple(local)
        if keep:
            out.append(line)
    return "\n".join(out).strip()


def apply_update(cfg, branch: str):
    url = f"https://codeload.github.com/{cfg['repo']}/zip/refs/heads/{branch}"
    print("Baixando a nova versão...")
    data = fetch(url, timeout=60)
    marker = f"/{cfg['subdir']}/"
    with zipfile.ZipFile(io.BytesIO(data)) as zf, tempfile.TemporaryDirectory() as tmp:
        names = [n for n in zf.namelist() if marker in n]
        if not names:
            raise RuntimeError("pasta do assistente não encontrada no pacote")
        prefix = names[0][: names[0].index(marker) + len(marker)]
        for name in names:
            rel = name[len(prefix):]
            if not rel or name.endswith("/"):
                continue
            target = os.path.join(tmp, *rel.split("/"))
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with zf.open(name) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
        old_reqs = read("requirements.txt")
        for entry in os.listdir(tmp):
            if entry in KEEP and os.path.exists(os.path.join(ROOT, entry)):
                continue
            src, dst = os.path.join(tmp, entry), os.path.join(ROOT, entry)
            if os.path.isdir(src):
                shutil.copytree(src, dst, dirs_exist_ok=True)
            else:
                shutil.copy2(src, dst)
    if read("requirements.txt") != old_reqs:
        print("Atualizando bibliotecas...")
        subprocess.call([sys.executable, "-m", "pip", "install", "-q", "-r", os.path.join(ROOT, "requirements.txt")])
    print(f"Atualizado para a versão {read('VERSION')}.")


def check_updates():
    try:
        cfg = json.loads(read("update.json", "{}"))
    except ValueError:
        return
    if not cfg.get("repo"):
        return
    local = read("VERSION", "0")
    print(f"Assistente de Jungle v{local}. Procurando atualizações...")
    info = remote_info(cfg)
    if info is None:
        print("Sem conexão com o GitHub; abrindo a versão atual.")
        return
    branch, remote, changelog = info
    if version_tuple(remote) <= version_tuple(local):
        print("Você já está na versão mais nova.")
        return
    print(f"\n*** Nova versão disponível: {remote} (você tem {local}) ***")
    notes = changes_since(changelog, local)
    if notes:
        print(notes + "\n")
    answer = input("Atualizar agora? [S/n] ").strip().lower()
    if answer in ("", "s", "sim", "y", "yes"):
        try:
            apply_update(cfg, branch)
        except Exception as exc:
            print(f"Não consegui atualizar ({exc}). Abrindo a versão atual.")
            return
        # Reabre o launcher já atualizado.
        sys.exit(subprocess.call([sys.executable, os.path.join(ROOT, "launcher.py"), "--sem-atualizar",
                                  *sys.argv[1:]]))


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    args = [a for a in sys.argv[1:] if a != "--sem-atualizar"]
    if "--sem-atualizar" not in sys.argv:
        check_updates()
    os.chdir(ROOT)
    code = subprocess.call([sys.executable, "-m", "jgassist", *args])
    if code != 0:
        input("\nO assistente fechou com erro. Pressione Enter para sair.")
    sys.exit(code)


if __name__ == "__main__":
    main()
