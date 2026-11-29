using System;
using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Gameplay
{
    /// <summary>Habilidades acompanhadas no perfil de domínio (GDD 9.3).</summary>
    public static class SkillIds
    {
        public const string UnknownRecognition = "unknown_recognition"; // Reconhecimento de incógnitas
        public const string Grouping = "grouping";                      // Agrupamento
        public const string InverseOperations = "inverse_operations";   // Operações inversas
        public const string Equivalence = "equivalence";                // Equivalência
        public const string Distributive = "distributive";              // Distributiva
        public const string Division = "division";                      // Distribuição/divisão

        public static readonly string[] All = { UnknownRecognition, Grouping, InverseOperations, Equivalence, Distributive, Division };
    }

    // ---------------- Dados persistidos (JSON local no MVP) ----------------

    [Serializable]
    public class PlayerProgress
    {
        public int schemaVersion = 1;
        public List<LevelRecord> levels = new List<LevelRecord>();
        public List<SkillRecord> skills = new List<SkillRecord>();
        public List<string> unlocks = new List<string>();
        public int spentFragments;
        public string lastLevelId = "";

        public int TotalFragments => levels.Sum(l => l.bestFragments);
        public int AvailableFragments => TotalFragments - spentFragments;

        public LevelRecord GetLevel(string levelId, bool create = false)
        {
            var r = levels.FirstOrDefault(l => l.levelId == levelId);
            if (r == null && create) { r = new LevelRecord { levelId = levelId }; levels.Add(r); }
            return r;
        }

        public SkillRecord GetSkill(string skillId, bool create = false)
        {
            var r = skills.FirstOrDefault(s => s.skillId == skillId);
            if (r == null && create) { r = new SkillRecord { skillId = skillId }; skills.Add(r); }
            return r;
        }

        public bool IsCompleted(string levelId) => GetLevel(levelId)?.completed ?? false;
    }

    [Serializable]
    public class LevelRecord
    {
        public string levelId = "";
        public bool completed;
        public int bestFragments;
        public int bestMoves;
        public int attempts;
        public int totalRejections;
        public int totalHints;
    }

    [Serializable]
    public class SkillRecord
    {
        public string skillId = "";
        public int levelsPlayed;
        public int solvedWithoutHelp;
        public int solvedWithHelp;
        public int errors;

        /// <summary>Indicador 0..1, ou -1 se "ainda não avaliada".</summary>
        public float Mastery
        {
            get
            {
                int solved = solvedWithoutHelp + solvedWithHelp;
                if (levelsPlayed == 0) return -1f;
                // Resolver sem ajuda pesa mais; erros diluem (não usamos tempo/movimentos — GDD 8.2).
                float score = (solvedWithoutHelp + 0.5f * solvedWithHelp) / Math.Max(1, levelsPlayed);
                float penalty = errors / (float)(errors + 4 * Math.Max(1, solved));
                return Math.Max(0f, Math.Min(1f, score * (1f - 0.5f * penalty)));
            }
        }
    }

    // ---------------- Regras ----------------

    /// <summary>Até 3 fragmentos por fase (GDD 10): concluir · concluir sem dicas · objetivo de eficiência.</summary>
    public static class RewardCalculator
    {
        public static int Fragments(LevelData level, SessionStats stats, bool completed)
        {
            if (!completed) return 0;
            int f = 1;
            if (stats.HintsUsed == 0 && stats.EurekaTriggers == 0) f++;
            if (level.efficiencyMoves > 0 && stats.Moves <= level.efficiencyMoves) f++;
            return f;
        }
    }

    public enum DifficultyAdvice { Continue, OfferReinforcement, OfferChallenge }

    /// <summary>Dificuldade adaptativa (GDD 8.2). Sugestão apenas — a decisão de fluxo é da camada de jogo.</summary>
    public static class AdaptiveDifficulty
    {
        public static DifficultyAdvice Advise(PlayerProgress progress, LevelData nextLevel)
        {
            if (nextLevel?.skills == null || nextLevel.skills.Length == 0) return DifficultyAdvice.Continue;
            var masteries = nextLevel.skills.Select(s => progress.GetSkill(s)?.Mastery ?? -1f).Where(m => m >= 0).ToList();
            if (masteries.Count == 0) return DifficultyAdvice.Continue;
            float min = masteries.Min();
            if (min < 0.4f) return DifficultyAdvice.OfferReinforcement;
            if (masteries.All(m => m > 0.85f)) return DifficultyAdvice.OfferChallenge;
            return DifficultyAdvice.Continue;
        }
    }

    /// <summary>Atualiza o progresso a partir do resultado de uma sessão.</summary>
    public static class ProgressRecorder
    {
        public static int RecordAttempt(PlayerProgress progress, LevelData level, SessionStats stats, bool completed)
        {
            var rec = progress.GetLevel(level.levelId, create: true);
            rec.attempts++;
            rec.totalRejections += stats.Rejections;
            rec.totalHints += stats.HintsUsed;
            progress.lastLevelId = level.levelId;

            int fragments = RewardCalculator.Fragments(level, stats, completed);
            if (completed)
            {
                rec.completed = true;
                rec.bestFragments = Math.Max(rec.bestFragments, fragments);
                rec.bestMoves = rec.bestMoves == 0 ? stats.Moves : Math.Min(rec.bestMoves, stats.Moves);
            }

            foreach (var skillId in level.skills ?? new string[0])
            {
                var s = progress.GetSkill(skillId, create: true);
                s.levelsPlayed++;
                s.errors += stats.Rejections;
                if (completed)
                {
                    if (stats.HintsUsed == 0 && stats.EurekaTriggers == 0) s.solvedWithoutHelp++;
                    else s.solvedWithHelp++;
                }
            }
            return fragments;
        }
    }

    /// <summary>Persistência abstrata. A implementação Unity grava JSON em Application.persistentDataPath.</summary>
    public interface IProgressStorage
    {
        PlayerProgress Load();
        void Save(PlayerProgress progress);
        void Delete();
    }

    /// <summary>Armazenamento em memória (testes e modo "sem salvar").</summary>
    public sealed class InMemoryProgressStorage : IProgressStorage
    {
        private PlayerProgress _data = new PlayerProgress();
        public PlayerProgress Load() => _data;
        public void Save(PlayerProgress progress) => _data = progress;
        public void Delete() => _data = new PlayerProgress();
    }
}
