using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Placa de pressão: liga enquanto o jogador ou um bloco empurrável estiver em cima.
    /// Placas coloridas só aceitam blocos da mesma cor (estilo "leve o bloco ao alvo certo").
    /// Não tem colisor sólido (é só um "tapete"), então blocos deslizam por cima dela normalmente.
    /// </summary>
    public class PressurePlate : SignalSource
    {
        [SerializeField] Vector3 detectionSize = new Vector3(0.9f, 0.6f, 0.9f);
        [Tooltip("Cor de bloco aceita. 'Qualquer' aceita qualquer bloco.")]
        [SerializeField] PuzzleColor acceptedColor = PuzzleColor.Qualquer;
        [SerializeField] bool activatedByPlayer = true;
        [SerializeField] bool activatedByBlocks = true;
        [Tooltip("Se marcado, depois de pressionada a placa fica ligada para sempre.")]
        [SerializeField] bool latch;

        [Header("Visual")]
        [Tooltip("Parte que afunda ao ser pressionada.")]
        [SerializeField] Transform pressedPart;
        [Tooltip("Brilho neon (opcional). Sem ele, a placa só troca de cor.")]
        [SerializeField] NeonGlow glow;
        [SerializeField] Renderer plateRenderer;
        [SerializeField] Color offColor = new Color(0.85f, 0.65f, 0.15f);
        [SerializeField] Color onColor = new Color(0.3f, 0.9f, 0.35f);
        [SerializeField] float pressDepth = 0.05f;

        readonly Collider[] buffer = new Collider[16];
        Vector3 restLocalPos;

        public PuzzleColor AcceptedColor => acceptedColor;

        public void Configure(PuzzleColor color, bool byPlayer)
        {
            acceptedColor = color;
            activatedByPlayer = byPlayer;
        }

        void Awake()
        {
            if (glow == null) glow = GetComponentInChildren<NeonGlow>();
            if (plateRenderer == null && glow == null) plateRenderer = GetComponentInChildren<Renderer>();
            if (pressedPart == null && plateRenderer != null && plateRenderer.transform != transform)
                pressedPart = plateRenderer.transform;
            if (pressedPart != null) restLocalPos = pressedPart.localPosition;
            UpdateVisual();
        }

        void FixedUpdate()
        {
            if (latch && IsOn) return;

            Vector3 center = transform.position + Vector3.up * (detectionSize.y * 0.5f);
            int count = Physics.OverlapBoxNonAlloc(center, detectionSize * 0.5f, buffer, transform.rotation, ~0, QueryTriggerInteraction.Ignore);
            bool pressed = false;
            for (int i = 0; i < count && !pressed; i++)
            {
                var c = buffer[i];
                if (activatedByPlayer && c.GetComponentInParent<PlayerController>() != null)
                {
                    pressed = true;
                }
                else if (activatedByBlocks)
                {
                    var block = c.GetComponentInParent<PushableBlock>();
                    if (block != null && !block.IsBusy &&
                        (acceptedColor == PuzzleColor.Qualquer || block.Color == acceptedColor))
                        pressed = true;
                }
            }
            SetOn(pressed);
        }

        protected override void OnStateChanged(bool on) => UpdateVisual();

        void UpdateVisual()
        {
            if (glow != null) glow.SetOn(IsOn);
            else if (plateRenderer != null) MaterialUtil.SetColor(plateRenderer, IsOn ? onColor : offColor);

            if (pressedPart != null)
                pressedPart.localPosition = restLocalPos - (IsOn ? Vector3.up * pressDepth : Vector3.zero);
        }

        protected override void OnDrawGizmos()
        {
            base.OnDrawGizmos();
            Gizmos.color = acceptedColor == PuzzleColor.Qualquer ? new Color(1f, 0.8f, 0.2f, 0.5f) : acceptedColor.ToColor();
            Gizmos.matrix = Matrix4x4.TRS(transform.position + Vector3.up * (detectionSize.y * 0.5f), transform.rotation, Vector3.one);
            Gizmos.DrawWireCube(Vector3.zero, detectionSize);
        }
    }
}
