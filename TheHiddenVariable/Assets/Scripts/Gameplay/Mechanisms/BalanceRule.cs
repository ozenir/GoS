using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Equilibrador (GDD 5.5). Fluxo:
    /// 1) O jogador coloca conjuntos nos dois pratos. A balança inclina conforme os valores ocultos (feedback físico).
    /// 2) Interagir com a balança equilibrada a SELA: as peças ficam presas.
    /// 3) Com a balança selada, só operações aplicadas aos dois lados são aceitas
    ///    (validadas pelo AlgebraSystem). Mexer em um lado só é rejeitado.
    /// 4) Quando um lado vira uma incógnita isolada (x = 4), a incógnita é revelada.
    /// Peças retiradas vão para a bandeja (<see cref="BalanceState.Tray"/>) — recursos nunca são destruídos.
    /// </summary>
    public sealed class BalanceRule : MechanismRule
    {
        public const string OpenOperationsPanel = "balance_operations";

        public override EntityKind Kind => EntityKind.Balance;

        // ---------- Leitura do estado ----------

        public static IEnumerable<Entity> PiecesOn(WorldState w, BalanceState s, Side side)
        {
            var pan = s.Pan(side);
            return w.Entities.Values
                .Where(e => EntityKinds.IsAlgebraic(e.Kind) && e.Value != null && e.OccupiedCells.Any(c => pan.Contains(c)))
                .OrderBy(e => e.Id);
        }

        public static Polynomial SideValue(WorldState w, BalanceState s, Side side) =>
            PiecesOn(w, s, side).Aggregate(s.Counterweight(side), (acc, e) => acc.Add(e.Value));

        public static Equation CurrentEquation(WorldState w, BalanceState s) =>
            new Equation(SideValue(w, s, Side.Left), SideValue(w, s, Side.Right));

        public static int ComputeTilt(WorldState w, BalanceState s)
        {
            var eq = CurrentEquation(w, s);
            if (eq.Variables.Any(v => !w.HiddenValues.ContainsKey(v))) return 0;
            return eq.Tilt(w.HiddenValues);
        }

        private static string Situation(Entity m, string what) => "balance:" + (m.Tag ?? m.Id.ToString()) + ":" + what;

        // ---------- Ciclo de vida ----------

        public override void Refresh(GameContext ctx, Entity m)
        {
            var s = (BalanceState)m.Mechanism;
            int tilt = ComputeTilt(ctx.World, s);
            if (tilt != s.LastTilt)
            {
                s.LastTilt = tilt;
                ctx.Emit(new BalanceTilted { MechanismId = m.Id, Tilt = tilt });
            }
        }

        public override CommandResult Interact(GameContext ctx, Entity m, Entity actor)
        {
            var w = ctx.World;
            var s = (BalanceState)m.Mechanism;

            if (s.Sealed)
            {
                ctx.Emit(new InputRequested { MechanismId = m.Id, Kind = OpenOperationsPanel });
                return CommandResult.NoChange();
            }

            var left = SideValue(w, s, Side.Left);
            var right = SideValue(w, s, Side.Right);
            if (left.IsZero || right.IsZero)
            {
                ctx.Message("balance.needs_both_sides", "O equilibrador precisa receber os dois conjuntos.");
                return CommandResult.NoChange();
            }

            int tilt = ComputeTilt(w, s);
            if (tilt != 0)
            {
                ctx.Emit(new BalanceTilted { MechanismId = m.Id, Tilt = tilt });
                ctx.Emit(new OperationRejected { MechanismId = m.Id, OperationId = "seal", Reason = RejectionReason.BreaksEquivalence, SituationKey = Situation(m, "seal") });
                return CommandResult.Rejected(RejectionReason.BreaksEquivalence, Situation(m, "seal"));
            }

            s.Sealed = true;
            foreach (var side in new[] { Side.Left, Side.Right })
                foreach (var p in PiecesOn(w, s, side)) { p.Flags |= EntityFlags.Locked; ctx.Emit(new EntityChanged { EntityId = p.Id }); }

            ctx.Emit(new BalanceSealed { MechanismId = m.Id });
            Activated(ctx, m);
            TryReveal(ctx, m, s);
            return CommandResult.Applied();
        }

        public override bool CanLeave(GameContext ctx, Entity m, Entity entity)
        {
            var s = (BalanceState)m.Mechanism;
            if (!s.Sealed) return true;
            return !entity.OccupiedCells.Any(c => s.LeftPan.Contains(c) || s.RightPan.Contains(c));
        }

        public override void OnLockedPieceDisturbed(GameContext ctx, Entity m, Entity piece)
        {
            var s = (BalanceState)m.Mechanism;
            if (!s.Sealed) return;
            bool onLeft = piece.OccupiedCells.Any(c => s.LeftPan.Contains(c));
            bool onRight = piece.OccupiedCells.Any(c => s.RightPan.Contains(c));
            if (!onLeft && !onRight) return;
            // "Retirar apenas de um lado" → o AlgebraSystem confirma que quebra a equivalência.
            var eq = CurrentEquation(ctx.World, s);
            var attempt = new RemoveFromOneSide(onLeft ? Side.Left : Side.Right, piece.Value ?? Polynomial.Zero).Apply(eq);
            if (!attempt.Accepted)
            {
                ctx.Emit(new OperationRejected
                {
                    MechanismId = m.Id, OperationId = OperationIds.RemoveFromOneSide,
                    Reason = attempt.Reason, SituationKey = Situation(m, OperationIds.RemoveFromOneSide),
                });
            }
        }

        // ---------- Operações nos dois lados ----------

        public override CommandResult Operate(GameContext ctx, Entity m, string operationId, string argument)
        {
            var w = ctx.World;
            var s = (BalanceState)m.Mechanism;
            string situation = Situation(m, operationId);

            if (!s.Sealed)
            {
                ctx.Message("balance.not_sealed", "Equilibre e ative o equilibrador primeiro.");
                return CommandResult.NoChange();
            }
            if (!ctx.Rules.Allows(operationId))
                return Reject(ctx, m, operationId, RejectionReason.NotAllowedInThisLevel, situation);

            var before = CurrentEquation(w, s);
            EquationOperation op;
            Side? oneSide = null;
            switch (operationId)
            {
                case OperationIds.RemoveEqualAmount:
                case OperationIds.AddEqualAmount:
                {
                    if (!TryParsePoly(argument, out var amount) || amount.IsZero)
                        return Reject(ctx, m, operationId, RejectionReason.InvalidOperand, situation);
                    op = operationId == OperationIds.RemoveEqualAmount ? (EquationOperation)new RemoveFromBothSides(amount) : new AddToBothSides(amount);
                    break;
                }
                case OperationIds.DivideBothSides:
                {
                    if (!Rational.TryParse(argument, out var d) || !d.IsInteger || d <= Rational.One)
                        return Reject(ctx, m, operationId, RejectionReason.InvalidOperand, situation);
                    op = new DivideBothSides(d, requireWholeParts: true);
                    break;
                }
                case OperationIds.RemoveFromOneSide:
                case OperationIds.DivideOneSide:
                {
                    // argumento: "left:4" / "right:2"
                    var parts = (argument ?? string.Empty).Split(':');
                    if (parts.Length != 2) return Reject(ctx, m, operationId, RejectionReason.InvalidOperand, situation);
                    oneSide = parts[0].Trim().ToLowerInvariant() == "left" ? Side.Left : Side.Right;
                    if (operationId == OperationIds.RemoveFromOneSide)
                    {
                        if (!TryParsePoly(parts[1], out var amount)) return Reject(ctx, m, operationId, RejectionReason.InvalidOperand, situation);
                        op = new RemoveFromOneSide(oneSide.Value, amount);
                    }
                    else
                    {
                        if (!Rational.TryParse(parts[1], out var d)) return Reject(ctx, m, operationId, RejectionReason.InvalidOperand, situation);
                        op = new DivideOneSide(oneSide.Value, d);
                    }
                    break;
                }
                default:
                    return Reject(ctx, m, operationId, RejectionReason.NotAllowedInThisLevel, situation);
            }

            var result = op.Apply(before);
            if (!result.Accepted) return Reject(ctx, m, operationId, result.Reason, situation);

            // Execução física: retirar/adicionar exatamente a diferença em cada lado.
            var plans = new List<RemovalPlan>();
            foreach (var side in new[] { Side.Left, Side.Right })
            {
                var delta = before[side].Subtract(result.After[side]); // quanto sai deste lado (negativo = entra)
                if (delta.IsZero) { plans.Add(RemovalPlan.Empty(side)); continue; }
                if (!TryPlanRemoval(w, s, side, delta, out var plan))
                    return Reject(ctx, m, operationId, RejectionReason.InsufficientResources, situation);
                plans.Add(plan);
            }
            foreach (var plan in plans) Execute(ctx, s, plan);

            var after = CurrentEquation(w, s);
            s.AppliedOperations.Add(operationId + ":" + argument);
            ctx.Emit(new OperationAccepted { MechanismId = m.Id, OperationId = operationId, Before = before.ToString(), After = after.ToString() });
            Activated(ctx, m);
            TryReveal(ctx, m, s);
            return CommandResult.Applied();
        }

        private static CommandResult Reject(GameContext ctx, Entity m, string opId, RejectionReason reason, string situation)
        {
            ctx.Emit(new OperationRejected { MechanismId = m.Id, OperationId = opId, Reason = reason, SituationKey = situation });
            return CommandResult.Rejected(reason, situation);
        }

        private static bool TryParsePoly(string text, out Polynomial p)
        {
            p = null;
            try { p = Polynomial.Parse(text); return true; }
            catch (AlgebraException) { return false; }
            catch (System.FormatException) { return false; }
        }

        private static void TryReveal(GameContext ctx, Entity m, BalanceState s)
        {
            var eq = CurrentEquation(ctx.World, s);
            if (!eq.IsIsolated(out var variable, out var value)) return;
            if (ctx.World.RevealedVariables.Contains(variable)) return;
            // Consistência: o valor deduzido precisa bater com o valor oculto da fase.
            if (ctx.World.HiddenValues.TryGetValue(variable, out var hidden) && hidden != value) return;
            ctx.World.RevealedVariables.Add(variable);
            s.RevealedVariable = variable;
            ctx.Emit(new VariableRevealed { Variable = variable, Value = value });
        }

        // ---------- Planejamento físico da retirada ----------

        /// <summary>Átomo removível: peça inteira, ou um segmento de uma estrutura agrupada.</summary>
        private struct Atom
        {
            public Entity Owner;
            public int SegmentIndex; // -1 = peça inteira
            public Polynomial Value;
        }

        private sealed class RemovalPlan
        {
            public Side Side;
            public List<Atom> Atoms = new List<Atom>();
            public Polynomial FromCounterweight = Polynomial.Zero;
            public static RemovalPlan Empty(Side side) => new RemovalPlan { Side = side };
        }

        /// <summary>
        /// Encontra peças/segmentos cuja soma, somada a uma parte do contrapeso, seja exatamente <paramref name="amount"/>.
        /// Quantidades negativas (adicionar) só podem ir para o contrapeso.
        /// </summary>
        private static bool TryPlanRemoval(WorldState w, BalanceState s, Side side, Polynomial amount, out RemovalPlan plan)
        {
            plan = new RemovalPlan { Side = side };
            var cw = s.Counterweight(side);

            var atoms = new List<Atom>();
            foreach (var e in PiecesOn(w, s, side))
            {
                if (e.Kind == EntityKind.Group && e.Segments.Count > 1)
                    for (int i = 0; i < e.Segments.Count; i++) atoms.Add(new Atom { Owner = e, SegmentIndex = i, Value = e.Segments[i] });
                else atoms.Add(new Atom { Owner = e, SegmentIndex = -1, Value = e.Value });
            }
            if (atoms.Count > 18) atoms = atoms.Take(18).ToList(); // limite de busca (tabuleiros pequenos)

            // Busca em profundidade: primeiro tenta sem usar o contrapeso, depois com.
            var chosen = new List<Atom>();
            foreach (bool allowCounterweight in new[] { false, true })
            {
                chosen.Clear();
                if (Search(atoms, 0, amount, cw, allowCounterweight, chosen, out var rest))
                {
                    plan.Atoms.AddRange(chosen);
                    plan.FromCounterweight = rest;
                    return true;
                }
            }
            return false;
        }

        private static bool Search(List<Atom> atoms, int index, Polynomial remaining, Polynomial cw, bool allowCw, List<Atom> chosen, out Polynomial fromCw)
        {
            fromCw = Polynomial.Zero;
            if (remaining.IsZero) return true;
            if (allowCw && CounterweightCovers(cw, remaining)) { fromCw = remaining; return true; }
            for (int i = index; i < atoms.Count; i++)
            {
                chosen.Add(atoms[i]);
                if (Search(atoms, i + 1, remaining.Subtract(atoms[i].Value), cw, allowCw, chosen, out fromCw)) return true;
                chosen.RemoveAt(chosen.Count - 1);
            }
            return false;
        }

        /// <summary>O contrapeso cobre a quantidade se, termo a termo, tem o mesmo sinal e magnitude suficiente — ou se é adição.</summary>
        private static bool CounterweightCovers(Polynomial cw, Polynomial amount)
        {
            foreach (var t in amount.Terms)
            {
                if (t.Value.IsNegative) continue; // adicionar energia ao contrapeso é sempre possível
                var c = cw.CoefficientOf(t.Key);
                if (c.IsNegative || c < t.Value) return false;
            }
            return true;
        }

        private static void Execute(GameContext ctx, BalanceState s, RemovalPlan plan)
        {
            var w = ctx.World;
            if (!plan.FromCounterweight.IsZero)
                s.SetCounterweight(plan.Side, s.Counterweight(plan.Side).Subtract(plan.FromCounterweight));

            foreach (var group in plan.Atoms.GroupBy(a => a.Owner.Id))
            {
                var owner = w.Get(group.Key);
                if (owner == null) continue;
                bool whole = group.Any(a => a.SegmentIndex < 0) || group.Count() >= owner.Segments.Count && owner.Segments.Count > 0 && group.All(a => a.SegmentIndex >= 0);
                if (whole)
                {
                    var stored = owner.Clone();
                    stored.Flags &= ~EntityFlags.Locked;
                    s.Tray.Add(stored);
                    w.Remove(owner.Id);
                    ctx.Emit(new EntityRemoved { EntityId = owner.Id });
                }
                else
                {
                    foreach (var idx in group.Select(a => a.SegmentIndex).OrderByDescending(i => i))
                    {
                        var seg = owner.Segments[idx];
                        owner.Segments.RemoveAt(idx);
                        s.Tray.Add(Entity.CreatePiece(seg.IsConstant ? EntityKind.Unit : EntityKind.UnknownCore, owner.Position, seg));
                    }
                    owner.Value = owner.Segments.Aggregate(Polynomial.Zero, (a, v) => a.Add(v));
                    ctx.Emit(new EntityChanged { EntityId = owner.Id });
                }
            }
        }
    }
}
