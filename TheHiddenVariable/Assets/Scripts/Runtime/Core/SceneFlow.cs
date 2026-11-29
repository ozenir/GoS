using UnityEngine.SceneManagement;

namespace HiddenVariable.Runtime
{
    /// <summary>Nomes e navegação entre cenas (GDD 12.3: MainMenu, LevelSelect, Gameplay).</summary>
    public static class SceneFlow
    {
        public const string MainMenu = "MainMenu";
        public const string LevelSelect = "LevelSelect";
        public const string Gameplay = "Gameplay";

        public static void GoToMainMenu() => SceneManager.LoadScene(MainMenu);
        public static void GoToLevelSelect() => SceneManager.LoadScene(LevelSelect);

        public static void PlayLevel(string levelId)
        {
            GameServices.PendingLevelId = levelId;
            SceneManager.LoadScene(Gameplay);
        }
    }
}
