using System.Collections.Generic;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Dicas graduais (GDD 9.1): 1 Observação → 2 Direcionamento → 3 Orientação → 4 Demonstração.
    /// Cada pedido avança um nível. O texto vem da fase; a demonstração (nível 4) é uma animação
    /// identificada por <see cref="HintData.demonstrationId"/> e tocada pela camada visual.
    /// </summary>
    public sealed class HintSystem
    {
        private readonly List<string> _steps = new List<string>();
        public string DemonstrationId { get; }

        /// <summary>Nível da última dica mostrada (0 = nenhuma).</summary>
        public int Level { get; private set; }
        public int Available => _steps.Count;
        public bool HasMore => Level < _steps.Count;

        public HintSystem(HintData data)
        {
            if (data?.steps != null) foreach (var s in data.steps) if (!string.IsNullOrWhiteSpace(s)) _steps.Add(s);
            DemonstrationId = data?.demonstrationId;
        }

        public string Next()
        {
            if (!HasMore) return null;
            return _steps[Level++];
        }

        public void Reset() => Level = 0;
    }

    /// <summary>
    /// Sistema Eureka (GDD 9.2): após N erros consecutivos na MESMA situação, oferece uma intervenção
    /// contextual — sem entregar a resposta numérica.
    /// </summary>
    public sealed class EurekaTracker
    {
        private readonly int _threshold;
        private string _situation;
        private int _count;

        public EurekaTracker(int threshold) { _threshold = threshold < 1 ? 1 : threshold; }

        public int ConsecutiveErrors => _count;

        /// <summary>Registra um erro. Retorna true quando a intervenção deve ser disparada.</summary>
        public bool RegisterError(string situationKey)
        {
            if (situationKey != _situation) { _situation = situationKey; _count = 0; }
            _count++;
            if (_count < _threshold) return false;
            _count = 0; // dispara uma vez a cada N erros
            return true;
        }

        public void RegisterSuccess() { _count = 0; _situation = null; }
        public void Reset() => RegisterSuccess();
    }
}
