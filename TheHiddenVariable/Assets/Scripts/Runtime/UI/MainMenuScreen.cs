using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Tela inicial: continuar, escolher câmara, sair. Sem aparência de aplicativo escolar (GDD 2.2).</summary>
    public sealed class MainMenuScreen : MonoBehaviour
    {
        private void Start()
        {
            GameServices.Initialize();
            var config = GameConfig.Instance;
            if (Camera.main != null && config != null && config.theme != null)
            {
                Camera.main.clearFlags = CameraClearFlags.SolidColor;
                Camera.main.backgroundColor = config.theme.background;
            }

            var root = UiKit.CreateScreen(gameObject);
            if (root == null) return;

            var center = UiKit.El("hv-fill", "hv-center", "hv-col");
            center.Add(UiKit.Text("THE HIDDEN VARIABLE", "hv-title"));
            center.Add(UiKit.Text("THE ARCHIVE", "hv-subtitle"));

            var progress = GameServices.Progress?.Data;
            bool hasProgress = progress != null && !string.IsNullOrEmpty(progress.lastLevelId);
            center.Add(UiKit.Btn(Strings.Get(hasProgress ? "ui.continue" : "ui.play"), () =>
            {
                var catalog = config != null ? config.catalog : null;
                string id = null;
                if (catalog != null)
                {
                    // Continua na primeira fase liberada e não concluída.
                    foreach (var l in catalog.AllLevels)
                        if (catalog.IsUnlocked(l.LevelId, progress) && (progress == null || !progress.IsCompleted(l.LevelId))) { id = l.LevelId; break; }
                    if (id == null && catalog.First != null) id = catalog.First.LevelId;
                }
                SceneFlow.PlayLevel(id);
            }, "hv-button--accent"));
            center.Add(UiKit.Btn(Strings.Get("ui.levels"), SceneFlow.GoToLevelSelect));
            center.Add(UiKit.Btn(Strings.Get("ui.quit"), Quit));
            root.Add(center);
        }

        private static void Quit()
        {
#if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
#else
            Application.Quit();
#endif
        }

        private void OnGUI()
        {
            if (GameConfig.IsReady) return;
            GUI.Box(new Rect(40, 40, Screen.width - 80, 120), Strings.Get("ui.setup_missing"));
        }
    }
}
