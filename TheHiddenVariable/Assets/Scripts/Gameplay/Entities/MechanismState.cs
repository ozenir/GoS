using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Estado (dados) de um mecanismo. A LÓGICA fica nas regras em <c>Mechanisms/</c>,
    /// para que o estado possa ser clonado (desfazer) e salvo sem carregar comportamento.
    /// </summary>
    public abstract class MechanismState
    {
        /// <summary>Quantas vezes foi ativado com sucesso.</summary>
        public int Activations;

        public abstract MechanismState Clone();

        protected T CloneBase<T>() where T : MechanismState => (T)MemberwiseClone();
    }

    /// <summary>Equilibrador: dois pratos (conjuntos de células) e contrapesos fixos opcionais.</summary>
    public sealed class BalanceState : MechanismState
    {
        public List<GridPos> LeftPan = new List<GridPos>();
        public List<GridPos> RightPan = new List<GridPos>();
        public Polynomial LeftCounterweight = Polynomial.Zero;
        public Polynomial RightCounterweight = Polynomial.Zero;
        /// <summary>Selado: as peças nos pratos ficam presas e só operações nos dois lados são permitidas.</summary>
        public bool Sealed;
        /// <summary>Peças retiradas pelas operações (nunca são destruídas — restrição do GDD).</summary>
        public List<Entity> Tray = new List<Entity>();
        /// <summary>Histórico de operações aceitas (para auditoria / perfil de domínio).</summary>
        public List<string> AppliedOperations = new List<string>();
        public string RevealedVariable;
        /// <summary>Última inclinação informada às Views (evita eventos repetidos).</summary>
        public int LastTilt;

        public List<GridPos> Pan(Side side) => side == Side.Left ? LeftPan : RightPan;
        public Polynomial Counterweight(Side side) => side == Side.Left ? LeftCounterweight : RightCounterweight;

        public void SetCounterweight(Side side, Polynomial p)
        {
            if (side == Side.Left) LeftCounterweight = p; else RightCounterweight = p;
        }

        public override MechanismState Clone()
        {
            var c = CloneBase<BalanceState>();
            c.LeftPan = new List<GridPos>(LeftPan);
            c.RightPan = new List<GridPos>(RightPan);
            c.Tray = Tray.Select(e => e.Clone()).ToList();
            c.AppliedOperations = new List<string>(AppliedOperations);
            return c;
        }
    }

    /// <summary>Agrupador: reúne peças compatíveis que estão na sua zona.</summary>
    public sealed class GrouperState : MechanismState
    {
        public List<GridPos> Zone = new List<GridPos>();
        public override MechanismState Clone()
        {
            var c = CloneBase<GrouperState>();
            c.Zone = new List<GridPos>(Zone);
            return c;
        }
    }

    /// <summary>Divisor: separa a estrutura da entrada em N partes iguais nas saídas (N = número de saídas).</summary>
    public sealed class DividerState : MechanismState
    {
        public GridPos Input;
        public List<GridPos> Outputs = new List<GridPos>();
        public override MechanismState Clone()
        {
            var c = CloneBase<DividerState>();
            c.Outputs = new List<GridPos>(Outputs);
            return c;
        }
    }

    /// <summary>Multiplicador: replica a estrutura inteira da entrada <see cref="Factor"/> vezes.</summary>
    public sealed class MultiplierState : MechanismState
    {
        public GridPos Input;
        public GridPos Output;
        public int Factor = 2;
        public override MechanismState Clone() => CloneBase<MultiplierState>();
    }

    /// <summary>Portal: aplica uma transformação a toda peça que entra na sua célula.</summary>
    public sealed class PortalState : MechanismState
    {
        /// <summary>"negate", "add:&lt;expr&gt;", "scale:&lt;racional&gt;".</summary>
        public string Transform = "negate";
        public override MechanismState Clone() => CloneBase<PortalState>();
    }

    /// <summary>Porta: abre quando a condição é satisfeita.</summary>
    public sealed class GateState : MechanismState
    {
        /// <summary>
        /// Condições (separadas por ';' — todas precisam valer):
        /// "revealed:x" · "solved:&lt;tag&gt;" · "activated:&lt;tag&gt;" · "plates" · "plate:&lt;tag&gt;" ·
        /// "key:&lt;tag&gt;" · "sequence:a,b,c" (ativações nesta ordem).
        /// </summary>
        public string Condition = string.Empty;
        public bool Open;
        public override MechanismState Clone() => CloneBase<GateState>();
    }

    /// <summary>Mecanismo final: o jogador insere o valor descoberto de uma incógnita.</summary>
    public sealed class ValueLockState : MechanismState
    {
        public string Variable = "x";
        public bool Solved;
        public override MechanismState Clone() => CloneBase<ValueLockState>();
    }

    public sealed class PlateState : MechanismState
    {
        public bool Pressed;
        public override MechanismState Clone() => CloneBase<PlateState>();
    }
}
