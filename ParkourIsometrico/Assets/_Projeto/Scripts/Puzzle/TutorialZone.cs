using UnityEngine;

namespace ParkourIso
{
    /// <summary>Mostra uma dica na tela quando o jogador entra na área.</summary>
    public class TutorialZone : PlayerZone
    {
        [TextArea(2, 4)]
        [SerializeField] string message = "Dica";
        [SerializeField] float duration = 5f;
        [SerializeField] bool onlyOnce = true;

        bool shown;
        protected override Color GizmoColor => new Color(0.6f, 1f, 0.6f, 0.5f);

        public void Configure(string text, float seconds = 5f)
        {
            message = text;
            duration = seconds;
        }

        protected override void OnPlayerEnter(PlayerController player)
        {
            if (onlyOnce && shown) return;
            shown = true;
            GameEvents.ShowMessage(message, duration);
        }
    }
}
