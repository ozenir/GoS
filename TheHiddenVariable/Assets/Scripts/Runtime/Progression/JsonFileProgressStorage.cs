using System;
using System.IO;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Persistência local em JSON (GDD 12.1: "JSON local no MVP").
    /// Grava em arquivo temporário e depois substitui — um travamento no meio nunca corrompe o save.
    /// macOS: ~/Library/Application Support/&lt;empresa&gt;/&lt;produto&gt;/progress.json
    /// Windows: %USERPROFILE%/AppData/LocalLow/&lt;empresa&gt;/&lt;produto&gt;/progress.json
    /// </summary>
    public sealed class JsonFileProgressStorage : IProgressStorage
    {
        private readonly string _path;

        public JsonFileProgressStorage(string fileName = "progress.json")
        {
            _path = Path.Combine(Application.persistentDataPath, fileName);
        }

        public string FilePath => _path;

        public PlayerProgress Load()
        {
            try
            {
                if (!File.Exists(_path)) return new PlayerProgress();
                var data = JsonUtility.FromJson<PlayerProgress>(File.ReadAllText(_path));
                return data ?? new PlayerProgress();
            }
            catch (Exception ex)
            {
                Debug.LogError("[TheHiddenVariable] Falha ao ler o progresso (" + _path + "): " + ex.Message + ". Um backup será mantido.");
                TryBackupCorrupted();
                return new PlayerProgress();
            }
        }

        public void Save(PlayerProgress progress)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(_path));
                string tmp = _path + ".tmp";
                File.WriteAllText(tmp, JsonUtility.ToJson(progress, true));
                if (File.Exists(_path)) File.Delete(_path);
                File.Move(tmp, _path);
            }
            catch (Exception ex)
            {
                Debug.LogError("[TheHiddenVariable] Falha ao salvar o progresso: " + ex.Message);
            }
        }

        public void Delete()
        {
            if (File.Exists(_path)) File.Delete(_path);
        }

        private void TryBackupCorrupted()
        {
            try { if (File.Exists(_path)) File.Copy(_path, _path + ".corrupted", overwrite: true); }
            catch (Exception) { /* sem backup possível */ }
        }
    }
}
