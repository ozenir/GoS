using UnityEngine;

namespace ParkourIso
{
    /// <summary>Manda o jogador de volta ao último checkpoint.</summary>
    public class KillZone : PlayerZone
    {
        protected override Color GizmoColor => new Color(1f, 0.2f, 0.2f, 0.6f);
        protected override void OnPlayerEnter(PlayerController player) => player.Respawn();
    }
}
