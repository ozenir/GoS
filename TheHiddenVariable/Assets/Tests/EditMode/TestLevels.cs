using HiddenVariable.Gameplay;

namespace HiddenVariable.Tests
{
    /// <summary>Construtor fluente de fases para testes (sem depender de arquivos).</summary>
    public sealed class TestLevel
    {
        private readonly LevelData _d = new LevelData();
        private readonly System.Collections.Generic.List<LegendEntry> _legend = new System.Collections.Generic.List<LegendEntry>();
        private readonly System.Collections.Generic.List<EntityData> _entities = new System.Collections.Generic.List<EntityData>();
        private readonly System.Collections.Generic.List<GoalData> _goals = new System.Collections.Generic.List<GoalData>();
        private readonly System.Collections.Generic.List<VariableValue> _hidden = new System.Collections.Generic.List<VariableValue>();

        public static TestLevel FromRows(params string[] rows)
        {
            var t = new TestLevel();
            t._d.levelId = "test";
            t._d.board = new BoardData { width = rows[0].Length, height = rows.Length, rows = rows };
            t.Legend('@', new EntityData { type = "player", facing = "U" });
            t.Legend('X', new EntityData { type = "unknown_core", variable = "x" });
            t.Legend('1', new EntityData { type = "unit", value = "1" });
            t.Legend('B', new EntityData { type = "block" });
            return t;
        }

        public TestLevel Legend(char symbol, EntityData e) { _legend.Add(new LegendEntry { symbol = symbol.ToString(), entity = e }); return this; }
        public TestLevel Entity(EntityData e) { _entities.Add(e); return this; }
        public TestLevel Hidden(string variable, string value) { _hidden.Add(new VariableValue { variable = variable, value = value }); return this; }
        public TestLevel Goal(string type, string target) { _goals.Add(new GoalData { type = type, target = target }); return this; }
        public TestLevel Allow(params string[] ops) { _d.rules.allowedOperations = ops; return this; }
        public TestLevel ChainPush() { _d.rules.chainPush = true; return this; }
        public TestLevel Slots(int n) { _d.inventorySlots = n; return this; }

        public LevelData Build()
        {
            _d.legend = _legend.ToArray();
            _d.entities = _entities.ToArray();
            _d.hiddenValues = _hidden.ToArray();
            if (_goals.Count == 0) _goals.Add(new GoalData { type = "reveal", target = "z" }); // objetivo inalcançável: a fase não termina sozinha
            _d.goals = _goals.ToArray();
            return _d;
        }

        public GameSession Session() => new GameSession(Build());

        public static CellRef C(int x, int y) => new CellRef(x, y);
    }
}
