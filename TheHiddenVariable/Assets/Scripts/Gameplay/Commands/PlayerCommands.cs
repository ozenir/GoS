using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// WASD/setas: vira e anda; empurra o que estiver na frente.
    /// Se o movimento for bloqueado, o jogador ainda assim VIRA para a direção (sem contar movimento).
    /// </summary>
    public sealed class MoveCommand : IGameCommand
    {
        public readonly Direction Direction;
        public MoveCommand(Direction d) { Direction = d; }
        public string Describe() => "Move " + Direction;

        public CommandResult Execute(GameContext ctx)
        {
            var player = ctx.World.Player;
            if (player == null) return CommandResult.NoChange();
            var previousFacing = player.Facing;
            var backup = ctx.World.Clone();
            if (Movement.TryMovePlayer(ctx, player, Direction)) return CommandResult.Applied();

            // Bloqueado: descarta efeitos parciais (ex.: empurrão em cadeia que falhou no meio).
            ctx.World = backup;
            ctx.Events.RemoveAll(e => !(e is MoveBlocked || e is OperationRejected || e is FeedbackMessage));
            if (previousFacing == Direction) return CommandResult.Blocked();
            ctx.World.Player.Facing = Direction;
            ctx.Emit(new EntityChanged { EntityId = ctx.World.PlayerId });
            return CommandResult.AppliedWithoutMove();
        }
    }

    /// <summary>Shift + direção: apenas vira (para interagir com o que está ao lado sem empurrar).</summary>
    public sealed class TurnCommand : IGameCommand
    {
        public readonly Direction Direction;
        public TurnCommand(Direction d) { Direction = d; }
        public string Describe() => "Turn " + Direction;

        public CommandResult Execute(GameContext ctx)
        {
            var player = ctx.World.Player;
            if (player == null || player.Facing == Direction) return CommandResult.NoChange();
            player.Facing = Direction;
            ctx.Emit(new EntityChanged { EntityId = player.Id });
            return CommandResult.AppliedWithoutMove();
        }
    }

    /// <summary>
    /// Espaço: interage com o que está à frente. Prioridade:
    /// mecanismo → coletar peça → soltar o item do espaço selecionado.
    /// </summary>
    public sealed class InteractCommand : IGameCommand
    {
        public readonly int SelectedSlot;
        public InteractCommand(int selectedSlot = -1) { SelectedSlot = selectedSlot; }
        public string Describe() => "Interact";

        public CommandResult Execute(GameContext ctx)
        {
            var w = ctx.World;
            var player = w.Player;
            if (player == null) return CommandResult.NoChange();
            var cell = Movement.FacingCell(player);

            var mechanism = w.At(cell).FirstOrDefault(e => e.Mechanism != null && EntityKinds.IsMechanism(e.Kind) && e.Kind != EntityKind.PressurePlate && e.Kind != EntityKind.Portal);
            if (mechanism != null)
            {
                var rule = ctx.Mechanisms.For(mechanism.Kind);
                if (rule != null) return rule.Interact(ctx, mechanism, player);
            }

            var piece = w.At(cell).FirstOrDefault(e => e.Has(EntityFlags.Pickable));
            if (piece != null) return new PickupCommand(piece.Id).Execute(ctx);

            if (SelectedSlot >= 0 && w.Inventory[SelectedSlot] != null) return new DropCommand(SelectedSlot).Execute(ctx);

            return CommandResult.NoChange();
        }
    }

    public sealed class PickupCommand : IGameCommand
    {
        public readonly int EntityId;
        public PickupCommand(int entityId) { EntityId = entityId; }
        public string Describe() => "Pickup #" + EntityId;

        public CommandResult Execute(GameContext ctx)
        {
            var w = ctx.World;
            var e = w.Get(EntityId);
            if (e == null || !e.Has(EntityFlags.Pickable)) return CommandResult.NoChange();
            if (e.Has(EntityFlags.Locked))
            {
                ctx.Mechanisms.NotifyLockedPieceDisturbed(ctx, e);
                return CommandResult.Blocked();
            }
            if (!ctx.Mechanisms.CanLeave(ctx, e)) return CommandResult.Blocked();
            if (!w.Inventory.TryAdd(e, out int slot))
            {
                ctx.Message("inventory.full", "Inventário cheio.");
                return CommandResult.Blocked();
            }
            w.Remove(e.Id);
            ctx.Emit(new ItemPickedUp { EntityId = e.Id, Slot = slot });
            ctx.Emit(new InventoryChanged());
            return CommandResult.Applied();
        }
    }

    /// <summary>Solta o item de um espaço do inventário na célula à frente do jogador.</summary>
    public sealed class DropCommand : IGameCommand
    {
        public readonly int Slot;
        public DropCommand(int slot) { Slot = slot; }
        public string Describe() => "Drop slot " + Slot;

        public CommandResult Execute(GameContext ctx)
        {
            var w = ctx.World;
            var player = w.Player;
            var item = w.Inventory[Slot];
            if (player == null || item == null) return CommandResult.NoChange();

            var origin = Movement.FacingCell(player);
            // A peça precisa caber inteira (estruturas multi-célula são soltas a partir da célula à frente).
            foreach (var off in item.Footprint)
            {
                var c = origin + off;
                bool solidItem = item.IsSolid;
                if (!w.Board.IsFloor(c) || (solidItem && w.SolidAt(c) != null))
                {
                    ctx.Emit(new MoveBlocked { EntityId = player.Id, Direction = player.Facing, Reason = "drop_blocked" });
                    return CommandResult.Blocked();
                }
            }
            w.Inventory.Take(Slot);
            item.Position = origin;
            w.Add(item);
            ctx.Emit(new ItemDropped { EntityId = item.Id, Slot = Slot, At = origin });
            ctx.Emit(new InventoryChanged());
            ctx.Mechanisms.NotifyEntered(ctx, item);
            return CommandResult.Applied();
        }
    }

    /// <summary>Mouse: arrasta uma peça uma célula (apenas se a fase permitir e a peça for arrastável).</summary>
    public sealed class DragCommand : IGameCommand
    {
        public readonly int EntityId;
        public readonly Direction Direction;
        public DragCommand(int entityId, Direction d) { EntityId = entityId; Direction = d; }
        public string Describe() => "Drag #" + EntityId + " " + Direction;

        public CommandResult Execute(GameContext ctx)
        {
            var e = ctx.World.Get(EntityId);
            if (e == null || !ctx.Rules.AllowDrag || !e.Has(EntityFlags.Draggable)) return CommandResult.Blocked();
            return Movement.TryMoveEntity(ctx, e, Direction, pushed: false, depth: 0) ? CommandResult.Applied() : CommandResult.Blocked();
        }
    }

    /// <summary>Combina dois espaços do inventário que contenham termos semelhantes (decisão do jogador).</summary>
    public sealed class CombineInventoryCommand : IGameCommand
    {
        public readonly int SlotA, SlotB;
        public CombineInventoryCommand(int a, int b) { SlotA = a; SlotB = b; }
        public string Describe() => "Combine " + SlotA + "+" + SlotB;

        public CommandResult Execute(GameContext ctx)
        {
            var inv = ctx.World.Inventory;
            var a = inv[SlotA]; var b = inv[SlotB];
            if (a?.Value == null || b?.Value == null || SlotA == SlotB) return CommandResult.NoChange();
            if (!ctx.Rules.Allows(OperationIds.Group) || !TermRules.CanGroup(new[] { a.Value, b.Value }, out _))
            {
                ctx.Emit(new OperationRejected { MechanismId = -1, OperationId = OperationIds.Group, Reason = RejectionReason.IncompatibleTerms, SituationKey = "inventory:group" });
                return CommandResult.Rejected(RejectionReason.IncompatibleTerms, "inventory:group");
            }
            var segments = (a.Segments.Count > 0 ? a.Segments : new System.Collections.Generic.List<Polynomial> { a.Value })
                .Concat(b.Segments.Count > 0 ? b.Segments : new System.Collections.Generic.List<Polynomial> { b.Value });
            var group = Entity.CreateGroup(GridPos.Zero, segments);
            group.Id = a.Id; // mantém identidade da primeira peça
            inv.Take(SlotA); inv.Take(SlotB);
            inv.Put(SlotA, group);
            ctx.Emit(new InventoryChanged());
            return CommandResult.Applied();
        }
    }

    /// <summary>Operação nomeada sobre um mecanismo (painel de operações da balança, valor do ValueLock…).</summary>
    public sealed class OperateMechanismCommand : IGameCommand
    {
        public readonly int MechanismId;
        public readonly string OperationId;
        public readonly string Argument;

        public OperateMechanismCommand(int mechanismId, string operationId, string argument)
        {
            MechanismId = mechanismId; OperationId = operationId; Argument = argument;
        }

        public string Describe() => "Operate #" + MechanismId + " " + OperationId + "(" + Argument + ")";

        public CommandResult Execute(GameContext ctx)
        {
            var m = ctx.World.Get(MechanismId);
            var rule = m == null ? null : ctx.Mechanisms.For(m.Kind);
            if (rule == null) return CommandResult.NoChange();
            return rule.Operate(ctx, m, OperationId, Argument);
        }
    }
}
