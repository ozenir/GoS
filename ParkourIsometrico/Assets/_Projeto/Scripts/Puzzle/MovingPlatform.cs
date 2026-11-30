using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Plataforma que se move entre pontos. O jogador é carregado automaticamente.
    /// Patrol: vai e volta pelos pontos enquanto ativa (ou sempre, se "Always Active").
    /// TwoState: ativa vai para o último ponto; desativada volta para o primeiro (elevador/ponte).
    /// </summary>
    [DefaultExecutionOrder(-100)]
    public class MovingPlatform : Activatable
    {
        public enum Mode { Patrol, TwoState }

        [SerializeField] Mode mode = Mode.Patrol;
        [SerializeField] bool alwaysActive;
        [Tooltip("Pontos relativos à posição inicial. O primeiro normalmente é (0,0,0).")]
        [SerializeField] Vector3[] waypoints = { Vector3.zero, new Vector3(0f, 0f, 6f) };
        [SerializeField] float speed = 3f;
        [SerializeField] float waitTime = 0.6f;

        Vector3 origin;
        int index;
        int direction = 1;
        float waitUntil;
        bool originSet;

        bool Running => alwaysActive || IsActive;

        void Awake()
        {
            origin = transform.position;
            originSet = true;
        }

        public void Configure(Mode newMode, bool always, Vector3[] points, float moveSpeed, float wait)
        {
            mode = newMode;
            alwaysActive = always;
            waypoints = points;
            speed = moveSpeed;
            waitTime = wait;
        }

        void Update()
        {
            if (waypoints == null || waypoints.Length == 0) return;

            if (mode == Mode.TwoState)
            {
                Vector3 goal = origin + (IsActive ? waypoints[waypoints.Length - 1] : waypoints[0]);
                transform.position = Vector3.MoveTowards(transform.position, goal, speed * Time.deltaTime);
                return;
            }

            if (!Running || Time.time < waitUntil || waypoints.Length < 2) return;

            Vector3 target = origin + waypoints[index];
            transform.position = Vector3.MoveTowards(transform.position, target, speed * Time.deltaTime);
            if ((transform.position - target).sqrMagnitude < 1e-6f)
            {
                waitUntil = Time.time + waitTime;
                if (index + direction >= waypoints.Length || index + direction < 0) direction = -direction;
                index += direction;
            }
        }

        void OnDrawGizmos()
        {
            if (waypoints == null || waypoints.Length == 0) return;
            Vector3 basePos = originSet ? origin : transform.position;
            Gizmos.color = Color.cyan;
            for (int i = 0; i < waypoints.Length; i++)
            {
                Vector3 p = basePos + waypoints[i];
                Gizmos.DrawWireCube(p, transform.lossyScale);
                if (i > 0) Gizmos.DrawLine(basePos + waypoints[i - 1], p);
            }
        }
    }
}
