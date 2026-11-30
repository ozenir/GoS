using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Base para áreas que reagem quando o jogador entra/sai (checkpoint, zona de morte, objetivo, dicas).
    /// Usa o BoxCollider (marcado como Trigger) só para definir o tamanho da área.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public abstract class PlayerZone : MonoBehaviour
    {
        BoxCollider box;
        PlayerController inside;
        readonly Collider[] buffer = new Collider[16];

        protected virtual Color GizmoColor => new Color(0.3f, 0.6f, 1f, 0.6f);

        protected virtual void Awake()
        {
            box = GetComponent<BoxCollider>();
            box.isTrigger = true;
        }

        void FixedUpdate()
        {
            Vector3 center = transform.TransformPoint(box.center);
            Vector3 half = Vector3.Scale(box.size, transform.lossyScale) * 0.5f;
            half = new Vector3(Mathf.Abs(half.x), Mathf.Abs(half.y), Mathf.Abs(half.z));

            int count = Physics.OverlapBoxNonAlloc(center, half, buffer, transform.rotation, ~0, QueryTriggerInteraction.Ignore);
            PlayerController found = null;
            for (int i = 0; i < count && found == null; i++)
                buffer[i].TryGetComponent(out found);

            if (found != null && inside == null)
            {
                inside = found;
                OnPlayerEnter(found);
            }
            else if (found == null && inside != null)
            {
                var player = inside;
                inside = null;
                OnPlayerExit(player);
            }
        }

        protected abstract void OnPlayerEnter(PlayerController player);
        protected virtual void OnPlayerExit(PlayerController player) { }

        protected virtual void OnDrawGizmos()
        {
            var b = GetComponent<BoxCollider>();
            if (b == null) return;
            Gizmos.color = GizmoColor;
            Gizmos.matrix = transform.localToWorldMatrix;
            Gizmos.DrawWireCube(b.center, b.size);
        }
    }
}
