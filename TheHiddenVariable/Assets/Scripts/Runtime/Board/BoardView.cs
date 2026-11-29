using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Constrói o terreno (piso xadrez, paredes chanfradas e marcações de zonas) a partir do BoardGrid.</summary>
    public sealed class BoardView : MonoBehaviour
    {
        public GridSpace Space { get; private set; }
        private VisualTheme _theme;
        private Transform _tiles;
        private Transform _zones;

        public void Build(WorldState world, VisualTheme theme)
        {
            _theme = theme;
            var b = world.Board;
            Space = new GridSpace(b.Width, b.Height, theme.cellSize);
            if (_tiles != null) Destroy(_tiles.gameObject);
            _tiles = new GameObject("Tiles").transform;
            _tiles.SetParent(transform, false);

            float size = theme.cellSize;
            for (int y = 0; y < b.Height; y++)
            for (int x = 0; x < b.Width; x++)
            {
                var p = new GridPos(x, y);
                var t = b[p];
                if (t == TerrainType.Void) continue;
                var pos = Space.ToWorld(p);
                if (t == TerrainType.Floor)
                {
                    var color = (x + y) % 2 == 0 ? theme.floorA : theme.floorB;
                    var tile = Shapes.Box("Floor " + p, _tiles, pos + Vector3.down * 0.1f, new Vector3(size - theme.tileGap, 0.2f, size - theme.tileGap), theme.GetMaterial(color));
                    tile.isStatic = true;
                }
                else
                {
                    float h = theme.wallHeight;
                    var wall = Shapes.Box("Wall " + p, _tiles, pos + Vector3.up * (h * 0.5f - 0.2f), new Vector3(size * 0.96f, h, size * 0.96f), theme.GetMaterial(theme.wall));
                    // Aresta superior luminosa (leitura clara do limite do tabuleiro).
                    Shapes.Box("Edge", wall.transform, new Vector3(0f, 0.5f, 0f), new Vector3(0.92f, 0.02f, 0.92f), theme.GetMaterial(theme.wallEdge * 0.6f, 0.6f), local: true);
                    wall.isStatic = true;
                }
            }

            BuildZones(world);
        }

        /// <summary>Destaca no chão as células dos mecanismos (pratos, zonas de agrupamento, entradas/saídas).</summary>
        public void BuildZones(WorldState world)
        {
            if (_zones != null) Destroy(_zones.gameObject);
            _zones = new GameObject("Zones").transform;
            _zones.SetParent(transform, false);

            foreach (var e in world.Entities.Values)
            {
                switch (e.Mechanism)
                {
                    case BalanceState b:
                        foreach (var c in b.LeftPan) Marker(c, _theme.validation * 0.55f, "LeftPan");
                        foreach (var c in b.RightPan) Marker(c, _theme.validation * 0.55f, "RightPan");
                        break;
                    case GrouperState g:
                        foreach (var c in g.Zone) Marker(c, _theme.transform * 0.6f, "GroupZone");
                        break;
                    case DividerState d:
                        Marker(d.Input, _theme.multiplier * 0.6f, "DividerIn");
                        foreach (var c in d.Outputs) Marker(c, _theme.multiplier * 0.35f, "DividerOut");
                        break;
                    case MultiplierState m:
                        Marker(m.Input, _theme.multiplier * 0.6f, "MultiplierIn");
                        Marker(m.Output, _theme.multiplier * 0.35f, "MultiplierOut");
                        break;
                }
            }
        }

        private void Marker(GridPos c, Color color, string name)
        {
            var pos = Space.ToWorld(c, 0.005f);
            Shapes.Box(name + " " + c, _zones, pos, new Vector3(_theme.cellSize * 0.86f, 0.01f, _theme.cellSize * 0.86f), _theme.GetMaterial(color, 0.8f));
        }
    }
}
