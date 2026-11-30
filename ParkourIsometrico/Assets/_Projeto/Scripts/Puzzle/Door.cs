using UnityEngine;

namespace ParkourIso
{
    /// <summary>Porta/portão que desliza até a posição aberta quando ativada.</summary>
    [DefaultExecutionOrder(-100)]
    public class Door : Activatable
    {
        [Tooltip("Deslocamento (em espaço local do pai) quando aberta. Ex.: (0,-4,0) afunda no chão.")]
        [SerializeField] Vector3 openOffset = new Vector3(0f, -4f, 0f);
        [SerializeField] float speed = 5f;

        Vector3 closedLocalPos;

        void Awake() => closedLocalPos = transform.localPosition;

        void Update()
        {
            Vector3 target = IsActive ? closedLocalPos + openOffset : closedLocalPos;
            transform.localPosition = Vector3.MoveTowards(transform.localPosition, target, speed * Time.deltaTime);
        }

        public void Configure(Vector3 offset, float moveSpeed)
        {
            openOffset = offset;
            speed = moveSpeed;
        }

        void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.green;
            Vector3 basePos = Application.isPlaying && transform.parent != null
                ? transform.parent.TransformPoint(closedLocalPos)
                : transform.position;
            Vector3 openPos = transform.parent != null
                ? basePos + transform.parent.TransformVector(openOffset)
                : basePos + openOffset;
            Gizmos.DrawWireCube(openPos, transform.lossyScale);
        }
    }
}
