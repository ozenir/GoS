using HiddenVariable.Gameplay;

namespace HiddenVariable.Runtime
{
    /// <summary>Progresso do jogador em memória + persistência. Fachada usada pelas telas.</summary>
    public sealed class ProgressService
    {
        private readonly IProgressStorage _storage;
        public PlayerProgress Data { get; private set; }

        public ProgressService(IProgressStorage storage)
        {
            _storage = storage;
            Data = storage.Load() ?? new PlayerProgress();
        }

        /// <summary>Registra o fim (ou abandono) de uma tentativa e salva. Retorna os fragmentos obtidos.</summary>
        public int RecordAttempt(LevelData level, SessionStats stats, bool completed)
        {
            int fragments = ProgressRecorder.RecordAttempt(Data, level, stats, completed);
            Save();
            return fragments;
        }

        public void Save() => _storage.Save(Data);

        public void ResetAll()
        {
            _storage.Delete();
            Data = new PlayerProgress();
        }
    }
}
