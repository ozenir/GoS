using UnityEngine;

namespace ParkourIso
{
    /// <summary>Cores dos elementos de puzzle. Blocos só ativam placas da mesma cor (ou placas "Qualquer").</summary>
    public enum PuzzleColor { Qualquer, Rosa, Laranja, Ciano, Verde }

    /// <summary>
    /// Paleta neon do jogo. Cada cor tem um significado, para o jogador "ler" a fase pela cor:
    ///   Ciano   = dá para escalar/agarrar ou é seguro de usar (beiradas, plataformas móveis, cristais)
    ///   Amarelo = atenção, exige uma ação de parkour (deslizar por baixo)
    ///   Violeta = barreira de energia (portões)
    ///   Rosa / Laranja / Verde = pares de puzzle (bloco + placa da mesma cor)
    /// </summary>
    public static class NeonPalette
    {
        public static readonly Color Ciano = new Color(0.15f, 0.9f, 1f);
        public static readonly Color Rosa = new Color(1f, 0.22f, 0.7f);
        public static readonly Color Laranja = new Color(1f, 0.5f, 0.08f);
        public static readonly Color Verde = new Color(0.35f, 1f, 0.35f);
        public static readonly Color Amarelo = new Color(1f, 0.85f, 0.2f);
        public static readonly Color Violeta = new Color(0.7f, 0.3f, 1f);
        public static readonly Color Branco = new Color(0.9f, 0.88f, 1f);
        public static readonly Color Ouro = new Color(1f, 0.8f, 0.3f);

        public static Color ToColor(this PuzzleColor c)
        {
            switch (c)
            {
                case PuzzleColor.Rosa: return Rosa;
                case PuzzleColor.Laranja: return Laranja;
                case PuzzleColor.Ciano: return Ciano;
                case PuzzleColor.Verde: return Verde;
                default: return Branco;
            }
        }
    }
}
