using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Agrupador (GDD 5.1): reúne as peças da sua zona em uma estrutura única, se forem termos semelhantes.
    /// X + X + X → estrutura de 3 segmentos (3X). Interagir de novo com uma estrutura sozinha na zona a separa.
    /// </summary>
    public sealed class GrouperRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.Grouper;

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var w = ctx.World;
            var s = (GrouperState)m.Mechanism;
            var pieces = w.Entities.Values
                .Where(e => EntityKinds.IsAlgebraic(e.Kind) && !e.Has(EntityFlags.Locked) && e.OccupiedCells.All(c => s.Zone.Contains(c)))
                .OrderBy(e => e.Id).ToList();

            if (pieces.Count == 0)
            {
                ctx.Message("grouper.empty", "Nada para agrupar.");
                return CommandResult.NoChange();
            }

            // Uma única estrutura na zona → separar (operação inversa).
            if (pieces.Count == 1)
            {
                if (!ctx.Rules.Allows(OperationIds.Split)) return Reject(ctx, m, OperationIds.Split, RejectionReason.NotAllowedInThisLevel);
                return Split(ctx, m, pieces[0], s);
            }

            if (!ctx.Rules.Allows(OperationIds.Group)) return Reject(ctx, m, OperationIds.Group, RejectionReason.NotAllowedInThisLevel);
            if (!TermRules.CanGroup(pieces.Select(p => p.Value), out var grouped))
                return Reject(ctx, m, OperationIds.Group, RejectionReason.IncompatibleTerms);

            // A estrutura ocupa as células que as peças ocupavam (âncora = primeira célula em ordem de leitura).
            var cells = pieces.SelectMany(p => p.OccupiedCells).Distinct().OrderBy(c => c.y).ThenBy(c => c.x).ToList();
            var anchor = cells[0];
            var segments = pieces.SelectMany(p => p.Segments.Count > 0 ? p.Segments : new List<Polynomial> { p.Value }).ToList();
            var group = Entity.CreateGroup(anchor, segments, cells.Select(c => c - anchor).ToList());
            foreach (var p in pieces) { w.Remove(p.Id); ctx.Emit(new EntityRemoved { EntityId = p.Id }); }
            w.Add(group);
            ctx.Emit(new EntitySpawned { EntityId = group.Id });
            ctx.Emit(new PiecesGrouped { ResultId = group.Id, SourceIds = pieces.Select(p => p.Id).ToArray(), Value = grouped });
            Activated(ctx, m);
            return CommandResult.Applied();
        }

        private CommandResult Split(GameContext ctx, Entity m, Entity group, GrouperState s)
        {
            var w = ctx.World;
            if (group.Kind != EntityKind.Group || group.Segments.Count < 2)
            {
                ctx.Message("grouper.nothing_to_split", "Esta peça já é a menor parte possível.");
                return CommandResult.NoChange();
            }
            var cells = group.OccupiedCells.Concat(s.Zone).Distinct().Where(c => w.Board.IsFloor(c) && (w.SolidAt(c, group.Id) == null)).ToList();
            if (cells.Count < group.Segments.Count) return Reject(ctx, m, OperationIds.Split, RejectionReason.InsufficientResources);

            w.Remove(group.Id);
            ctx.Emit(new EntityRemoved { EntityId = group.Id });
            for (int i = 0; i < group.Segments.Count; i++)
            {
                var seg = group.Segments[i];
                var piece = Entity.CreatePiece(seg.IsConstant ? EntityKind.Unit : EntityKind.UnknownCore, cells[i], seg);
                w.Add(piece);
                ctx.Emit(new EntitySpawned { EntityId = piece.Id });
            }
            Activated(ctx, m);
            return CommandResult.Applied();
        }

        internal static CommandResult Reject(GameContext ctx, Entity m, string op, RejectionReason reason)
        {
            string situation = m.Kind + ":" + (m.Tag ?? m.Id.ToString()) + ":" + op;
            ctx.Emit(new OperationRejected { MechanismId = m.Id, OperationId = op, Reason = reason, SituationKey = situation });
            return CommandResult.Rejected(reason, situation);
        }
    }

    /// <summary>Divisor (GDD 5.4): separa a estrutura da entrada em N partes iguais. Se não for possível, a máquina não ativa.</summary>
    public sealed class DividerRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.Divider;

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var w = ctx.World;
            var s = (DividerState)m.Mechanism;
            var input = w.PieceAt(s.Input);
            if (input?.Value == null) { ctx.Message("divider.empty", "Coloque uma estrutura na entrada."); return CommandResult.NoChange(); }
            if (!ctx.Rules.Allows(OperationIds.Divide)) return GrouperRule.Reject(ctx, m, OperationIds.Divide, RejectionReason.NotAllowedInThisLevel);

            int parts = s.Outputs.Count;
            if (parts < 2 || !StructuralOps.TrySplitEvenly(input.Value, parts, out var shares))
                return GrouperRule.Reject(ctx, m, OperationIds.Divide, RejectionReason.NotDivisibleIntoWholeParts);
            if (s.Outputs.Any(o => !w.IsFreeFor(o, input.Id)))
                return GrouperRule.Reject(ctx, m, OperationIds.Divide, RejectionReason.InsufficientResources);

            w.Remove(input.Id);
            ctx.Emit(new EntityRemoved { EntityId = input.Id });
            for (int i = 0; i < parts; i++)
            {
                var share = shares[i];
                var piece = ToPiece(share, s.Outputs[i]);
                w.Add(piece);
                ctx.Emit(new EntitySpawned { EntityId = piece.Id });
            }
            Activated(ctx, m);
            return CommandResult.Applied();
        }

        /// <summary>Cria a peça mais simples que representa a expressão (núcleo, unidade ou estrutura).</summary>
        internal static Entity ToPiece(Polynomial value, GridPos at)
        {
            var segments = new List<Polynomial>();
            foreach (var t in value.Terms)
            {
                var c = t.Value;
                if (c.IsInteger && System.Math.Abs(c.Numerator) <= 32)
                    for (int k = 0; k < System.Math.Abs(c.Numerator); k++) segments.Add(Polynomial.Term(t.Key, c.IsNegative ? Rational.MinusOne : Rational.One));
                else segments.Add(Polynomial.Term(t.Key, c));
            }
            if (segments.Count == 1)
                return Entity.CreatePiece(segments[0].IsConstant ? EntityKind.Unit : EntityKind.UnknownCore, at, segments[0]);
            return Entity.CreateGroup(at, segments);
        }
    }

    /// <summary>Multiplicador (GDD 5.3): replica a estrutura inteira. 3·(X + 2) → três grupos de (X + 2).</summary>
    public sealed class MultiplierRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.Multiplier;

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var w = ctx.World;
            var s = (MultiplierState)m.Mechanism;
            var input = w.PieceAt(s.Input);
            if (input?.Value == null) { ctx.Message("multiplier.empty", "Coloque uma estrutura na entrada."); return CommandResult.NoChange(); }
            if (!ctx.Rules.Allows(OperationIds.Multiply)) return GrouperRule.Reject(ctx, m, OperationIds.Multiply, RejectionReason.NotAllowedInThisLevel);
            if (!w.IsFreeFor(s.Output, input.Id)) return GrouperRule.Reject(ctx, m, OperationIds.Multiply, RejectionReason.InsufficientResources);

            var sourceSegments = input.Segments.Count > 0 ? input.Segments : new List<Polynomial> { input.Value };
            var segments = new List<Polynomial>();
            for (int i = 0; i < s.Factor; i++) segments.AddRange(sourceSegments); // a cópia ocorre sobre o conjunto COMPLETO

            w.Remove(input.Id);
            ctx.Emit(new EntityRemoved { EntityId = input.Id });
            var result = Entity.CreateGroup(s.Output, segments);
            w.Add(result);
            ctx.Emit(new EntitySpawned { EntityId = result.Id });
            Activated(ctx, m);
            return CommandResult.Applied();
        }
    }

    /// <summary>Portal de transformação: aplica uma transformação a toda peça algébrica que entra na célula.</summary>
    public sealed class PortalRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.Portal;

        public override void OnEntityEntered(GameContext ctx, Entity m, Entity entity)
        {
            if (entity.Value == null || !entity.Occupies(m.Position)) return;
            var s = (PortalState)m.Mechanism;
            if (!TryTransform(s.Transform, entity.Value, out var result)) return;
            entity.Value = result;
            entity.Segments = DividerRule.ToPiece(result, entity.Position).Segments;
            if (entity.Kind != EntityKind.Group && entity.Segments.Count > 1) entity.Kind = EntityKind.Group;
            ctx.Emit(new EntityChanged { EntityId = entity.Id });
            Activated(ctx, m);
        }

        public static bool TryTransform(string spec, Polynomial input, out Polynomial output)
        {
            output = null;
            if (string.IsNullOrEmpty(spec)) return false;
            var parts = spec.Split(new[] { ':' }, 2);
            try
            {
                switch (parts[0].Trim().ToLowerInvariant())
                {
                    case "negate": output = input.Negate(); return true;
                    case "add": output = input.Add(Polynomial.Parse(parts[1])); return true;
                    case "scale": output = input.Scale(Rational.Parse(parts[1])); return !output.IsZero;
                    default: return false;
                }
            }
            catch (System.Exception) { output = null; return false; }
        }
    }
}
