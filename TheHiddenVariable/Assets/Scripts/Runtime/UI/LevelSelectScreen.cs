using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Seleção de câmaras por mundo, com fragmentos obtidos e bloqueio sequencial (MVP).</summary>
    public sealed class LevelSelectScreen : MonoBehaviour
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
            if (root == null || config == null || config.catalog == null) return;

            var progress = GameServices.Progress?.Data;
            var page = UiKit.El("hv-fill", "hv-center", "hv-col");
            page.Add(UiKit.Text(Strings.Get("ui.levels").ToUpperInvariant(), "hv-title"));
            if (progress != null) page.Add(UiKit.Text("FRAGMENTOS: " + progress.AvailableFragments, "hv-subtitle"));

            foreach (var world in config.catalog.worlds)
            {
                page.Add(UiKit.Text(world.displayName, "hv-h2"));
                var grid = UiKit.El("hv-level-grid");
                foreach (var level in world.levels)
                {
                    if (level == null) continue;
                    var data = level.GetData();
                    bool unlocked = config.catalog.IsUnlocked(data.levelId, progress);
                    var rec = progress?.GetLevel(data.levelId);
                    string label = data.order.ToString("00") + "  " + data.name;
                    var card = UiKit.Btn(label, () => SceneFlow.PlayLevel(data.levelId), "hv-level-card");
                    card.SetEnabled(unlocked);
                    string sub = !unlocked ? Strings.Get("ui.locked") : rec != null && rec.completed ? "Fragmentos " + rec.bestFragments + "/3" : "Fragmentos 0/3";
                    card.Add(UiKit.Text(sub, "hv-small"));
                    grid.Add(card);
                }
                page.Add(grid);
            }
            page.Add(UiKit.Btn(Strings.Get("ui.back"), SceneFlow.GoToMainMenu));
            root.Add(page);
        }
    }
}
