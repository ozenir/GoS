using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Controla o brilho neon de um ou mais renderers (e opcionalmente de uma luz):
    /// pulsação suave e transição entre "apagado" e "aceso" (ex.: placa pressionada).
    /// </summary>
    public class NeonGlow : MonoBehaviour
    {
        [SerializeField] Renderer[] renderers;
        [SerializeField] Color color = Color.cyan;
        [SerializeField] float offIntensity = 0.8f;
        [SerializeField] float onIntensity = 3.5f;
        [SerializeField] bool startOn = true;
        [SerializeField] float pulseAmount = 0.15f;
        [SerializeField] float pulseSpeed = 2.5f;
        [SerializeField] float transitionSpeed = 10f;

        [Header("Luz opcional")]
        [SerializeField] Light glowLight;
        [SerializeField] float lightOffIntensity = 0.4f;
        [SerializeField] float lightOnIntensity = 2.5f;

        bool on;
        float current;
        float phase;

        public bool IsOn => on;

        void Awake()
        {
            on = startOn;
            current = on ? onIntensity : offIntensity;
            phase = Random.value * 10f;
            if (renderers == null || renderers.Length == 0) renderers = GetComponentsInChildren<Renderer>();
            Apply();
        }

        public void Configure(Renderer[] targets, Color glowColor, bool initiallyOn, Light light = null,
                              float offI = 0.8f, float onI = 3.5f)
        {
            renderers = targets;
            color = glowColor;
            startOn = initiallyOn;
            glowLight = light;
            offIntensity = offI;
            onIntensity = onI;
        }

        public void SetOn(bool value) => on = value;

        public void SetColor(Color glowColor)
        {
            color = glowColor;
            if (glowLight != null) glowLight.color = glowColor;
        }

        void Update()
        {
            float target = on ? onIntensity : offIntensity;
            current = Mathf.MoveTowards(current, target, transitionSpeed * Time.deltaTime);
            Apply();
        }

        void Apply()
        {
            float pulse = 1f + Mathf.Sin((Time.time + phase) * pulseSpeed) * pulseAmount;
            Color hdr = color * (current * pulse);
            if (renderers != null)
                foreach (var r in renderers) MaterialUtil.SetEmission(r, hdr);

            if (glowLight != null)
            {
                float t = Mathf.InverseLerp(offIntensity, onIntensity, current);
                glowLight.intensity = Mathf.Lerp(lightOffIntensity, lightOnIntensity, t) * pulse;
            }
        }
    }
}
