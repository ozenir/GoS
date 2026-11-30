using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// HUD provisório desenhado com OnGUI, no estilo neon:
    /// nome da fase, contador de cristais, tempo, movimentos de blocos, dicas e tela de fim de fase.
    /// Será trocado por uma UI definitiva (UI Toolkit/uGUI) numa etapa futura.
    /// </summary>
    public class SimpleHUD : MonoBehaviour
    {
        [SerializeField] string levelName = "Fase 1";
        [SerializeField] bool showControls = true;

        string message;
        float messageUntil;
        float levelTime;
        int moves;
        float crystalPulse;
        bool completed;

        GUIStyle titleStyle, counterStyle, messageStyle, smallStyle, bigStyle, promptStyle;

        static readonly Color PanelColor = new Color(0.05f, 0.02f, 0.1f, 0.65f);

        const string ControlsText =
            "WASD / Analógico  mover\n" +
            "Espaço / A  pular (segure = mais alto)\n" +
            "Ctrl ou C / B  deslizar\n" +
            "F / X  interagir\n" +
            "Q, E / LB, RB  girar câmera\n" +
            "R / Select  reiniciar sala\n" +
            "H  esconder controles";

        public string LevelName
        {
            get => levelName;
            set => levelName = value;
        }

        void OnEnable()
        {
            GameEvents.MessageShown += OnMessage;
            GameEvents.LevelCompleted += OnCompleted;
            GameEvents.BlockPushed += OnBlockPushed;
            GameEvents.CrystalCollected += OnCrystal;
            GameEvents.LevelReset += OnReset;
        }

        void OnDisable()
        {
            GameEvents.MessageShown -= OnMessage;
            GameEvents.LevelCompleted -= OnCompleted;
            GameEvents.BlockPushed -= OnBlockPushed;
            GameEvents.CrystalCollected -= OnCrystal;
            GameEvents.LevelReset -= OnReset;
        }

        void OnMessage(string text, float duration)
        {
            message = text;
            messageUntil = Time.time + Mathf.Max(0.1f, duration);
        }

        void OnCompleted() => completed = true;
        void OnBlockPushed() => moves++;
        void OnCrystal(int collected, int total) => crystalPulse = 1f;
        void OnReset() => moves = 0;

        void Update()
        {
            if (!completed) levelTime += Time.deltaTime;
            crystalPulse = Mathf.MoveTowards(crystalPulse, 0f, Time.deltaTime * 2.5f);
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb != null && kb.hKey.wasPressedThisFrame) showControls = !showControls;
#else
            if (Input.GetKeyDown(KeyCode.H)) showControls = !showControls;
#endif
        }

        void BuildStyles()
        {
            if (titleStyle != null) return;
            titleStyle = new GUIStyle(GUI.skin.label) { fontSize = 34, fontStyle = FontStyle.Bold };
            titleStyle.normal.textColor = new Color(0.95f, 0.92f, 1f);
            counterStyle = new GUIStyle(titleStyle) { fontSize = 46, alignment = TextAnchor.MiddleLeft };
            counterStyle.normal.textColor = NeonPalette.Amarelo;
            messageStyle = new GUIStyle(GUI.skin.label)
            {
                fontSize = 26, alignment = TextAnchor.MiddleCenter, wordWrap = true, fontStyle = FontStyle.Bold
            };
            messageStyle.normal.textColor = Color.white;
            promptStyle = new GUIStyle(messageStyle);
            promptStyle.normal.textColor = NeonPalette.Ciano;
            smallStyle = new GUIStyle(GUI.skin.label) { fontSize = 17, wordWrap = true };
            smallStyle.normal.textColor = new Color(0.85f, 0.82f, 0.95f);
            bigStyle = new GUIStyle(GUI.skin.label)
            {
                fontSize = 64, alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Bold, wordWrap = true
            };
            bigStyle.normal.textColor = NeonPalette.Ouro;
        }

        void OnGUI()
        {
            BuildStyles();

            // Escala tudo a partir de uma resolução de referência de 1080p
            float scale = Screen.height / 1080f;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1f));
            float w = Screen.width / scale;
            const float h = 1080f;

            // Nome da fase (canto superior esquerdo)
            GUI.Label(new Rect(32, 24, 600, 50), levelName, titleStyle);

            // Cristais (centro superior)
            DrawDiamond(new Vector2(w * 0.5f - 50, 56), 22f * (1f + crystalPulse * 0.4f), NeonPalette.Ciano);
            GUI.Label(new Rect(w * 0.5f - 15, 28, 220, 56), $"{Crystal.Collected}/{Crystal.Total}", counterStyle);

            // Tempo e movimentos (canto superior direito)
            GUI.Label(new Rect(w - 260, 26, 240, 30), $"Tempo  {levelTime:0.0}s", smallStyle);
            GUI.Label(new Rect(w - 260, 52, 240, 30), $"Movimentos  {moves}", smallStyle);

            if (showControls)
            {
                DrawPanel(new Rect(24, h - 230, 400, 206));
                GUI.Label(new Rect(40, h - 220, 380, 190), ControlsText, smallStyle);
            }

            if (!string.IsNullOrEmpty(message) && Time.time < messageUntil)
            {
                float alpha = Mathf.Clamp01((messageUntil - Time.time) / 0.4f);
                Color old = GUI.color;
                GUI.color = new Color(1f, 1f, 1f, alpha);
                DrawPanel(new Rect(w * 0.5f - 460, 110, 920, 110));
                DrawLine(new Rect(w * 0.5f - 460, 218, 920, 3), NeonPalette.Rosa);
                GUI.Label(new Rect(w * 0.5f - 450, 115, 900, 100), message, messageStyle);
                GUI.color = old;
            }

            var player = PlayerController.Instance;
            if (player != null && player.NearbyInteractable != null)
                GUI.Label(new Rect(w * 0.5f - 300, h - 150, 600, 50), $"[F]  {player.NearbyInteractable.Prompt}", promptStyle);

            if (completed)
            {
                DrawLine(new Rect(0, 0, w, h), new Color(0.03f, 0.01f, 0.07f, 0.75f));
                GUI.Label(new Rect(0, h * 0.5f - 140, w, 100), "Fase concluída!", bigStyle);
                GUI.Label(new Rect(0, h * 0.5f - 20, w, 50),
                    $"Tempo {levelTime:0.00}s   ·   Cristais {Crystal.Collected}/{Crystal.Total}   ·   Movimentos {moves}", messageStyle);
            }
        }

        static void DrawPanel(Rect r)
        {
            Color old = GUI.color;
            GUI.color = new Color(PanelColor.r, PanelColor.g, PanelColor.b, PanelColor.a * old.a);
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = old;
        }

        static void DrawLine(Rect r, Color c)
        {
            Color old = GUI.color;
            GUI.color = new Color(c.r, c.g, c.b, c.a * old.a);
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = old;
        }

        /// <summary>Desenha um losango (ícone de cristal) girando um quadrado em 45°.</summary>
        static void DrawDiamond(Vector2 center, float size, Color color)
        {
            Matrix4x4 old = GUI.matrix;
            GUI.matrix = old * Matrix4x4.Translate(center) * Matrix4x4.Rotate(Quaternion.Euler(0f, 0f, 45f))
                         * Matrix4x4.Translate(-(Vector3)center);
            DrawLine(new Rect(center.x - size * 0.5f, center.y - size * 0.5f, size, size), color);
            float inner = size * 0.45f;
            DrawLine(new Rect(center.x - inner * 0.5f, center.y - inner * 0.5f, inner, inner), new Color(0.85f, 1f, 1f));
            GUI.matrix = old;
        }
    }
}
