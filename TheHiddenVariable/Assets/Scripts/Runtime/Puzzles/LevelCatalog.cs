using System;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Lista ordenada de mundos e fases (para seleção de fase e progressão).</summary>
    [CreateAssetMenu(menuName = "The Hidden Variable/Level Catalog", fileName = "LevelCatalog")]
    public sealed class LevelCatalog : ScriptableObject
    {
        public List<WorldEntry> worlds = new List<WorldEntry>();

        [Serializable]
        public sealed class WorldEntry
        {
            public string worldId = "world01";
            public string displayName = "The Beginning";
            public List<LevelDefinition> levels = new List<LevelDefinition>();
        }

        public IEnumerable<LevelDefinition> AllLevels => worlds.SelectMany(w => w.levels).Where(l => l != null);

        public LevelDefinition Find(string levelId) => AllLevels.FirstOrDefault(l => l.LevelId == levelId);

        public LevelDefinition First => AllLevels.FirstOrDefault();

        public LevelDefinition Next(string levelId)
        {
            var list = AllLevels.ToList();
            int i = list.FindIndex(l => l.LevelId == levelId);
            return i >= 0 && i + 1 < list.Count ? list[i + 1] : null;
        }

        public WorldEntry WorldOf(string levelId) => worlds.FirstOrDefault(w => w.levels.Any(l => l != null && l.LevelId == levelId));

        /// <summary>MVP: uma fase é liberada quando a anterior foi concluída.</summary>
        public bool IsUnlocked(string levelId, PlayerProgress progress)
        {
            var list = AllLevels.ToList();
            int i = list.FindIndex(l => l.LevelId == levelId);
            if (i <= 0) return true;
            return progress != null && progress.IsCompleted(list[i - 1].LevelId);
        }
    }
}
