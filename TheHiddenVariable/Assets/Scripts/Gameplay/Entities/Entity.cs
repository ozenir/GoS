using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Qualquer coisa que vive no tabuleiro: jogador, peças, itens e mecanismos.
    /// Mantém separados (regra do GDD 12.4):
    ///  (a) representação visual → <see cref="Kind"/> + <see cref="Segments"/> (a View decide a aparência);
    ///  (b) expressão representada → <see cref="Value"/>;
    ///  (c) valor numérico oculto → fica em <see cref="WorldState.HiddenValues"/>, nunca na peça;
    ///  (d) operação executada → comandos/mecanismos; (e) validade → AlgebraSystem.
    /// </summary>
    public sealed class Entity
    {
        public int Id;
        public string Tag;                 // nome estável usado por referências no JSON (ex.: "gate_main")
        public EntityKind Kind;
        public GridPos Position;           // célula âncora
        public List<GridPos> Footprint = new List<GridPos> { GridPos.Zero }; // offsets ocupados (multi-célula)
        public Direction Facing = Direction.Down;
        public EntityFlags Flags;

        /// <summary>Expressão algébrica representada (null para entidades sem valor).</summary>
        public Polynomial Value;

        /// <summary>Segmentos visuais de uma estrutura agrupada (X + X + X → 3 segmentos "x").</summary>
        public List<Polynomial> Segments = new List<Polynomial>();

        /// <summary>Estado específico do mecanismo (null para peças).</summary>
        public MechanismState Mechanism;

        public bool Has(EntityFlags f) => (Flags & f) == f;
        public bool IsSolid => Has(EntityFlags.Solid);

        public IEnumerable<GridPos> OccupiedCells
        {
            get { foreach (var o in Footprint) yield return Position + o; }
        }

        public bool Occupies(GridPos p)
        {
            foreach (var o in Footprint) if (Position + o == p) return true;
            return false;
        }

        public InventoryCategory Category
        {
            get
            {
                if (Kind == EntityKind.Group && Value != null) return Value.IsConstant ? InventoryCategory.Units : InventoryCategory.Cores;
                return EntityKinds.CategoryOf(Kind);
            }
        }

        public Entity Clone()
        {
            return new Entity
            {
                Id = Id,
                Tag = Tag,
                Kind = Kind,
                Position = Position,
                Footprint = new List<GridPos>(Footprint),
                Facing = Facing,
                Flags = Flags,
                Value = Value, // Polynomial é imutável
                Segments = new List<Polynomial>(Segments),
                Mechanism = Mechanism?.Clone(),
            };
        }

        public override string ToString() =>
            Kind + "#" + Id + (string.IsNullOrEmpty(Tag) ? "" : "[" + Tag + "]") + "@" + Position + (Value != null ? " = " + Value : "");

        /// <summary>Cria uma peça algébrica simples.</summary>
        public static Entity CreatePiece(EntityKind kind, GridPos pos, Polynomial value)
        {
            return new Entity
            {
                Kind = kind,
                Position = pos,
                Flags = EntityKinds.DefaultFlags(kind),
                Value = value,
                Segments = value == null ? new List<Polynomial>() : new List<Polynomial> { value },
            };
        }

        /// <summary>Peça agrupada criada a partir de vários segmentos.</summary>
        public static Entity CreateGroup(GridPos pos, IEnumerable<Polynomial> segments, List<GridPos> footprint = null)
        {
            var segs = segments.ToList();
            return new Entity
            {
                Kind = EntityKind.Group,
                Position = pos,
                Footprint = footprint ?? new List<GridPos> { GridPos.Zero },
                Flags = EntityKinds.DefaultFlags(EntityKind.Group),
                Value = segs.Aggregate(Polynomial.Zero, (a, s) => a.Add(s)),
                Segments = segs,
            };
        }
    }
}
