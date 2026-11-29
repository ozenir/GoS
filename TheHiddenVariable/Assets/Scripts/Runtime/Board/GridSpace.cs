using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Conversão grade ↔ mundo 3D. A grade usa Y para baixo (linhas do layout);
    /// no mundo, X → direita e Z → "para cima" na tela. O tabuleiro é centralizado na origem.
    /// </summary>
    public sealed class GridSpace
    {
        public readonly int Width;
        public readonly int Height;
        public readonly float CellSize;

        public GridSpace(int width, int height, float cellSize)
        {
            Width = width; Height = height; CellSize = cellSize;
        }

        public Vector3 ToWorld(GridPos p, float y = 0f) =>
            new Vector3((p.x - (Width - 1) * 0.5f) * CellSize, y, ((Height - 1) * 0.5f - p.y) * CellSize);

        public GridPos ToGrid(Vector3 world) =>
            new GridPos(Mathf.RoundToInt(world.x / CellSize + (Width - 1) * 0.5f), Mathf.RoundToInt((Height - 1) * 0.5f - world.z / CellSize));

        public Vector3 DirectionToWorld(Direction d)
        {
            switch (d)
            {
                case Direction.Up: return Vector3.forward;
                case Direction.Down: return Vector3.back;
                case Direction.Left: return Vector3.left;
                default: return Vector3.right;
            }
        }

        public Bounds WorldBounds => new Bounds(Vector3.zero, new Vector3(Width * CellSize, 1f, Height * CellSize));

        /// <summary>Raio da tela até o plano do tabuleiro (y = 0).</summary>
        public bool TryPick(Camera cam, Vector2 screenPos, out GridPos cell)
        {
            cell = default;
            if (cam == null) return false;
            var ray = cam.ScreenPointToRay(screenPos);
            var plane = new Plane(Vector3.up, Vector3.zero);
            if (!plane.Raycast(ray, out float dist)) return false;
            cell = ToGrid(ray.GetPoint(dist));
            return cell.x >= 0 && cell.y >= 0 && cell.x < Width && cell.y < Height;
        }
    }
}
