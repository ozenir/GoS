using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>Porta: abre quando sua condição é satisfeita; aberta, deixa de ser sólida.</summary>
    public sealed class GateRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.Gate;

        public override void Refresh(GameContext ctx, Entity m)
        {
            var s = (GateState)m.Mechanism;
            if (s.Condition.Contains("key:")) return; // portas com chave só abrem ao interagir
            bool open = Evaluate(ctx.World, s.Condition, consumeKeys: false);
            if (open == s.Open) return;
            SetOpen(ctx, m, s, open);
        }

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var s = (GateState)m.Mechanism;
            if (s.Open) return CommandResult.NoChange();
            // Portas com chave abrem ao interagir, consumindo a chave.
            if (s.Condition.Contains("key:") && Evaluate(ctx.World, s.Condition, consumeKeys: true))
            {
                s.Condition = string.Join(";", s.Condition.Split(';').Where(c => !c.Trim().StartsWith("key:")));
                if (string.IsNullOrWhiteSpace(s.Condition)) s.Condition = "always";
                SetOpen(ctx, m, s, true);
                return CommandResult.Applied();
            }
            ctx.Message("gate.locked", "A porta não reage.");
            return CommandResult.NoChange();
        }

        private static void SetOpen(GameContext ctx, Entity m, GateState s, bool open)
        {
            s.Open = open;
            if (open) m.Flags &= ~EntityFlags.Solid; else m.Flags |= EntityFlags.Solid;
            ctx.Emit(new GateStateChanged { GateId = m.Id, Open = open });
        }

        /// <summary>Avalia uma condição composta (ver <see cref="GateState.Condition"/>).</summary>
        public static bool Evaluate(WorldState w, string condition, bool consumeKeys)
        {
            if (string.IsNullOrWhiteSpace(condition)) return false;
            foreach (var raw in condition.Split(';'))
            {
                var c = raw.Trim();
                if (c.Length == 0) continue;
                int colon = c.IndexOf(':');
                string type = colon < 0 ? c : c.Substring(0, colon);
                string arg = colon < 0 ? string.Empty : c.Substring(colon + 1).Trim();
                if (!EvaluateOne(w, type.Trim().ToLowerInvariant(), arg, consumeKeys)) return false;
            }
            return true;
        }

        private static bool EvaluateOne(WorldState w, string type, string arg, bool consumeKeys)
        {
            switch (type)
            {
                case "always": return true;
                case "revealed": return w.RevealedVariables.Contains(Monomial.Normalize(arg));
                case "solved":
                {
                    var e = w.FindByTag(arg);
                    return e?.Mechanism is ValueLockState v && v.Solved;
                }
                case "activated":
                {
                    var e = w.FindByTag(arg);
                    return e?.Mechanism != null && e.Mechanism.Activations > 0;
                }
                case "plates": return w.OfKind(EntityKind.PressurePlate).All(p => ((PlateState)p.Mechanism).Pressed);
                case "plate":
                {
                    var e = w.FindByTag(arg);
                    return e?.Mechanism is PlateState ps && ps.Pressed;
                }
                case "key":
                {
                    int slot = w.Inventory.FindSlot(i => i.Kind == EntityKind.Key && (arg.Length == 0 || i.Tag == arg));
                    if (slot < 0) return false;
                    if (consumeKeys) w.Inventory.Take(slot);
                    return true;
                }
                case "sequence":
                {
                    var expected = arg.Split(',').Select(t => t.Trim()).Where(t => t.Length > 0).ToList();
                    if (expected.Count == 0) return false;
                    var log = w.ActivationLog;
                    if (log.Count < expected.Count) return false;
                    // As últimas ativações relevantes precisam estar exatamente nesta ordem.
                    var relevant = log.Where(expected.Contains).ToList();
                    if (relevant.Count < expected.Count) return false;
                    return relevant.Skip(relevant.Count - expected.Count).SequenceEqual(expected);
                }
                default: return false;
            }
        }
    }

    /// <summary>
    /// Mecanismo final (GDD fase 1.07): recebe o valor de uma incógnita.
    /// Só conclui se o valor estiver certo E tiver sido descoberto por uma sequência válida
    /// ("o jogo não deve aceitar uma sequência inválida apenas porque chega ao número").
    /// </summary>
    public sealed class ValueLockRule : MechanismRule
    {
        public const string RequestValueInput = "value_input";
        public override EntityKind Kind => EntityKind.ValueLock;

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var s = (ValueLockState)m.Mechanism;
            if (s.Solved) return CommandResult.NoChange();
            ctx.Emit(new InputRequested { MechanismId = m.Id, Kind = RequestValueInput });
            return CommandResult.NoChange();
        }

        public override CommandResult Operate(GameContext ctx, Entity m, string operationId, string argument)
        {
            var s = (ValueLockState)m.Mechanism;
            string situation = "value_lock:" + (m.Tag ?? m.Id.ToString());
            if (s.Solved) return CommandResult.NoChange();
            if (!Rational.TryParse(argument, out var value)) return GrouperRule.Reject(ctx, m, "submit_value", RejectionReason.InvalidOperand);

            var w = ctx.World;
            string v = Monomial.Normalize(s.Variable);
            bool correct = w.HiddenValues.TryGetValue(v, out var hidden) && hidden == value;
            bool discovered = w.RevealedVariables.Contains(v);
            if (!correct || !discovered)
            {
                ctx.Emit(new OperationRejected
                {
                    MechanismId = m.Id, OperationId = "submit_value",
                    Reason = correct ? RejectionReason.BreaksEquivalence : RejectionReason.InvalidOperand,
                    SituationKey = situation,
                });
                if (correct && !discovered)
                    ctx.Message("value_lock.not_discovered", "O mecanismo não reconhece um valor que ainda não foi descoberto.");
                return CommandResult.Rejected(RejectionReason.InvalidOperand, situation);
            }
            s.Solved = true;
            Activated(ctx, m);
            ctx.Emit(new EntityChanged { EntityId = m.Id });
            return CommandResult.Applied();
        }
    }

    public sealed class PressurePlateRule : MechanismRule
    {
        public override EntityKind Kind => EntityKind.PressurePlate;

        public override void Refresh(GameContext ctx, Entity m)
        {
            var s = (PlateState)m.Mechanism;
            bool pressed = ctx.World.Entities.Values.Any(e => e.Id != m.Id && e.IsSolid && e.Kind != EntityKind.Gate && e.Occupies(m.Position));
            if (pressed == s.Pressed) return;
            s.Pressed = pressed;
            if (pressed) Activated(ctx, m);
            ctx.Emit(new EntityChanged { EntityId = m.Id });
        }
    }
}
