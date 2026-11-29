using System;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>Converte <see cref="LevelData"/> (dados) em <see cref="WorldState"/> + <see cref="LevelRules"/> (simulação).</summary>
    public static class LevelBuilder
    {
        public const char WallChar = '#';
        public const char FloorChar = '.';

        public static WorldState BuildWorld(LevelData data)
        {
            var report = LevelValidator.Validate(data);
            if (!report.IsValid) throw new LevelValidationException(report);

            var board = new BoardGrid(data.board.width, data.board.height);
            var w = new WorldState { Board = board, Inventory = new Inventory(data.inventorySlots) };
            var legend = (data.legend ?? new LegendEntry[0])
                .Where(l => !string.IsNullOrEmpty(l.symbol))
                .ToDictionary(l => l.symbol[0], l => l.entity);

            for (int y = 0; y < board.Height; y++)
            {
                string row = y < data.board.rows.Length ? data.board.rows[y] ?? string.Empty : string.Empty;
                for (int x = 0; x < board.Width; x++)
                {
                    char c = x < row.Length ? row[x] : ' ';
                    var p = new GridPos(x, y);
                    if (c == WallChar) board[p] = TerrainType.Wall;
                    else if (c == ' ' || c == '_') board[p] = TerrainType.Void;
                    else
                    {
                        board[p] = TerrainType.Floor;
                        if (c != FloorChar && legend.TryGetValue(c, out var def))
                        {
                            var copy = def.Clone();
                            copy.x = x; copy.y = y;
                            w.Add(CreateEntity(copy));
                        }
                    }
                }
            }

            foreach (var ed in data.entities ?? new EntityData[0]) w.Add(CreateEntity(ed));

            foreach (var hv in data.hiddenValues ?? new VariableValue[0])
                w.HiddenValues[Monomial.Normalize(hv.variable)] = Rational.Parse(hv.value);

            // Estado inicial coerente (placas, inclinação, portas).
            var ctx = new GameContext { World = w, Rules = BuildRules(data), Mechanisms = MechanismRegistry.CreateDefault() };
            ctx.Mechanisms.RefreshAll(ctx);
            foreach (var bal in w.OfKind(EntityKind.Balance)) ((BalanceState)bal.Mechanism).LastTilt = BalanceRule.ComputeTilt(w, (BalanceState)bal.Mechanism);
            return w;
        }

        public static LevelRules BuildRules(LevelData data)
        {
            var r = new LevelRules
            {
                AllowDrag = data.rules != null && data.rules.allowDrag,
                ChainPush = data.rules != null && data.rules.chainPush,
            };
            foreach (var op in data.rules?.allowedOperations ?? new string[0]) r.AllowedOperations.Add(op);
            return r;
        }

        public static Entity CreateEntity(EntityData d)
        {
            if (!EntityKinds.TryParse(d.type, out var kind)) throw new ArgumentException("Tipo de entidade desconhecido: " + d.type);
            var pos = new GridPos(d.x, d.y);
            Entity e;
            switch (kind)
            {
                case EntityKind.UnknownCore:
                {
                    string v = string.IsNullOrEmpty(d.variable) ? "x" : d.variable;
                    e = Entity.CreatePiece(kind, pos, Polynomial.Var(v));
                    break;
                }
                case EntityKind.Unit:
                    e = Entity.CreatePiece(kind, pos, Polynomial.Parse(string.IsNullOrEmpty(d.value) ? "1" : d.value));
                    break;
                case EntityKind.Group:
                    e = DividerRule.ToPiece(Polynomial.Parse(d.value), pos);
                    e.Position = pos;
                    break;
                default:
                    e = new Entity { Kind = kind, Position = pos, Flags = EntityKinds.DefaultFlags(kind) };
                    break;
            }

            e.Tag = string.IsNullOrEmpty(d.tag) ? null : d.tag;
            if (DirectionExtensions.TryParse(d.facing, out var facing)) e.Facing = facing;
            if (d.cells != null && d.cells.Length > 0) e.Footprint = d.cells.Select(c => c.ToGrid() - pos).ToList();
            e.Mechanism = CreateMechanismState(kind, d);
            if (kind == EntityKind.Gate && ((GateState)e.Mechanism).Open) e.Flags &= ~EntityFlags.Solid;
            return e;
        }

        private static MechanismState CreateMechanismState(EntityKind kind, EntityData d)
        {
            List<GridPos> Cells(CellRef[] refs) => (refs ?? new CellRef[0]).Select(c => c.ToGrid()).ToList();
            Polynomial Poly(string s) => string.IsNullOrWhiteSpace(s) ? Polynomial.Zero : Polynomial.Parse(s);

            switch (kind)
            {
                case EntityKind.Balance:
                    return new BalanceState
                    {
                        LeftPan = Cells(d.leftPan), RightPan = Cells(d.rightPan),
                        LeftCounterweight = Poly(d.leftCounterweight), RightCounterweight = Poly(d.rightCounterweight),
                    };
                case EntityKind.Grouper: return new GrouperState { Zone = Cells(d.zone) };
                case EntityKind.Divider:
                    return new DividerState { Input = d.inputs != null && d.inputs.Length > 0 ? d.inputs[0].ToGrid() : new GridPos(d.x, d.y), Outputs = Cells(d.outputs) };
                case EntityKind.Multiplier:
                    return new MultiplierState
                    {
                        Input = d.inputs != null && d.inputs.Length > 0 ? d.inputs[0].ToGrid() : new GridPos(d.x, d.y),
                        Output = d.outputs != null && d.outputs.Length > 0 ? d.outputs[0].ToGrid() : new GridPos(d.x, d.y),
                        Factor = Math.Max(1, d.factor),
                    };
                case EntityKind.Portal: return new PortalState { Transform = string.IsNullOrEmpty(d.transform) ? "negate" : d.transform };
                case EntityKind.Gate: return new GateState { Condition = d.condition ?? string.Empty, Open = d.startsOpen };
                case EntityKind.ValueLock: return new ValueLockState { Variable = string.IsNullOrEmpty(d.variable) ? "x" : d.variable };
                case EntityKind.PressurePlate: return new PlateState();
                default: return null;
            }
        }
    }

    public sealed class LevelValidationException : Exception
    {
        public LevelValidationReport Report { get; }
        public LevelValidationException(LevelValidationReport report) : base("Fase inválida:\n" + string.Join("\n", report.Errors)) { Report = report; }
    }
}
