using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Placa de pressão: liga enquanto o jogador ou um bloco empurrável estiver em cima.
    /// Não tem colisor sólido (é só um "tapete"), então blocos deslizam por cima dela normalmente.
    /// </summary>
    public class PressurePlate : SignalSource
    {
        [SerializeField] Vector3 detectionSize = new Vector3(0.9f, 0.6f, 0.9f);
        [SerializeField] bool activatedByPlayer = true;
        [SerializeField] bool activatedByBlocks = true;
        [Tooltip("Se marcado, depois de pressionada a placa fica ligada para sempre.")]
        [SerializeField] bool latch;

        [Header("Visual")]
        [SerializeField] Renderer plateRenderer;
        [SerializeField] Color offColor = new Color(0.85f, 0.65f, 0.15f);
        [SerializeField] Color onColor = new Color(0.3f, 0.9f, 0.35f);
        [SerializeField] float pressDepth = 0.05f;

        readonly Collider[] buffer = new Collider[16];
        Vector3 plateRestLocalPos;

        void Awake()
        {
            if (plateRenderer == null) plateRenderer = GetComponentInChildren<Renderer>();
            if (plateRenderer != null) plateRestLocalPos = plateRenderer.transform.localPosition;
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
                if (activatedByPlayer && c.GetComponentInParent<PlayerController>() != null) pressed = true;
                else if (activatedByBlocks && c.GetComponentInParent<PushableBlock>() != null) pressed = true;
            }
            SetOn(pressed);
        }

        protected override void OnStateChanged(bool on) => UpdateVisual();

        void UpdateVisual()
        {
            if (plateRenderer == null) return;
            MaterialUtil.SetColor(plateRenderer, IsOn ? onColor : offColor);
            if (plateRenderer.transform != transform)
                plateRenderer.transform.localPosition = plateRestLocalPos - (IsOn ? Vector3.up * pressDepth : Vector3.zero);
        }

        protected override void OnDrawGizmos()
        {
            base.OnDrawGizmos();
            Gizmos.color = new Color(1f, 0.8f, 0.2f, 0.5f);
            Gizmos.matrix = Matrix4x4.TRS(transform.position + Vector3.up * (detectionSize.y * 0.5f), transform.rotation, Vector3.one);
            Gizmos.DrawWireCube(Vector3.zero, detectionSize);
        }
    }
}
