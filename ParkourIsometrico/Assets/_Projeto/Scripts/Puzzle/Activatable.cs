using System.Collections.Generic;
using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Algo que reage a fontes de sinal (porta, plataforma móvel...).
    /// "Any" = ativa se QUALQUER fonte estiver ligada. "All" = só ativa se TODAS estiverem.
    /// </summary>
    public abstract class Activatable : MonoBehaviour
    {
        public enum Logic { Any, All }

        [SerializeField] Logic logic = Logic.Any;
        [Tooltip("Inverte o resultado (ex.: porta que começa aberta e fecha ao ativar).")]
        [SerializeField] bool inverted;

        readonly List<SignalSource> sources = new List<SignalSource>();
        bool initialized;

        public bool IsActive { get; private set; }

        public Logic SourceLogic
        {
            get => logic;
            set { logic = value; Refresh(); }
        }

        protected virtual void Start() => Refresh();

        internal void Register(SignalSource source)
        {
            if (!sources.Contains(source)) sources.Add(source);
            Refresh();
        }

        internal void Unregister(SignalSource source)
        {
            sources.Remove(source);
            Refresh();
        }

        internal void Refresh()
        {
            bool on;
            if (logic == Logic.Any)
            {
                on = sources.Exists(s => s != null && s.IsOn);
            }
            else
            {
                on = sources.Count > 0 && sources.TrueForAll(s => s != null && s.IsOn);
            }
            if (inverted) on = !on;

            if (initialized && on == IsActive) return;
            initialized = true;
            IsActive = on;
            OnActivationChanged(on);
        }

        protected virtual void OnActivationChanged(bool active) { }
    }
}
