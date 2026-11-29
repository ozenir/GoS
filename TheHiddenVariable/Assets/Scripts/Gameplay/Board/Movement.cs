using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Regras de movimentação (GDD 3.2): nada atravessa paredes; peças podem ser empurradas;
    /// estruturas agrupadas ocupam várias células e só se movem se todas as células de destino estiverem livres.
    /// </summary>
    public static class Movement
    {
        /// <summary>Move o jogador (empurrando o que for empurrável). Retorna false se bloqueado.</summary>
        public static bool TryMovePlayer(GameContext ctx, Entity player, Direction dir)
        {
            var w = ctx.World;
            player.Facing = dir;
            var target = player.Position.Step(dir);

            if (!w.Board.IsFloor(target)) return Block(ctx, player, dir, "terrain");

            var blocker = w.SolidAt(target, player.Id);
            if (blocker != null)
            {
                if (!blocker.Has(EntityFlags.Pushable)) return Block(ctx, player, dir, "solid");
                if (!TryMoveEntity(ctx, blocker, dir, pushed: true, depth: 0)) return Block(ctx, player, dir, "push_failed");
            }

            var from = player.Position;
            player.Position = target;
            ctx.Emit(new EntityMoved { EntityId = player.Id, From = from, To = target, Direction = dir });
            AutoPickup(ctx, player);
            return true;
        }

        /// <summary>Move uma entidade (peça) uma célula. Respeita multi-célula, travas e empurrão em cadeia.</summary>
        public static bool TryMoveEntity(GameContext ctx, Entity e, Direction dir, bool pushed, int depth)
        {
            var w = ctx.World;
            if (e.Has(EntityFlags.Locked))
            {
                ctx.Mechanisms.NotifyLockedPieceDisturbed(ctx, e);
                return false;
            }

            var offset = dir.ToOffset();
            var others = new HashSet<Entity>();
            foreach (var cell in e.OccupiedCells)
            {
                var dest = cell + offset;
                if (!w.Board.IsFloor(dest)) return false;
                var occupant = w.SolidAt(dest, e.Id);
                if (occupant != null) others.Add(occupant);
            }

            if (others.Count > 0)
            {
                if (!ctx.Rules.ChainPush || depth > 8) return false;
                foreach (var o in others)
                    if (!o.Has(EntityFlags.Pushable) || !TryMoveEntity(ctx, o, dir, true, depth + 1)) return false;
            }

            // Pergunta aos mecanismos se a peça pode sair da posição atual (ex.: prato de balança selada).
            if (!ctx.Mechanisms.CanLeave(ctx, e)) return false;

            var from = e.Position;
            e.Position = from + offset;
            ctx.Emit(new EntityMoved { EntityId = e.Id, From = from, To = e.Position, Direction = dir, Pushed = pushed });
            ctx.Mechanisms.NotifyEntered(ctx, e);
            return true;
        }

        /// <summary>Célula à frente do jogador.</summary>
        public static GridPos FacingCell(Entity player) => player.Position.Step(player.Facing);

        private static void AutoPickup(GameContext ctx, Entity player)
        {
            var w = ctx.World;
            var items = w.At(player.Position).Where(e => e.Id != player.Id && e.Has(EntityFlags.AutoPickup)).ToList();
            foreach (var item in items)
            {
                if (!w.Inventory.TryAdd(item, out int slot))
                {
                    ctx.Message("inventory.full", "Inventário cheio.");
                    continue;
                }
                w.Remove(item.Id);
                ctx.Emit(new ItemPickedUp { EntityId = item.Id, Slot = slot });
                ctx.Emit(new InventoryChanged());
            }
        }

        private static bool Block(GameContext ctx, Entity e, Direction dir, string reason)
        {
            ctx.Emit(new MoveBlocked { EntityId = e.Id, Direction = dir, Reason = reason });
            return false;
        }
    }
}
