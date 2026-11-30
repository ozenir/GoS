using UnityEngine;

namespace ParkourIso
{
    /// <summary>Salva o ponto de renascimento quando o jogador passa por aqui.</summary>
    public class Checkpoint : PlayerZone
    {
        [SerializeField] Renderer flag;
        [SerializeField] Color inactiveColor = new Color(0.4f, 0.4f, 0.5f);
        [SerializeField] Color activeColor = new Color(0.2f, 0.7f, 1f);

        bool activated;

        protected override Color GizmoColor => new Color(0.2f, 0.7f, 1f, 0.8f);

        protected override void Awake()
        {
            base.Awake();
            SetFlagColor(inactiveColor, 0.4f);
        }

        void SetFlagColor(Color c, float glow)
        {
            if (flag == null) return;
            MaterialUtil.SetColor(flag, c);
            MaterialUtil.SetEmission(flag, c * glow);
        }

        public void SetFlag(Renderer r) => flag = r;

        protected override void OnPlayerEnter(PlayerController player)
        {
            player.SetCheckpoint(transform.position, transform.rotation);
            if (activated) return;
            activated = true;
            SetFlagColor(activeColor, 3f);
            GameEvents.ShowMessage("Checkpoint!", 1.5f);
        }
    }
}
