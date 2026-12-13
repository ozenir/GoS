"""Motores de fala (texto para voz).

No Windows a ordem é:
1. SAPI direto pelo pywin32 (win32com);
2. SAPI direto pelo comtypes;
3. PowerShell com System.Speech (mais lento, mas não depende de bibliotecas Python);
4. pyttsx3.

O pyttsx3 sozinho costuma ficar mudo no Windows quando roda fora da thread principal,
por isso ele ficou por último. Os motores SAPI enxergam também as vozes instaladas em
Configurações → Hora e idioma → Fala (vozes "OneCore", como a Maria pt-BR).
Cada motor tem o mesmo jeito de usar: voices(), apply(...) e speak(texto).
"""

import subprocess
import sys

ONECORE = r"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices"


def sapi_rate(rate_wpm: float) -> int:
    """Palavras por minuto (120 a 320) para a escala do Windows (-10 a 10)."""
    return int(max(-10, min(10, round((float(rate_wpm) - 200) / 20))))


def pick_voice(voices, wanted, hints):
    """Escolhe a voz: a salva no config, senão a primeira que casa com as dicas (pt-BR)."""
    ids = [v[0] for v in voices]
    if wanted and wanted in ids:
        return wanted
    for hint in [h.lower() for h in hints or []]:
        for vid, name in voices:
            if hint in f"{vid} {name}".lower():
                return vid
    return None


class SapiBackend:
    """SAPI.SpVoice pelo COM (win32com ou comtypes)."""

    def __init__(self, via: str):
        self.via = via
        self.name = f"Windows SAPI ({via})"
        if via == "win32com":
            import pythoncom
            import win32com.client
            pythoncom.CoInitialize()
            self._create = win32com.client.Dispatch
        else:
            import comtypes
            import comtypes.client
            comtypes.CoInitialize()
            self._create = comtypes.client.CreateObject
        self.voice = self._create("SAPI.SpVoice")
        self.tokens = {}
        self._collect(self.voice.GetVoices())
        try:
            cat = self._create("SAPI.SpObjectTokenCategory")
            cat.SetId(ONECORE, False)
            self._collect(cat.EnumerateTokens())
        except Exception:
            pass   # Windows sem vozes OneCore: fica só com as vozes SAPI
        self.current = None

    def _collect(self, tokens):
        for i in range(tokens.Count):
            tok = tokens.Item(i)
            try:
                desc = tok.GetDescription()
            except Exception:
                desc = tok.Id.rsplit("\\", 1)[-1]
            if tok.Id not in self.tokens:
                self.tokens[tok.Id] = (desc, tok)

    def voices(self):
        return [(vid, desc) for vid, (desc, _) in self.tokens.items()]

    def apply(self, rate, volume, voice_id):
        self.voice.Rate = sapi_rate(rate)
        self.voice.Volume = int(max(0, min(100, round(float(volume) * 100))))
        if voice_id and voice_id in self.tokens and voice_id != self.current:
            try:
                self.voice.Voice = self.tokens[voice_id][1]
                self.current = voice_id
            except Exception as exc:
                print(f"[voz] não consegui usar a voz {self.tokens[voice_id][0]}: {exc}")

    def current_name(self):
        if self.current in self.tokens:
            return self.tokens[self.current][0]
        try:
            return self.voice.Voice.GetDescription()
        except Exception:
            return "voz padrão do Windows"

    def speak(self, text):
        self.voice.Speak(text, 0)   # 0 = espera terminar de falar


class PowerShellBackend:
    """System.Speech pelo PowerShell: um processo por fala (meio segundo a mais)."""

    name = "Windows PowerShell"

    def __init__(self):
        self.flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        out = self._run("Add-Type -AssemblyName System.Speech; "
                        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                        "$s.GetInstalledVoices() | Where-Object { $_.Enabled } | "
                        "ForEach-Object { $_.VoiceInfo.Name }", timeout=20)
        self._voices = [line.strip() for line in out.splitlines() if line.strip()]
        self.rate, self.volume, self.current = 0, 100, None

    def _run(self, script, text="", timeout=60):
        head = "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; " \
               "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; "
        proc = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", head + script],
                              input=text.encode("utf-8"), capture_output=True, timeout=timeout,
                              creationflags=self.flags)
        if proc.returncode != 0:
            raise RuntimeError(proc.stderr.decode("utf-8", "replace").strip()[:300] or "PowerShell falhou")
        return proc.stdout.decode("utf-8", "replace")

    def voices(self):
        return [(n, n) for n in self._voices]

    def apply(self, rate, volume, voice_id):
        self.rate = sapi_rate(rate)
        self.volume = int(max(0, min(100, round(float(volume) * 100))))
        if voice_id in self._voices:
            self.current = voice_id

    def current_name(self):
        return self.current or "voz padrão do Windows"

    def speak(self, text):
        select = ""
        if self.current:
            select = "try { $s.SelectVoice('" + self.current.replace("'", "''") + "') } catch {}; "
        self._run("Add-Type -AssemblyName System.Speech; "
                  "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                  f"$s.Rate = {self.rate}; $s.Volume = {self.volume}; {select}"
                  "$s.SetOutputToDefaultAudioDevice(); $s.Speak([Console]::In.ReadToEnd())", text)


class Pyttsx3Backend:
    name = "pyttsx3"

    def __init__(self):
        import pyttsx3
        self.engine = pyttsx3.init()
        self._voices = [(v.id, v.name) for v in self.engine.getProperty("voices")]
        self.current = None

    def voices(self):
        return list(self._voices)

    def apply(self, rate, volume, voice_id):
        self.engine.setProperty("rate", int(rate))
        self.engine.setProperty("volume", float(volume))
        if voice_id and voice_id != self.current:
            self.engine.setProperty("voice", voice_id)
            self.current = voice_id

    def current_name(self):
        return dict(self._voices).get(self.current, "voz padrão")

    def speak(self, text):
        self.engine.say(text)
        self.engine.runAndWait()


def candidates():
    """Construtores dos motores, do melhor para o pior, para este sistema."""
    if sys.platform == "win32":
        return [("SAPI (pywin32)", lambda: SapiBackend("win32com")),
                ("SAPI (comtypes)", lambda: SapiBackend("comtypes")),
                ("PowerShell", PowerShellBackend),
                ("pyttsx3", Pyttsx3Backend)]
    return [("pyttsx3", Pyttsx3Backend)]
