using UnityEngine;

namespace ParkourIso
{
    /// <summary>Fim da fase.</summary>
    public class LevelGoal : PlayerZone
    {
        bool done;
        protected override Color GizmoColor => new Color(1f, 0.85f, 0.2f, 0.8f);

        protected override void OnPlayerEnter(PlayerController player)
        {
            if (done) return;
            done = true;
            GameEvents.CompleteLevel();
        }
    }
}
