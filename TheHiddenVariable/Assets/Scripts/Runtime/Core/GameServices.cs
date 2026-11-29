using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Serviços globais do jogo (localizador simples). Criados automaticamente antes da primeira cena,
    /// então dar Play em QUALQUER cena funciona. Para testes, os serviços podem ser substituídos.
    /// </summary>
    public static class GameServices
    {
        public static GameConfig Config { get; private set; }
        public static ProgressService Progress { get; private set; }
        public static AudioService Audio { get; private set; }

        /// <summary>Fase a abrir quando a cena Gameplay carregar.</summary>
        public static string PendingLevelId { get; set; }

        public static bool IsInitialized { get; private set; }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        private static void Bootstrap()
        {
            // Com "Enter Play Mode Options" (sem domain reload), estáticos sobrevivem: reinicializa sempre.
            IsInitialized = false;
            Initialize();
        }

        public static void Initialize()
        {
            if (IsInitialized) return;
            Config = GameConfig.Instance;
            if (Config == null)
                Debug.LogWarning("[TheHiddenVariable] GameConfig não encontrado. Rode Tools ▸ The Hidden Variable ▸ Configurar Projeto.");

            var go = new GameObject("[Services]");
            Object.DontDestroyOnLoad(go);
            Audio = go.AddComponent<AudioService>();
            Audio.Initialize(Config != null ? Config.audio : null);

            Progress = new ProgressService(new JsonFileProgressStorage());
            IsInitialized = true;
        }

        /// <summary>Substitui o armazenamento (ex.: testes PlayMode sem tocar no disco).</summary>
        public static void OverrideProgressStorage(IProgressStorage storage) => Progress = new ProgressService(storage);
    }
}
