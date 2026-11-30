using System.Collections;
using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Cristal coletável. Colocado em lugares que pedem um movimento de parkour a mais
    /// (no meio da chaminé, dentro do túnel, sobre o abismo...), recompensando a exploração.
    /// </summary>
    public class Crystal : PlayerZone
    {
        public static int Total { get; private set; }
        public static int Collected { get; private set; }

        [SerializeField] Transform visual;
        [SerializeField] float collectDuration = 0.3f;

        bool collected;

        protected override Color GizmoColor => new Color(0.2f, 0.9f, 1f, 0.8f);

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        static void ResetCounters()
        {
            Total = 0;
            Collected = 0;
        }

        protected override void Awake()
        {
            base.Awake();
            if (visual == null && transform.childCount > 0) visual = transform.GetChild(0);
            Total++;
        }

        void OnDestroy()
        {
            Total = Mathf.Max(0, Total - 1);
            if (collected) Collected = Mathf.Max(0, Collected - 1);
        }

        protected override void OnPlayerEnter(PlayerController player)
        {
            if (collected) return;
            collected = true;
            Collected++;
            GameEvents.NotifyCrystalCollected(Collected, Total);
            StartCoroutine(CollectAnimation());
        }

        IEnumerator CollectAnimation()
        {
            if (visual != null)
            {
                Vector3 startScale = visual.localScale;
                float t = 0f;
                while (t < 1f)
                {
                    t += Time.deltaTime / collectDuration;
                    float s = t < 0.4f ? Mathf.Lerp(1f, 1.6f, t / 0.4f) : Mathf.Lerp(1.6f, 0f, (t - 0.4f) / 0.6f);
                    visual.localScale = startScale * s;
                    visual.Rotate(0f, 720f * Time.deltaTime, 0f, Space.World);
                    yield return null;
                }
            }
            gameObject.SetActive(false);
        }
    }
}
