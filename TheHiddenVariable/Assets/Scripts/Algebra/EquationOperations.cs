using System;
using System.Collections.Generic;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Identificadores das operações (os mesmos usados em "allowedOperations" no JSON das fases).
    /// </summary>
    public static class OperationIds
    {
        public const string AddEqualAmount = "add_equal_amount";
        public const string RemoveEqualAmount = "remove_equal_amount";
        public const string MultiplyBothSides = "multiply_both_sides";
        public const string DivideBothSides = "divide_both_sides";
        public const string SwapSides = "swap_sides";
        public const string RemoveFromOneSide = "remove_from_one_side";
        public const string DivideOneSide = "divide_one_side";
        public const string Group = "group";
        public const string Split = "split";
        public const string Multiply = "multiply";
        public const string Divide = "divide";
    }

    public enum RejectionReason
    {
        None,
        BreaksEquivalence,
        DivisionByZero,
        MultiplicationByZero,
        NotDivisibleIntoWholeParts,
        NotAllowedInThisLevel,
        InsufficientResources,
        IncompatibleTerms,
        InvalidOperand,
    }

    /// <summary>Resultado de aplicar uma operação: aceita (com nova igualdade) ou rejeitada (com motivo).</summary>
    public sealed class TransformResult
    {
        public bool Accepted { get; }
        public Equation Before { get; }
        public Equation After { get; }
        public RejectionReason Reason { get; }

        private TransformResult(bool accepted, Equation before, Equation after, RejectionReason reason)
        {
            Accepted = accepted; Before = before; After = after; Reason = reason;
        }

        public static TransformResult Accept(Equation before, Equation after) => new TransformResult(true, before, after, RejectionReason.None);
        public static TransformResult Reject(Equation before, RejectionReason reason, Equation attempted = null) => new TransformResult(false, before, attempted, reason);

        public override string ToString() => Accepted ? "OK: " + Before + "  →  " + After : "REJEITADO (" + Reason + "): " + Before;
    }

    /// <summary>
    /// Operação sobre uma igualdade. Cada operação calcula o resultado "ingênuo" e depois
    /// o <see cref="EquivalenceValidator"/> decide se a relação foi preservada.
    /// Assim, regras novas não precisam reimplementar a validação.
    /// </summary>
    public abstract class EquationOperation
    {
        public abstract string Id { get; }
        protected abstract bool TryCompute(Equation input, out Equation output, out RejectionReason reason);

        public TransformResult Apply(Equation input, ICollection<string> allowedOperations = null)
        {
            if (input == null) throw new ArgumentNullException(nameof(input));
            if (allowedOperations != null && !allowedOperations.Contains(Id))
                return TransformResult.Reject(input, RejectionReason.NotAllowedInThisLevel);
            if (!TryCompute(input, out var output, out var reason))
                return TransformResult.Reject(input, reason);
            return EquivalenceValidator.AreEquivalent(input, output)
                ? TransformResult.Accept(input, output)
                : TransformResult.Reject(input, RejectionReason.BreaksEquivalence, output);
        }
    }

    public sealed class AddToBothSides : EquationOperation
    {
        public Polynomial Amount { get; }
        public AddToBothSides(Polynomial amount) { Amount = amount; }
        public override string Id => OperationIds.AddEqualAmount;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            r = RejectionReason.None;
            o = new Equation(e.Left.Add(Amount), e.Right.Add(Amount));
            return true;
        }
    }

    public sealed class RemoveFromBothSides : EquationOperation
    {
        public Polynomial Amount { get; }
        public RemoveFromBothSides(Polynomial amount) { Amount = amount; }
        public override string Id => OperationIds.RemoveEqualAmount;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            r = RejectionReason.None;
            o = new Equation(e.Left.Subtract(Amount), e.Right.Subtract(Amount));
            return true;
        }
    }

    public sealed class MultiplyBothSides : EquationOperation
    {
        public Rational Factor { get; }
        public MultiplyBothSides(Rational factor) { Factor = factor; }
        public override string Id => OperationIds.MultiplyBothSides;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            o = null; r = RejectionReason.None;
            if (Factor.IsZero) { r = RejectionReason.MultiplicationByZero; return false; }
            o = new Equation(e.Left.Scale(Factor), e.Right.Scale(Factor));
            return true;
        }
    }

    public sealed class DivideBothSides : EquationOperation
    {
        public Rational Divisor { get; }
        /// <summary>Quando verdadeiro, exige que cada lado se divida em partes inteiras (peças físicas).</summary>
        public bool RequireWholeParts { get; }

        public DivideBothSides(Rational divisor, bool requireWholeParts = true) { Divisor = divisor; RequireWholeParts = requireWholeParts; }
        public override string Id => OperationIds.DivideBothSides;

        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            o = null; r = RejectionReason.None;
            if (Divisor.IsZero) { r = RejectionReason.DivisionByZero; return false; }
            Polynomial l, rr;
            if (RequireWholeParts)
            {
                if (!Divisor.IsInteger || Divisor.Numerator <= 0 || Divisor.Numerator > int.MaxValue ||
                    !e.Left.TryDivideIntoWholeParts((int)Divisor.Numerator, out l) ||
                    !e.Right.TryDivideIntoWholeParts((int)Divisor.Numerator, out rr))
                { r = RejectionReason.NotDivisibleIntoWholeParts; return false; }
            }
            else
            {
                e.Left.TryDivide(Divisor, out l);
                e.Right.TryDivide(Divisor, out rr);
            }
            o = new Equation(l, rr);
            return true;
        }
    }

    public sealed class SwapSides : EquationOperation
    {
        public override string Id => OperationIds.SwapSides;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            r = RejectionReason.None;
            o = new Equation(e.RightExpr, e.LeftExpr);
            return true;
        }
    }

    /// <summary>Retirar algo de apenas um lado. Existe para que o jogo possa REJEITAR com motivo claro.</summary>
    public sealed class RemoveFromOneSide : EquationOperation
    {
        public Side Side { get; }
        public Polynomial Amount { get; }
        public RemoveFromOneSide(Side side, Polynomial amount) { Side = side; Amount = amount; }
        public override string Id => OperationIds.RemoveFromOneSide;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            r = RejectionReason.None;
            o = Side == Side.Left ? new Equation(e.Left.Subtract(Amount), e.Right) : new Equation(e.Left, e.Right.Subtract(Amount));
            return true;
        }
    }

    public sealed class DivideOneSide : EquationOperation
    {
        public Side Side { get; }
        public Rational Divisor { get; }
        public DivideOneSide(Side side, Rational divisor) { Side = side; Divisor = divisor; }
        public override string Id => OperationIds.DivideOneSide;
        protected override bool TryCompute(Equation e, out Equation o, out RejectionReason r)
        {
            o = null; r = RejectionReason.None;
            if (Divisor.IsZero) { r = RejectionReason.DivisionByZero; return false; }
            var scaled = e[Side].Scale(Divisor.Reciprocal);
            o = Side == Side.Left ? new Equation(scaled, e.Right) : new Equation(e.Left, scaled);
            return true;
        }
    }
}
