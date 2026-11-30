using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Câmera ortográfica isométrica que segue o jogador.
    /// Q/E (ou LB/RB) giram a visão em passos de 90°, útil para enxergar puzzles por outro ângulo.
    /// </summary>
    [DefaultExecutionOrder(100)]
    [RequireComponent(typeof(Camera))]
    public class IsometricCamera : MonoBehaviour
    {
        public static IsometricCamera Main { get; private set; }

        [SerializeField] Transform target;
        [SerializeField] Vector3 targetOffset = new Vector3(0f, 1f, 0f);

        [Header("Ângulo isométrico")]
        [Tooltip("Inclinação vertical. 30° = isométrico clássico de jogos, 35.26° = isométrico 'verdadeiro'.")]
        [SerializeField] float pitch = 35f;
        [SerializeField] float startYaw = 45f;
        [SerializeField] float distance = 30f;
        [SerializeField] float orthographicSize = 7.5f;

        [Header("Movimento")]
        [SerializeField] float followSmoothTime = 0.15f;
        [SerializeField] bool allowRotation = true;
        [SerializeField] float rotationSpeed = 360f;

        Camera cam;
        float currentYaw;
        float targetYaw;
        Vector3 focus;
        Vector3 focusVelocity;

        /// <summary>Ângulo usado para converter o direcional em direção no mundo (o ângulo final da rotação).</summary>
        public float InputYaw => targetYaw;

        public Transform Target
        {
            get => target;
            set
            {
                target = value;
                if (!Application.isPlaying) currentYaw = targetYaw = startYaw;
                SnapToTarget();
            }
        }

        void Awake()
        {
            Main = this;
            cam = GetComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = orthographicSize;
            cam.nearClipPlane = 0.1f;
            cam.farClipPlane = distance * 4f;
            currentYaw = targetYaw = startYaw;
        }

        void Start()
        {
            if (target == null && PlayerController.Instance != null) target = PlayerController.Instance.transform;
            SnapToTarget();
        }

        void OnDestroy()
        {
            if (Main == this) Main = null;
        }

        void LateUpdate()
        {
            if (allowRotation)
            {
                if (GameInput.CameraLeftPressed) targetYaw -= 90f;
                if (GameInput.CameraRightPressed) targetYaw += 90f;
            }
            currentYaw = Mathf.MoveTowardsAngle(currentYaw, targetYaw, rotationSpeed * Time.deltaTime);

            if (target != null)
                focus = Vector3.SmoothDamp(focus, target.position + targetOffset, ref focusVelocity, followSmoothTime);

            Apply();
        }

        public void SnapToTarget()
        {
            if (target != null) focus = target.position + targetOffset;
            focusVelocity = Vector3.zero;
            Apply();
        }

        void Apply()
        {
            Quaternion rotation = Quaternion.Euler(pitch, currentYaw, 0f);
            transform.SetPositionAndRotation(focus - rotation * Vector3.forward * distance, rotation);
        }

        void OnValidate()
        {
            if (cam == null) cam = GetComponent<Camera>();
            if (cam != null)
            {
                cam.orthographic = true;
                cam.orthographicSize = orthographicSize;
            }
        }
    }
}
