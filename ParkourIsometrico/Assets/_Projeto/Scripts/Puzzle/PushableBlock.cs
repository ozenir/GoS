using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Bloco empurrável em grade (estilo Sokoban): ande contra ele por um instante
    /// e ele desliza uma casa na direção do empurrão, se houver espaço livre.
    /// Cai se ficar sem chão. Se cair no vazio, volta para a posição inicial.
    /// </summary>
    [DefaultExecutionOrder(-100)]
    [RequireComponent(typeof(BoxCollider))]
    public class PushableBlock : MonoBehaviour
    {
        [Tooltip("Tempo empurrando continuamente antes do bloco se mover.")]
        [SerializeField] float pushDelay = 0.2f;
        [SerializeField] float moveDuration = 0.25f;
        [SerializeField] float fallGravity = 30f;
        [Tooltip("Abaixo desta altura o bloco volta para a posição inicial.")]
        [SerializeField] float resetHeight = -20f;
        [Tooltip("Cor do bloco: placas coloridas só aceitam blocos da mesma cor.")]
        [SerializeField] PuzzleColor color = PuzzleColor.Qualquer;

        BoxCollider box;
        Vector3 startPosition;

        bool moving;
        Vector3 moveFrom, moveTo;
        float moveT;

        bool falling;
        float fallTargetY;
        float fallSpeed;

        Vector3 pushDir;
        float pushTimer;
        int lastPushFrame = -10;

        readonly Collider[] buffer = new Collider[16];

        public bool IsBusy => moving || falling;

        public PuzzleColor Color
        {
            get => color;
            set => color = value;
        }

        Vector3 HalfExtents => Vector3.Scale(box.size, transform.lossyScale) * 0.5f;
        Vector3 Center => transform.TransformPoint(box.center);

        void Awake()
        {
            box = GetComponent<BoxCollider>();
            startPosition = transform.position;
        }

        void OnEnable() => GameEvents.LevelReset += ResetBlock;
        void OnDisable() => GameEvents.LevelReset -= ResetBlock;

        void Start() => CheckFall();

        /// <summary>Chamado pelo jogador a cada frame em que ele anda contra o bloco.</summary>
        public void ReceivePush(Vector3 direction)
        {
            if (IsBusy || lastPushFrame == Time.frameCount) return;

            Vector3 cardinal = ToCardinal(direction);
            if (lastPushFrame < Time.frameCount - 1 || cardinal != pushDir) pushTimer = 0f;
            pushDir = cardinal;
            lastPushFrame = Time.frameCount;
            pushTimer += Time.deltaTime;

            if (pushTimer >= pushDelay)
            {
                pushTimer = 0f;
                TryMove(cardinal);
            }
        }

        static Vector3 ToCardinal(Vector3 d)
        {
            return Mathf.Abs(d.x) >= Mathf.Abs(d.z)
                ? new Vector3(Mathf.Sign(d.x), 0f, 0f)
                : new Vector3(0f, 0f, Mathf.Sign(d.z));
        }

        bool TryMove(Vector3 dir)
        {
            Vector3 he = HalfExtents;
            float distance = Mathf.Abs(Vector3.Dot(he * 2f, dir));
            Vector3 targetCenter = Center + dir * distance;

            int count = Physics.OverlapBoxNonAlloc(targetCenter, he * 0.9f, buffer, transform.rotation, ~0, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < count; i++)
                if (buffer[i] != box) return false;

            moving = true;
            moveT = 0f;
            moveFrom = transform.position;
            moveTo = transform.position + dir * distance;
            GameEvents.NotifyBlockPushed();
            return true;
        }

        void Update()
        {
            if (moving)
            {
                moveT += Time.deltaTime / moveDuration;
                transform.position = Vector3.Lerp(moveFrom, moveTo, Mathf.SmoothStep(0f, 1f, moveT));
                if (moveT >= 1f)
                {
                    transform.position = moveTo;
                    moving = false;
                    Physics.SyncTransforms();
                    CheckFall();
                }
            }
            else if (falling)
            {
                fallSpeed += fallGravity * Time.deltaTime;
                Vector3 p = transform.position;
                p.y = Mathf.Max(p.y - fallSpeed * Time.deltaTime, fallTargetY);
                transform.position = p;
                if (p.y <= fallTargetY + 1e-4f)
                {
                    falling = false;
                    if (p.y <= resetHeight) ResetBlock();
                }
            }
        }

        void CheckFall()
        {
            Vector3 he = HalfExtents;
            Vector3 castHalf = he * 0.9f;
            float gap = he.y - castHalf.y;

            if (Physics.BoxCast(Center, castHalf, Vector3.down, out RaycastHit hit, transform.rotation, 200f, ~0, QueryTriggerInteraction.Ignore))
            {
                float drop = hit.distance - gap;
                if (drop > 0.01f)
                {
                    falling = true;
                    fallSpeed = 0f;
                    fallTargetY = transform.position.y - drop;
                }
            }
            else
            {
                falling = true;
                fallSpeed = 0f;
                fallTargetY = resetHeight - 1f;
            }
        }

        public void ResetBlock()
        {
            moving = false;
            falling = false;
            pushTimer = 0f;
            transform.position = startPosition;
            Physics.SyncTransforms();
        }
    }
}
