using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// HUD provisório (greybox) desenhado com OnGUI: mensagens, dica de interação, cronômetro e tela de fim de fase.
    /// Será trocado por uma UI de verdade (UI Toolkit/uGUI) numa etapa futura.
    /// </summary>
    public class SimpleHUD : MonoBehaviour
    {
        [SerializeField] bool showControls = true;

        string message;
        float messageUntil;
        float messageDuration = 1f;
        float levelTime;
        bool completed;

        GUIStyle messageStyle, smallStyle, bigStyle, boxStyle;

        const string ControlsText =
            "WASD / Analógico: mover\n" +
            "Espaço / A: pular (segure = mais alto)\n" +
            "Ctrl ou C / B: deslizar\n" +
            "F / X: interagir\n" +
            "Q, E / LB, RB: girar câmera\n" +
            "R / Select: reiniciar sala\n" +
            "H: esconder controles";

        void OnEnable()
        {
            GameEvents.MessageShown += OnMessage;
            GameEvents.LevelCompleted += OnCompleted;
        }

        void OnDisable()
        {
            GameEvents.MessageShown -= OnMessage;
            GameEvents.LevelCompleted -= OnCompleted;
        }

        void OnMessage(string text, float duration)
        {
            message = text;
            messageDuration = Mathf.Max(0.1f, duration);
            messageUntil = Time.time + messageDuration;
        }

        void OnCompleted() => completed = true;

        void Update()
        {
            if (!completed) levelTime += Time.deltaTime;
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb != null && kb.hKey.wasPressedThisFrame) showControls = !showControls;
#else
            if (Input.GetKeyDown(KeyCode.H)) showControls = !showControls;
#endif
        }

        void BuildStyles()
        {
            if (messageStyle != null) return;
            messageStyle = new GUIStyle(GUI.skin.label)
            {
                fontSize = 28, alignment = TextAnchor.MiddleCenter, wordWrap = true, fontStyle = FontStyle.Bold
            };
            smallStyle = new GUIStyle(GUI.skin.label) { fontSize = 16, wordWrap = true };
            bigStyle = new GUIStyle(GUI.skin.label)
            {
                fontSize = 48, alignment = TextAnchor.MiddleCenter, fontStyle = FontStyle.Bold, wordWrap = true
            };
            boxStyle = new GUIStyle(GUI.skin.box);
        }

        void OnGUI()
        {
            BuildStyles();

            // Escala tudo a partir de uma resolução de referência de 1080p
            float scale = Screen.height / 1080f;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1f));
            float w = Screen.width / scale;
            const float h = 1080f;

            if (showControls)
            {
                GUI.Box(new Rect(16, 16, 380, 190), GUIContent.none, boxStyle);
                GUI.Label(new Rect(28, 24, 360, 180), ControlsText, smallStyle);
            }

            GUI.Label(new Rect(w - 220, 16, 200, 30), $"Tempo: {levelTime:0.0}s", smallStyle);

            if (!string.IsNullOrEmpty(message) && Time.time < messageUntil)
            {
                float remaining = messageUntil - Time.time;
                float alpha = Mathf.Clamp01(remaining / 0.4f);
                Color old = GUI.color;
                GUI.color = new Color(0f, 0f, 0f, 0.55f * alpha);
                GUI.DrawTexture(new Rect(w * 0.5f - 450, 120, 900, 110), Texture2D.whiteTexture);
                GUI.color = new Color(1f, 1f, 1f, alpha);
                GUI.Label(new Rect(w * 0.5f - 440, 125, 880, 100), message, messageStyle);
                GUI.color = old;
            }

            var player = PlayerController.Instance;
            if (player != null && player.NearbyInteractable != null)
                GUI.Label(new Rect(w * 0.5f - 300, h - 140, 600, 50), $"[F] {player.NearbyInteractable.Prompt}", messageStyle);

            if (completed)
            {
                Color old = GUI.color;
                GUI.color = new Color(0f, 0f, 0f, 0.6f);
                GUI.DrawTexture(new Rect(0, 0, w, h), Texture2D.whiteTexture);
                GUI.color = old;
                GUI.Label(new Rect(0, h * 0.5f - 120, w, 100), "Fase concluída!", bigStyle);
                GUI.Label(new Rect(0, h * 0.5f - 10, w, 60), $"Tempo: {levelTime:0.00}s", messageStyle);
            }
        }
    }
}
