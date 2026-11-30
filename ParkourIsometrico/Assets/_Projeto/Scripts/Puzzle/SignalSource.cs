using System.Collections.Generic;
using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Algo que liga/desliga (placa de pressão, alavanca...) e avisa os alvos conectados.
    /// Conecte os alvos arrastando-os para a lista "Targets" no Inspector.
    /// </summary>
    public abstract class SignalSource : MonoBehaviour
    {
        [SerializeField] protected List<Activatable> targets = new List<Activatable>();

        public bool IsOn { get; private set; }

        protected virtual void Start()
        {
            foreach (var target in targets)
                if (target != null) target.Register(this);
        }

        protected virtual void OnDestroy()
        {
            foreach (var target in targets)
                if (target != null) target.Unregister(this);
        }

        protected void SetOn(bool on)
        {
            if (on == IsOn) return;
            IsOn = on;
            OnStateChanged(on);
            foreach (var target in targets)
                if (target != null) target.Refresh();
        }

        protected virtual void OnStateChanged(bool on) { }

        /// <summary>Usado por ferramentas de editor para conectar alvos via código.</summary>
        public void AddTarget(Activatable target)
        {
            if (target != null && !targets.Contains(target)) targets.Add(target);
        }

        protected virtual void OnDrawGizmos()
        {
            Gizmos.color = IsOn ? Color.green : new Color(1f, 0.8f, 0.2f);
            foreach (var target in targets)
                if (target != null) Gizmos.DrawLine(transform.position, target.transform.position);
        }
    }
}
