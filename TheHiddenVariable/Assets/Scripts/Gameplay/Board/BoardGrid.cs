using System;

namespace HiddenVariable.Gameplay
{
    public enum TerrainType : byte
    {
        Void = 0,   // fora do tabuleiro / abismo: nada entra
        Floor = 1,  // piso
        Wall = 2,   // parede / célula bloqueada
    }

    /// <summary>Terreno estático da fase (o que não se move). Peças e mecanismos ficam em <see cref="WorldState"/>.</summary>
    public sealed class BoardGrid
    {
        public int Width { get; }
        public int Height { get; }
        private readonly TerrainType[] _cells;

        public BoardGrid(int width, int height)
        {
            if (width <= 0 || height <= 0) throw new ArgumentException("Dimensões do tabuleiro inválidas.");
            Width = width;
            Height = height;
            _cells = new TerrainType[width * height];
        }

        public bool IsInside(GridPos p) => p.x >= 0 && p.y >= 0 && p.x < Width && p.y < Height;

        public TerrainType this[GridPos p]
        {
            get => IsInside(p) ? _cells[p.y * Width + p.x] : TerrainType.Void;
            set { if (IsInside(p)) _cells[p.y * Width + p.x] = value; }
        }

        public bool IsFloor(GridPos p) => this[p] == TerrainType.Floor;

        public BoardGrid Clone()
        {
            var b = new BoardGrid(Width, Height);
            Array.Copy(_cells, b._cells, _cells.Length);
            return b;
        }

        public static char ToChar(TerrainType t) => t == TerrainType.Wall ? '#' : t == TerrainType.Floor ? '.' : ' ';
    }
}
