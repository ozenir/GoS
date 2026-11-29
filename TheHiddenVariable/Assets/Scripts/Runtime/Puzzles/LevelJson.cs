using System;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>JSON ↔ LevelData usando o JsonUtility da Unity.</summary>
    public static class LevelJson
    {
        public static LevelData FromJson(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) throw new ArgumentException("JSON de fase vazio.");
            var d = JsonUtility.FromJson<LevelData>(text);
            if (d == null) throw new ArgumentException("JSON de fase inválido.");
            return d;
        }

        public static string ToJson(LevelData data, bool pretty = true) => JsonUtility.ToJson(data, pretty);
    }
}
