using System;

namespace ParkourIso
{
    /// <summary>
    /// Eventos globais simples, para que sistemas diferentes (jogador, puzzles, HUD)
    /// conversem sem depender diretamente uns dos outros.
    /// </summary>
    public static class GameEvents
    {
        /// <summary>Jogador pediu para reiniciar a sala (volta ao checkpoint e reseta os blocos).</summary>
        public static event Action LevelReset;

        /// <summary>Texto para o HUD mostrar (mensagem, duração em segundos).</summary>
        public static event Action<string, float> MessageShown;

        /// <summary>O jogador chegou ao objetivo da fase.</summary>
        public static event Action LevelCompleted;

        public static void RequestLevelReset() => LevelReset?.Invoke();
        public static void ShowMessage(string text, float duration = 3f) => MessageShown?.Invoke(text, duration);
        public static void CompleteLevel() => LevelCompleted?.Invoke();
    }
}
