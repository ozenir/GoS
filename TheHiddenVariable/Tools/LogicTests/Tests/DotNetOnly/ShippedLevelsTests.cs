using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using HiddenVariable.Gameplay;
using NUnit.Framework;

namespace HiddenVariable.Tests
{
    /// <summary>
    /// Garante que TODA fase em Assets/Data/Levels:
    ///  1) é JSON válido no formato LevelData;  2) passa no LevelValidator;
    ///  3) é solucionável pela sua solução de referência ("solution").
    /// </summary>
    public class ShippedLevelsTests
    {
        private static readonly JsonSerializerOptions Options = new JsonSerializerOptions { IncludeFields = true, ReadCommentHandling = JsonCommentHandling.Skip };

        public static IEnumerable<string> LevelFiles()
        {
            var dir = Path.GetFullPath(Path.Combine(TestContext.CurrentContext.TestDirectory, "../../../../../../Assets/Data/Levels"));
            if (!Directory.Exists(dir)) dir = Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "../../../Assets/Data/Levels"));
            return Directory.GetFiles(dir, "*.json").OrderBy(f => f).Select(Path.GetFileName);
        }

        private static LevelData Load(string file)
        {
            var dir = Path.GetFullPath(Path.Combine(TestContext.CurrentContext.TestDirectory, "../../../../../../Assets/Data/Levels"));
            return JsonSerializer.Deserialize<LevelData>(File.ReadAllText(Path.Combine(dir, file)), Options);
        }

        [Test]
        public void ThereAreShippedLevels() => Assert.IsNotEmpty(LevelFiles().ToList());

        [TestCaseSource(nameof(LevelFiles))]
        public void Level_IsValid(string file)
        {
            var report = LevelValidator.Validate(Load(file));
            Assert.IsTrue(report.IsValid, report.ToString());
        }

        [TestCaseSource(nameof(LevelFiles))]
        public void Level_IsSolvableByReferenceSolution(string file)
        {
            var level = Load(file);
            Assert.IsNotEmpty(level.solution, "a fase precisa de uma solução de referência");
            var session = new GameSession(level);
            var failures = SolutionScript.Run(session, level.solution);
            Assert.IsEmpty(failures, "Passos que falharam:\n" + string.Join("\n", failures) + "\n\nEstado:\n" + session.World.Dump());
            Assert.IsTrue(session.IsCompleted, "a solução terminou sem completar a fase.\n" + session.World.Dump());
            TestContext.WriteLine(file + ": " + session.Stats.Moves + " movimentos (alvo de eficiência: " + level.efficiencyMoves + ")");
            if (level.efficiencyMoves > 0)
                Assert.LessOrEqual(session.Stats.Moves, level.efficiencyMoves, "a solução de referência precisa caber no alvo de eficiência");
        }

        [Test]
        public void World01_HasFifteenLevelsInOrder()
        {
            var orders = LevelFiles().Select(Load).Where(l => l.worldId == "world01").Select(l => l.order).OrderBy(o => o).ToList();
            CollectionAssert.AreEqual(Enumerable.Range(1, 15).ToList(), orders);
        }

        // ---- A lição de cada fase não pode ter atalho (regressões de design) ----

        private static GameSession Play(string file, params string[] steps)
        {
            var session = new GameSession(Load(file));
            SolutionScript.Run(session, steps);
            return session;
        }

        [Test]
        public void Level03_PlayerAloneCannotLightAllPlates()
        {
            // O jogador pressiona uma marca; as outras duas exigem os cristais carregados.
            var s = Play("world01_level03.json", "L", "U4", "R");
            Assert.IsFalse(s.IsCompleted);
        }

        [Test]
        public void Level04_GrouperRejectsDifferentSymbols()
        {
            // A faixa começa com um núcleo de cada símbolo: o agrupador não pode aceitar.
            var failures = SolutionScript.Run(new GameSession(Load("world01_level04.json")), new[] { "R2", "U3", "I" });
            Assert.AreEqual(1, failures.Count);
            StringAssert.Contains("IncompatibleTerms", failures[0]);
        }

        [Test]
        public void Level06_LockRefusesValueBeforeDiscovery()
        {
            var failures = SolutionScript.Run(new GameSession(Load("world01_level06.json")), new[] { "VAL:trava:4" });
            Assert.AreEqual(1, failures.Count);
        }

        [Test]
        public void Level10_FiveCrystalsDoNotSplitIntoThree()
        {
            // Juntar os cinco cristais parece natural, mas cinco não se reparte em três partes iguais.
            var s = new GameSession(Load("world01_level10.json"));
            var failures = SolutionScript.Run(s, new[]
            {
                "L", "I", "U", "FACE:L", "I", "U2", "FACE:L", "I", "D", "R3", "FACE:U", "I", "D", "FACE:D", "I",
                "COMBINE:1,2", "COMBINE:1,3", "COMBINE:1,4", "COMBINE:1,5", "U", "L", "DROP:1", "U", "FACE:L", "I",
            });
            Assert.IsFalse(s.IsCompleted);
            Assert.IsTrue(failures.Any(f => f.Contains("NotDivisibleIntoWholeParts")), string.Join("\n", failures) + "\n" + s.World.Dump());
        }

        [Test]
        public void Level11_RemovingFromOneSideIsRejected()
        {
            var level = Load("world01_level11.json");
            var steps = level.solution.TakeWhile(st => !st.StartsWith("OP:")).Concat(new[] { "OP:equilibrador:remove_from_one_side:left:2" });
            var failures = SolutionScript.Run(new GameSession(level), steps);
            Assert.AreEqual(1, failures.Count);
            StringAssert.Contains("remove_from_one_side", failures[0]);
        }
    }
}
