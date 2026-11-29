using UnityEngine;
using UnityEngine.UIElements;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Configuração central, carregada de Resources ("HiddenVariable/GameConfig").
    /// Assim as cenas não precisam de referências manuais: qualquer cena funciona ao dar Play.
    /// Criada automaticamente por Tools ▸ The Hidden Variable ▸ Configurar Projeto.
    /// </summary>
    [CreateAssetMenu(menuName = "The Hidden Variable/Game Config", fileName = "GameConfig")]
    public sealed class GameConfig : ScriptableObject
    {
        public const string ResourcePath = "HiddenVariable/GameConfig";

        public VisualTheme theme;
        public LevelCatalog catalog;
        [Tooltip("PanelSettings do UI Toolkit (com o tema padrão).")]
        public PanelSettings panelSettings;
        [Tooltip("Folha de estilo USS aplicada a todas as telas.")]
        public StyleSheet styleSheet;
        public AudioLibrary audio;
        public CameraSettings camera = new CameraSettings();

        [Header("Comportamento")]
        [Tooltip("Repetição de movimento ao segurar a tecla (segundos). 0 = sem repetição.")]
        public float moveRepeatDelay = 0.22f;
        [Tooltip("Quantos erros consecutivos na mesma situação disparam o Sistema Eureka.")]
        public int eurekaThreshold = 3;

        private static GameConfig _instance;

        public static GameConfig Instance
        {
            get
            {
                if (_instance == null) _instance = Resources.Load<GameConfig>(ResourcePath);
                return _instance;
            }
        }

        /// <summary>True se o Setup do projeto já foi executado.</summary>
        public static bool IsReady => Instance != null && Instance.theme != null && Instance.panelSettings != null;
    }

    [System.Serializable]
    public sealed class CameraSettings
    {
        [Tooltip("Inclinação da câmera (90 = vista superior pura).")]
        [Range(30f, 90f)] public float pitch = 58f;
        [Tooltip("Rotação ao redor do tabuleiro (0 = frontal; 45 = isométrica).")]
        [Range(-180f, 180f)] public float yaw = 0f;
        [Range(10f, 60f)] public float fieldOfView = 30f;
        public bool orthographic = false;
        [Tooltip("Margem ao redor do tabuleiro, em células.")]
        public float padding = 1.4f;
    }
}
