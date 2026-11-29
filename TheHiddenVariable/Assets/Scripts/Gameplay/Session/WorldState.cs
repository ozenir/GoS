using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Estado completo e clonável de uma fase em andamento.
    /// O desfazer guarda snapshots deste objeto: assim desfazer/reiniciar/salvar nunca
    /// geram estados inconsistentes (critério de qualidade "Estabilidade" do GDD).
    /// </summary>
    public sealed class WorldState
    {
        public BoardGrid Board;                     // terreno (imutável durante a fase; compartilhado entre clones)
        public Dictionary<int, Entity> Entities = new Dictionary<int, Entity>();
        public int NextEntityId = 1;
        public int PlayerId = -1;
        public Inventory Inventory;

        /// <summary>Valores ocultos das incógnitas (o jogador nunca os vê diretamente).</summary>
        public Dictionary<string, Rational> HiddenValues = new Dictionary<string, Rational>();
        /// <summary>Incógnitas que o jogador descobriu por uma sequência válida.</summary>
        public HashSet<string> RevealedVariables = new HashSet<string>();
        /// <summary>Tags dos mecanismos na ordem em que foram ativados (para portas de sequência).</summary>
        public List<string> ActivationLog = new List<string>();

        public int MoveCount;
        public bool Completed;

        // ---------- Consultas ----------

        public Entity Player => PlayerId >= 0 && Entities.TryGetValue(PlayerId, out var p) ? p : null;

        public Entity Get(int id) => Entities.TryGetValue(id, out var e) ? e : null;

        public Entity FindByTag(string tag) =>
            string.IsNullOrEmpty(tag) ? null : Entities.Values.FirstOrDefault(e => e.Tag == tag);

        public IEnumerable<Entity> OfKind(EntityKind kind) => Entities.Values.Where(e => e.Kind == kind);

        public IEnumerable<Entity> At(GridPos p) => Entities.Values.Where(e => e.Occupies(p));

        public Entity SolidAt(GridPos p, int ignoreId = -1) =>
            Entities.Values.FirstOrDefault(e => e.Id != ignoreId && e.IsSolid && e.Occupies(p));

        public Entity PieceAt(GridPos p) =>
            Entities.Values.FirstOrDefault(e => EntityKinds.IsPiece(e.Kind) && e.Occupies(p));

        /// <summary>Uma célula aceita uma entidade sólida se for piso e não houver outra entidade sólida nela.</summary>
        public bool IsFreeFor(GridPos p, int movingId)
        {
            if (!Board.IsFloor(p)) return false;
            return SolidAt(p, movingId) == null;
        }

        // ---------- Mutação ----------

        public Entity Add(Entity e)
        {
            if (e.Id <= 0) e.Id = NextEntityId++;
            else if (e.Id >= NextEntityId) NextEntityId = e.Id + 1;
            Entities[e.Id] = e;
            if (e.Kind == EntityKind.Player) PlayerId = e.Id;
            return e;
        }

        public bool Remove(int id) => Entities.Remove(id);

        public WorldState Clone()
        {
            var w = new WorldState
            {
                Board = Board,
                NextEntityId = NextEntityId,
                PlayerId = PlayerId,
                Inventory = Inventory?.Clone(),
                HiddenValues = new Dictionary<string, Rational>(HiddenValues),
                RevealedVariables = new HashSet<string>(RevealedVariables),
                ActivationLog = new List<string>(ActivationLog),
                MoveCount = MoveCount,
                Completed = Completed,
            };
            foreach (var kv in Entities) w.Entities[kv.Key] = kv.Value.Clone();
            return w;
        }

        /// <summary>Representação textual (debug, testes e editor).</summary>
        public string Dump()
        {
            var sb = new System.Text.StringBuilder();
            for (int y = 0; y < Board.Height; y++)
            {
                for (int x = 0; x < Board.Width; x++)
                {
                    var p = new GridPos(x, y);
                    var e = At(p).OrderByDescending(en => en.IsSolid).FirstOrDefault();
                    sb.Append(e == null ? BoardGrid.ToChar(Board[p]) : SymbolOf(e));
                }
                sb.AppendLine();
            }
            return sb.ToString();
        }

        private static char SymbolOf(Entity e)
        {
            switch (e.Kind)
            {
                case EntityKind.Player: return '@';
                case EntityKind.UnknownCore: return 'X';
                case EntityKind.Unit: return e.Value != null && e.Value.ConstantTerm.IsNegative ? '-' : '1';
                case EntityKind.Group: return 'G';
                case EntityKind.Block: return 'B';
                case EntityKind.Balance: return '=';
                case EntityKind.Gate: return e.Mechanism is GateState g && g.Open ? 'o' : 'D';
                case EntityKind.ValueLock: return 'V';
                case EntityKind.PressurePlate: return '_';
                case EntityKind.Grouper: return '&';
                case EntityKind.Divider: return '/';
                case EntityKind.Multiplier: return '*';
                case EntityKind.Portal: return 'O';
                default: return '?';
            }
        }
    }
}
