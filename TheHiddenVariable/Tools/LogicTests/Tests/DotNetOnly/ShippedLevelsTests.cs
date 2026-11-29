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
        }
    }
}
