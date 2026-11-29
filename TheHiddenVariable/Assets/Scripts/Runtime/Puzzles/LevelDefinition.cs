using System;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Fase como asset da Unity (GDD 12.1: ScriptableObjects para autoria, JSON para intercâmbio).
    /// Fonte da verdade: o arquivo JSON (<see cref="json"/>) — fácil de versionar e validado pelos testes.
    /// Sem JSON, usa os dados embutidos em <see cref="data"/> (editáveis no Inspector).
    /// </summary>
    [CreateAssetMenu(menuName = "The Hidden Variable/Level Definition", fileName = "Level")]
    public sealed class LevelDefinition : ScriptableObject
    {
        [Tooltip("Arquivo JSON da fase (Assets/Data/Levels). Se preenchido, tem prioridade sobre 'data'.")]
        public TextAsset json;
        public LevelData data = new LevelData();

        [NonSerialized] private LevelData _parsed;
        [NonSerialized] private string _parsedFrom;

        public LevelData GetData()
        {
            if (json == null) return data;
            if (_parsed == null || _parsedFrom != json.text)
            {
                _parsed = LevelJson.FromJson(json.text);
                _parsedFrom = json.text;
            }
            return _parsed;
        }

        public string LevelId => GetData()?.levelId;
    }
}
