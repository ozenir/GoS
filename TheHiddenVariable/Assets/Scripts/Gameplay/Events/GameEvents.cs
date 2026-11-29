using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Eventos emitidos pela simulação. A camada Unity (Views, áudio, UI) só OBSERVA estes eventos
    /// para animar e dar feedback — nunca decide regras. Isso mantém o jogo testável sem a Unity.
    /// </summary>
    public abstract class GameEvent { }

    public sealed class EntityMoved : GameEvent
    {
        public int EntityId; public GridPos From; public GridPos To; public Direction Direction; public bool Pushed;
    }

    /// <summary>Movimento bloqueado (parede, peça presa, etc.). Usado para um "tranco" visual.</summary>
    public sealed class MoveBlocked : GameEvent
    {
        public int EntityId; public Direction Direction; public string Reason;
    }

    public sealed class EntitySpawned : GameEvent { public int EntityId; }
    public sealed class EntityRemoved : GameEvent { public int EntityId; }
    /// <summary>Valor, segmentos ou estado mudou (a View deve se atualizar).</summary>
    public sealed class EntityChanged : GameEvent { public int EntityId; }

    public sealed class ItemPickedUp : GameEvent { public int EntityId; public int Slot; }
    public sealed class ItemDropped : GameEvent { public int EntityId; public int Slot; public GridPos At; }
    public sealed class InventoryChanged : GameEvent { }

    /// <summary>Peças se conectaram e formaram uma estrutura única.</summary>
    public sealed class PiecesGrouped : GameEvent { public int ResultId; public int[] SourceIds; public Polynomial Value; }

    public sealed class OperationAccepted : GameEvent
    {
        public int MechanismId; public string OperationId; public string Before; public string After;
    }

    public sealed class OperationRejected : GameEvent
    {
        public int MechanismId; public string OperationId; public RejectionReason Reason;
        /// <summary>Chave da "situação" (para o Sistema Eureka contar erros na mesma situação).</summary>
        public string SituationKey;
    }

    /// <summary>A balança mudou de inclinação: &lt;0 pende à direita, 0 equilibrada, &gt;0 pende à esquerda.</summary>
    public sealed class BalanceTilted : GameEvent { public int MechanismId; public int Tilt; }

    public sealed class BalanceSealed : GameEvent { public int MechanismId; }

    public sealed class VariableRevealed : GameEvent { public string Variable; public Rational Value; }

    public sealed class MechanismActivated : GameEvent { public int MechanismId; public string Tag; }

    public sealed class GateStateChanged : GameEvent { public int GateId; public bool Open; }

    /// <summary>Pedido de entrada do jogador (ex.: abrir a tela de seleção de valor de um ValueLock).</summary>
    public sealed class InputRequested : GameEvent { public int MechanismId; public string Kind; }

    /// <summary>O estado inteiro foi substituído (desfazer/reiniciar/carregar) — as Views devem ressincronizar.</summary>
    public sealed class WorldReplaced : GameEvent { public string Cause; }

    public sealed class LevelCompleted : GameEvent { public int Moves; }

    /// <summary>Mensagem contextual para a área E (Feedback) da interface. Key = id de localização.</summary>
    public sealed class FeedbackMessage : GameEvent { public string Key; public string Fallback; }
}
