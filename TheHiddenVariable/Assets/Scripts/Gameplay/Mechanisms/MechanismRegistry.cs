using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Comportamento de um tipo de mecanismo. Regras são SEM estado (o estado fica em <see cref="MechanismState"/>),
    /// então uma única instância atende todos os mecanismos daquele tipo.
    /// Para criar um mecanismo novo: crie um MechanismState, uma regra herdando desta classe
    /// e registre-a em <see cref="MechanismRegistry.CreateDefault"/>.
    /// </summary>
    public abstract class MechanismRule
    {
        public abstract EntityKind Kind { get; }

        /// <summary>Jogador pressionou "Interagir" olhando para o mecanismo.</summary>
        public virtual CommandResult Interact(GameContext ctx, Entity mechanism, Entity actor) => CommandResult.NoChange();

        /// <summary>Uma entidade entrou em alguma célula (chamado para todos os mecanismos).</summary>
        public virtual void OnEntityEntered(GameContext ctx, Entity mechanism, Entity entity) { }

        /// <summary>A entidade pode sair da posição atual? (ex.: peça presa numa balança selada)</summary>
        public virtual bool CanLeave(GameContext ctx, Entity mechanism, Entity entity) => true;

        /// <summary>Uma peça travada por este mecanismo foi perturbada (empurrada/coletada).</summary>
        public virtual void OnLockedPieceDisturbed(GameContext ctx, Entity mechanism, Entity piece) { }

        /// <summary>Atualização após cada passo aplicado (placas, inclinação, condições de portas…).</summary>
        public virtual void Refresh(GameContext ctx, Entity mechanism) { }

        /// <summary>Operação nomeada vinda da interface (ex.: "remove_equal_amount" com argumento "4").</summary>
        public virtual CommandResult Operate(GameContext ctx, Entity mechanism, string operationId, string argument) =>
            CommandResult.NoChange();

        protected static void Activated(GameContext ctx, Entity mechanism)
        {
            mechanism.Mechanism.Activations++;
            if (!string.IsNullOrEmpty(mechanism.Tag)) ctx.World.ActivationLog.Add(mechanism.Tag);
            ctx.Emit(new MechanismActivated { MechanismId = mechanism.Id, Tag = mechanism.Tag });
        }
    }

    public sealed class MechanismRegistry
    {
        private readonly Dictionary<EntityKind, MechanismRule> _rules = new Dictionary<EntityKind, MechanismRule>();

        public void Register(MechanismRule rule) => _rules[rule.Kind] = rule;

        public MechanismRule For(EntityKind kind) => _rules.TryGetValue(kind, out var r) ? r : null;

        public static MechanismRegistry CreateDefault()
        {
            var r = new MechanismRegistry();
            r.Register(new BalanceRule());
            r.Register(new GrouperRule());
            r.Register(new DividerRule());
            r.Register(new MultiplierRule());
            r.Register(new PortalRule());
            r.Register(new GateRule());
            r.Register(new ValueLockRule());
            r.Register(new PressurePlateRule());
            return r;
        }

        private IEnumerable<(Entity mech, MechanismRule rule)> Active(WorldState w) =>
            w.Entities.Values.Where(e => e.Mechanism != null)
                .OrderBy(e => e.Id)
                .Select(e => (e, For(e.Kind)))
                .Where(t => t.Item2 != null)
                .ToList();

        public bool CanLeave(GameContext ctx, Entity entity)
        {
            foreach (var (mech, rule) in Active(ctx.World))
                if (!rule.CanLeave(ctx, mech, entity)) return false;
            return true;
        }

        public void NotifyEntered(GameContext ctx, Entity entity)
        {
            foreach (var (mech, rule) in Active(ctx.World)) rule.OnEntityEntered(ctx, mech, entity);
        }

        public void NotifyLockedPieceDisturbed(GameContext ctx, Entity piece)
        {
            foreach (var (mech, rule) in Active(ctx.World)) rule.OnLockedPieceDisturbed(ctx, mech, piece);
        }

        public void RefreshAll(GameContext ctx)
        {
            // Duas passadas: placas/balanças primeiro, portas por último (dependem das outras).
            foreach (var (mech, rule) in Active(ctx.World)) if (mech.Kind != EntityKind.Gate) rule.Refresh(ctx, mech);
            foreach (var (mech, rule) in Active(ctx.World)) if (mech.Kind == EntityKind.Gate) rule.Refresh(ctx, mech);
        }
    }
}
