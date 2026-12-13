"""Formatação de tempo em português."""


def clock(seconds: float) -> str:
    seconds = max(0, int(seconds))
    return f"{seconds // 60}:{seconds % 60:02d}"


def duration_pt(seconds: float) -> str:
    """Tempo falado: '40 segundos', '1 minuto e 20', '3 minutos'."""
    seconds = max(0, int(round(seconds)))
    if seconds < 60:
        # Arredonda para múltiplos de 5 acima de 20 s: soa mais natural na voz.
        if seconds >= 20:
            seconds = 5 * round(seconds / 5)
        if seconds >= 60:
            return "1 minuto"
        return f"{seconds} segundo" + ("" if seconds == 1 else "s")
    minutes, rest = divmod(seconds, 60)
    rest = 10 * round(rest / 10)
    if rest == 60:
        minutes, rest = minutes + 1, 0
    unit = "minuto" if minutes == 1 else "minutos"
    if rest == 0:
        return f"{minutes} {unit}"
    return f"{minutes} {unit} e {rest}"


def cap(text: str) -> str:
    """Primeira letra maiúscula sem mexer no resto (nomes de campeões)."""
    return text[:1].upper() + text[1:] if text else text
