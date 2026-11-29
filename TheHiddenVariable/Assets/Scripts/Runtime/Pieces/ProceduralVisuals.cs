using System.Linq;
using HiddenVariable.Algebra;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Placeholders procedurais para cada tipo de entidade — legíveis sem depender só da cor
    /// (GDD 2.3): núcleo = cubo com losango; unidade = cristal; negativa = cristal com aro;
    /// estrutura = segmentos dentro de moldura violeta; mecanismos = silhuetas próprias.
    /// Substitua por prefabs em <see cref="VisualTheme.prefabs"/> quando a arte final existir.
    /// Partes nomeadas ("Pan_Left", "Beam", "Door", "Glow"…) são animadas pela <see cref="EntityView"/>.
    /// </summary>
    public static class ProceduralVisuals
    {
        public static GameObject Build(Entity e, WorldState w, GridSpace space, VisualTheme t, Transform parent)
        {
            var body = new GameObject("Body");
            body.transform.SetParent(parent, false);
            float s = t.cellSize;
            var color = t.ColorFor(e);

            switch (e.Kind)
            {
                case EntityKind.Player:
                {
                    Shapes.Capsule("Torso", body.transform, new Vector3(0, 0.42f, 0), new Vector3(0.42f, 0.36f, 0.42f) * s, t.GetMaterial(color));
                    Shapes.Box("Visor", body.transform, new Vector3(0, 0.55f, 0.17f), new Vector3(0.28f, 0.1f, 0.1f) * s, t.GetMaterial(Color.white, 1.5f));
                    break;
                }
                case EntityKind.UnknownCore:
                    Core(body.transform, Vector3.zero, s, t, color);
                    break;
                case EntityKind.Unit:
                    Unit(body.transform, Vector3.zero, s, t, e.Value);
                    break;
                case EntityKind.Block:
                    Shapes.Box("Block", body.transform, new Vector3(0, 0.36f, 0), new Vector3(0.8f, 0.72f, 0.8f) * s, t.GetMaterial(color));
                    break;
                case EntityKind.Group:
                    Group(e, body.transform, s, t);
                    break;
                case EntityKind.Fragment:
                case EntityKind.Key:
                case EntityKind.Artifact:
                    Shapes.Crystal("Item", body.transform, new Vector3(0, 0.45f, 0), 0.35f * s, t.GetMaterial(t.validation, 2f));
                    break;
                case EntityKind.Balance:
                    Balance(e, body.transform, space, t);
                    break;
                case EntityKind.Grouper:
                    Shapes.Box("Pylon", body.transform, new Vector3(0, 0.45f, 0), new Vector3(0.55f, 0.9f, 0.55f) * s, t.GetMaterial(t.wall));
                    Shapes.Box("Glow", body.transform, new Vector3(0, 0.95f, 0), new Vector3(0.35f, 0.08f, 0.35f) * s, t.GetMaterial(color, t.emissionIntensity));
                    break;
                case EntityKind.Divider:
                case EntityKind.Multiplier:
                {
                    Shapes.Box("Base", body.transform, new Vector3(0, 0.25f, 0), new Vector3(0.7f, 0.5f, 0.7f) * s, t.GetMaterial(t.wall));
                    var gear = Shapes.Cylinder("Glow", body.transform, new Vector3(0, 0.55f, 0), new Vector3(0.6f, 0.06f, 0.6f) * s, t.GetMaterial(color, t.emissionIntensity * 0.6f));
                    for (int i = 0; i < (e.Kind == EntityKind.Multiplier ? 8 : 4); i++)
                    {
                        var tooth = Shapes.Box("Tooth", gear.transform, Vector3.zero, new Vector3(0.18f, 1f, 1.25f), t.GetMaterial(color, 1f));
                        tooth.transform.localRotation = Quaternion.Euler(0, i * (e.Kind == EntityKind.Multiplier ? 22.5f : 45f), 0);
                    }
                    break;
                }
                case EntityKind.Portal:
                    Shapes.Ring("Glow", body.transform, new Vector3(0, 0.02f, 0), 0.85f * s, t.GetMaterial(t.validation, t.emissionIntensity), t.GetMaterial(t.background));
                    break;
                case EntityKind.Gate:
                {
                    var door = new GameObject("Door").transform;
                    door.SetParent(body.transform, false);
                    Shapes.Box("Slab", door, new Vector3(0, t.wallHeight * 0.55f, 0), new Vector3(0.92f, t.wallHeight * 1.1f, 0.35f) * s, t.GetMaterial(t.wall));
                    Shapes.Box("Glow", door, new Vector3(0, t.wallHeight * 0.55f, -0.18f * s), new Vector3(0.5f, 0.08f, 0.02f) * s, t.GetMaterial(color, t.emissionIntensity));
                    break;
                }
                case EntityKind.ValueLock:
                    Shapes.Box("Pedestal", body.transform, new Vector3(0, 0.3f, 0), new Vector3(0.6f, 0.6f, 0.6f) * s, t.GetMaterial(t.wall));
                    Shapes.Ring("Glow", body.transform, new Vector3(0, 0.61f, 0), 0.5f * s, t.GetMaterial(t.gate, t.emissionIntensity), t.GetMaterial(t.background));
                    break;
                case EntityKind.PressurePlate:
                    Shapes.Box("Glow", body.transform, new Vector3(0, 0.02f, 0), new Vector3(0.7f, 0.04f, 0.7f) * s, t.GetMaterial(t.validation * 0.5f, 0.4f));
                    break;
            }
            return body;
        }

        // ---------- Peças ----------

        public static void Core(Transform parent, Vector3 localPos, float s, VisualTheme t, Color color)
        {
            var root = new GameObject("Core").transform;
            root.SetParent(parent, false);
            root.localPosition = localPos;
            Shapes.Box("Cube", root, new Vector3(0, 0.36f, 0), new Vector3(0.72f, 0.72f, 0.72f) * s, t.GetMaterial(color));
            // Símbolo da incógnita: losango luminoso no topo (forma, não só cor).
            var gem = Shapes.Box("Glyph", root, new Vector3(0, 0.73f, 0), new Vector3(0.3f, 0.04f, 0.3f) * s, t.GetMaterial(color, t.emissionIntensity));
            gem.transform.localRotation = Quaternion.Euler(0, 45f, 0);
        }

        public static void Unit(Transform parent, Vector3 localPos, float s, VisualTheme t, Polynomial value)
        {
            bool negative = value != null && value.ConstantTerm.IsNegative;
            var root = new GameObject(negative ? "NegativeUnit" : "Unit").transform;
            root.SetParent(parent, false);
            root.localPosition = localPos;
            var c = negative ? t.negativeUnit : t.unit;
            Shapes.Cylinder("Socket", root, new Vector3(0, 0.05f, 0), new Vector3(0.5f, 0.05f, 0.5f) * s, t.GetMaterial(t.wall));
            Shapes.Crystal("Crystal", root, new Vector3(0, 0.42f, 0), 0.55f * s, t.GetMaterial(c, t.emissionIntensity * 0.5f));
            if (negative) Shapes.Ring("Polarity", root, new Vector3(0, 0.11f, 0), 0.62f * s, t.GetMaterial(c, t.emissionIntensity), t.GetMaterial(t.wall));
            // Unidades de valor > 1 mostram pequenos cristais extras (quantidade sem notação).
            if (value != null && value.IsConstant)
            {
                long n = System.Math.Abs(value.ConstantTerm.Numerator);
                for (int i = 1; i < Mathf.Min(n, 6); i++)
                    Shapes.Crystal("Extra" + i, root, new Vector3(Mathf.Cos(i * 1.2f) * 0.25f, 0.2f, Mathf.Sin(i * 1.2f) * 0.25f) * s, 0.22f * s, t.GetMaterial(c, 1f));
            }
        }

        private static void Group(Entity e, Transform parent, float s, VisualTheme t)
        {
            var cells = e.Footprint.ToList();
            // Moldura violeta que envolve todas as células ocupadas.
            foreach (var off in cells)
                Shapes.Box("Frame", parent, new Vector3(off.x * s, 0.03f, -off.y * s), new Vector3(0.94f, 0.06f, 0.94f) * s, t.GetMaterial(t.group, t.emissionIntensity * 0.5f));

            // Segmentos distribuídos pelas células (vários por célula se necessário).
            int segCount = Mathf.Max(1, e.Segments.Count);
            int perCell = Mathf.CeilToInt(segCount / (float)cells.Count);
            float miniScale = perCell <= 1 ? 1f : perCell <= 4 ? 0.48f : 0.32f;
            int cols = Mathf.CeilToInt(Mathf.Sqrt(perCell));
            for (int i = 0; i < segCount; i++)
            {
                var off = cells[Mathf.Min(i / perCell, cells.Count - 1)];
                int k = i % perCell;
                float gx = cols <= 1 ? 0f : ((k % cols) - (cols - 1) * 0.5f) * 0.42f;
                float gz = cols <= 1 ? 0f : ((k / cols) - (cols - 1) * 0.5f) * 0.42f;
                var holder = new GameObject("Segment" + i).transform;
                holder.SetParent(parent, false);
                holder.localPosition = new Vector3((off.x + gx) * s, 0.06f, (-off.y + gz) * s);
                holder.localScale = Vector3.one * miniScale;
                var seg = i < e.Segments.Count ? e.Segments[i] : e.Value;
                if (seg != null && !seg.IsConstant) Core(holder, Vector3.zero, s, t, t.unknownCore);
                else Unit(holder, Vector3.zero, s, t, seg);
            }
        }

        // ---------- Equilibrador ----------

        private static void Balance(Entity e, Transform parent, GridSpace space, VisualTheme t)
        {
            var st = (BalanceState)e.Mechanism;
            float s = t.cellSize;
            Shapes.Box("Pillar", parent, new Vector3(0, 0.4f, 0), new Vector3(0.4f, 0.8f, 0.4f) * s, t.GetMaterial(t.wall));
            var beam = new GameObject("Beam").transform;
            beam.SetParent(parent, false);
            beam.localPosition = new Vector3(0, 0.85f, 0);
            Shapes.Box("Bar", beam, Vector3.zero, new Vector3(0.9f, 0.06f, 0.12f) * s, t.GetMaterial(t.validation, t.emissionIntensity * 0.6f));
            Shapes.Sphere("Glow", parent, new Vector3(0, 0.95f, 0), Vector3.one * 0.16f * s, t.GetMaterial(t.validation, t.emissionIntensity));

            // Pratos: placas sobre as células de cada lado, em coordenadas relativas à âncora.
            var anchor = space.ToWorld(e.Position);
            foreach (var side in new[] { Side.Left, Side.Right })
            {
                var pan = new GameObject(side == Side.Left ? "Pan_Left" : "Pan_Right").transform;
                pan.SetParent(parent, false);
                foreach (var c in st.Pan(side))
                    Shapes.Box("Plate", pan, space.ToWorld(c) - anchor + Vector3.up * 0.012f, new Vector3(0.9f, 0.02f, 0.9f) * s, t.GetMaterial(t.validation * 0.35f, 0.5f), local: true);
            }
        }

        /// <summary>(Re)desenha o contrapeso de um lado: N cristais pequenos (sem números visíveis).</summary>
        public static void Counterweight(Transform panRoot, Polynomial weight, GridSpace space, Entity balance, Side side, VisualTheme t)
        {
            var old = panRoot.Find("Counterweight");
            if (old != null) Object.Destroy(old.gameObject);
            if (weight == null || weight.IsZero) return;
            var st = (BalanceState)balance.Mechanism;
            var cells = st.Pan(side);
            if (cells.Count == 0) cells = new System.Collections.Generic.List<GridPos> { balance.Position.Step(side == Side.Left ? Direction.Left : Direction.Right) };
            var root = new GameObject("Counterweight").transform;
            root.SetParent(panRoot, false);
            var anchor = space.ToWorld(balance.Position);
            var center = cells.Aggregate(Vector3.zero, (acc, c) => acc + space.ToWorld(c)) / cells.Count - anchor;
            root.localPosition = center + Vector3.up * 0.05f;
            long n = weight.IsConstant ? System.Math.Abs(weight.ConstantTerm.Numerator) : 1;
            int count = (int)System.Math.Min(n, 36);
            int cols = Mathf.CeilToInt(Mathf.Sqrt(count));
            for (int i = 0; i < count; i++)
            {
                float x = ((i % cols) - (cols - 1) * 0.5f) * 0.22f * t.cellSize;
                float z = ((i / cols) - (cols - 1) * 0.5f) * 0.22f * t.cellSize;
                Shapes.Crystal("W" + i, root, new Vector3(x, 0.1f, z), 0.18f * t.cellSize, t.GetMaterial(t.unit, 1.5f));
            }
        }

        /// <summary>Marcadores de valor descoberto sobre um núcleo (N pontos laranja, sem números).</summary>
        public static void RevealPips(Transform body, Rational value, VisualTheme t)
        {
            var old = body.Find("Pips");
            if (old != null) Object.Destroy(old.gameObject);
            var root = new GameObject("Pips").transform;
            root.SetParent(body, false);
            long n = value.IsInteger ? System.Math.Abs(value.Numerator) : 1;
            int count = (int)System.Math.Min(n, 16);
            for (int i = 0; i < count; i++)
            {
                float a = i * Mathf.PI * 2f / Mathf.Max(1, count);
                Shapes.Sphere("Pip" + i, root, new Vector3(Mathf.Cos(a) * 0.3f, 0.9f, Mathf.Sin(a) * 0.3f) * t.cellSize, Vector3.one * 0.09f * t.cellSize,
                    t.GetMaterial(value.IsNegative ? t.negativeUnit : t.unit, t.emissionIntensity));
            }
        }
    }
}
