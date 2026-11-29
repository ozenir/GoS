using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Algebra
{
    public enum Side { Left, Right }

    /// <summary>
    /// Relação de igualdade entre duas expressões (o que o Equilibrador representa).
    /// Guarda a AST de cada lado (estrutura) e sua forma normal (valor).
    /// </summary>
    public sealed class Equation
    {
        public Expr LeftExpr { get; }
        public Expr RightExpr { get; }
        public Polynomial Left { get; }
        public Polynomial Right { get; }

        public Equation(Expr left, Expr right)
        {
            LeftExpr = left;
            RightExpr = right;
            Left = left.Normalize();
            Right = right.Normalize();
        }

        public Equation(Polynomial left, Polynomial right)
            : this(PolynomialExpr.From(left), PolynomialExpr.From(right)) { }

        public static Equation Parse(string text) => ExpressionParser.ParseEquation(text);

        public Polynomial this[Side side] => side == Side.Left ? Left : Right;

        /// <summary>L − R. Duas igualdades são equivalentes (no sentido do jogo) quando seus L − R são proporcionais.</summary>
        public Polynomial Difference => Left.Subtract(Right);

        public IReadOnlyCollection<string> Variables =>
            Left.Variables.Concat(Right.Variables).Distinct().OrderBy(v => v, System.StringComparer.Ordinal).ToList();

        public bool IsSatisfiedBy(IReadOnlyDictionary<string, Rational> values) => Left.Evaluate(values) == Right.Evaluate(values);

        /// <summary>Compara os dois lados com valores ocultos: &lt;0 pende à direita, &gt;0 pende à esquerda, 0 equilibrado.</summary>
        public int Tilt(IReadOnlyDictionary<string, Rational> values) => Left.Evaluate(values).CompareTo(Right.Evaluate(values));

        /// <summary>Verdadeiro quando um lado é exatamente a variável isolada e o outro é constante (ex.: x = 4).</summary>
        public bool IsIsolated(out string variable, out Rational value)
        {
            variable = null; value = Rational.Zero;
            if (TryIsolated(Left, Right, out variable, out value)) return true;
            return TryIsolated(Right, Left, out variable, out value);
        }

        private static bool TryIsolated(Polynomial a, Polynomial b, out string variable, out Rational value)
        {
            variable = null; value = Rational.Zero;
            if (a.TermCount != 1 || !b.IsConstant) return false;
            var term = a.Terms.First();
            if (term.Value != Rational.One || term.Key.Degree != 1 || term.Key.Variables.Count() != 1) return false;
            variable = term.Key.Variables.First();
            value = b.ConstantTerm;
            return true;
        }

        /// <summary>Resolve igualdades lineares de uma variável (ax + b = cx + d). Retorna false se não houver solução única.</summary>
        public bool TrySolveLinear(out string variable, out Rational value)
        {
            variable = null; value = Rational.Zero;
            var diff = Difference;
            var vars = diff.Variables;
            if (vars.Count != 1 || !diff.IsLinear) return false;
            variable = vars.First();
            var a = diff.CoefficientOf(variable);
            if (a.IsZero) return false;
            value = -diff.ConstantTerm / a;
            return true;
        }

        public override string ToString() => Left + " = " + Right;
    }

    /// <summary>Embrulha um polinômio já normalizado como nó de AST (soma de termos).</summary>
    public sealed class PolynomialExpr : Expr
    {
        public Polynomial Value { get; }
        private PolynomialExpr(Polynomial value) { Value = value; }
        public static Expr From(Polynomial p) => new PolynomialExpr(p);
        public override Polynomial Normalize() => Value;
        public override Expr Clone() => this;
        public override string ToString() => Value.ToString();
    }
}
