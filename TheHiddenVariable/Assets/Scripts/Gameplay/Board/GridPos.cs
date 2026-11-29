using System;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Coordenada de célula. Convenção do projeto: X cresce para a direita, Y cresce para BAIXO
    /// (igual às linhas de texto do layout da fase: a linha 0 é a do topo da tela).
    /// </summary>
    [Serializable]
    public struct GridPos : IEquatable<GridPos>
    {
        public int x;
        public int y;

        public GridPos(int x, int y) { this.x = x; this.y = y; }

        public static readonly GridPos Zero = new GridPos(0, 0);

        public GridPos Step(Direction d) => this + d.ToOffset();

        public static GridPos operator +(GridPos a, GridPos b) => new GridPos(a.x + b.x, a.y + b.y);
        public static GridPos operator -(GridPos a, GridPos b) => new GridPos(a.x - b.x, a.y - b.y);
        public static bool operator ==(GridPos a, GridPos b) => a.x == b.x && a.y == b.y;
        public static bool operator !=(GridPos a, GridPos b) => !(a == b);

        public int ManhattanDistance(GridPos other) => Math.Abs(x - other.x) + Math.Abs(y - other.y);

        public bool Equals(GridPos other) => this == other;
        public override bool Equals(object obj) => obj is GridPos p && p == this;
        public override int GetHashCode() { unchecked { return (x * 73856093) ^ (y * 19349663); } }
        public override string ToString() => "(" + x + "," + y + ")";
    }

    public enum Direction { Up = 0, Right = 1, Down = 2, Left = 3 }

    public static class DirectionExtensions
    {
        public static GridPos ToOffset(this Direction d)
        {
            switch (d)
            {
                case Direction.Up: return new GridPos(0, -1);
                case Direction.Right: return new GridPos(1, 0);
                case Direction.Down: return new GridPos(0, 1);
                default: return new GridPos(-1, 0);
            }
        }

        public static Direction Opposite(this Direction d) => (Direction)(((int)d + 2) % 4);

        public static bool TryParse(string text, out Direction d)
        {
            d = Direction.Down;
            switch ((text ?? string.Empty).Trim().ToUpperInvariant())
            {
                case "U": case "UP": case "N": d = Direction.Up; return true;
                case "R": case "RIGHT": case "E": d = Direction.Right; return true;
                case "D": case "DOWN": case "S": d = Direction.Down; return true;
                case "L": case "LEFT": case "W": d = Direction.Left; return true;
                default: return false;
            }
        }
    }
}
