using UnityEngine;

namespace ParkourIso
{
    /// <summary>Alavanca: o jogador aperta Interagir perto dela para ligar/desligar.</summary>
    public class Lever : SignalSource, IInteractable
    {
        [SerializeField] bool startsOn;
        [SerializeField] Transform handle;
        [SerializeField] float handleAngle = 35f;
        [SerializeField] Renderer indicator;
        [SerializeField] Color offColor = new Color(0.85f, 0.25f, 0.2f);
        [SerializeField] Color onColor = new Color(0.3f, 0.9f, 0.35f);

        float currentAngle;

        public string Prompt => IsOn ? "Desligar alavanca" : "Ligar alavanca";

        void Awake()
        {
            if (handle == null) handle = transform.Find("Alavanca");
            currentAngle = startsOn ? handleAngle : -handleAngle;
        }

        protected override void Start()
        {
            SetOn(startsOn);
            UpdateIndicator();
            base.Start();
        }

        public void Interact(PlayerController player) => SetOn(!IsOn);

        protected override void OnStateChanged(bool on) => UpdateIndicator();

        void UpdateIndicator()
        {
            if (indicator == null) return;
            Color c = IsOn ? onColor : offColor;
            MaterialUtil.SetColor(indicator, c);
            MaterialUtil.SetEmission(indicator, c * 3f);
        }

        void Update()
        {
            if (handle == null) return;
            float target = IsOn ? handleAngle : -handleAngle;
            currentAngle = Mathf.MoveTowards(currentAngle, target, 300f * Time.deltaTime);
            handle.localRotation = Quaternion.Euler(currentAngle, 0f, 0f);
        }
    }
}
