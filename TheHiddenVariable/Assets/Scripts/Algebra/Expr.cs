using System;
using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Árvore sintática abstrata (AST) de uma expressão.
    /// Preserva a ESTRUTURA (ex.: 3(X + 2) é um produto de 3 por um grupo), enquanto
    /// <see cref="Polynomial"/> guarda apenas o VALOR normalizado (3x + 6).
    /// As máquinas do jogo trabalham sobre a estrutura; a validação usa a forma normal.
    /// </summary>
    public abstract class Expr
    {
        public abstract Polynomial Normalize();
        public abstract Expr Clone();
        public abstract override string ToString();

        public Rational Evaluate(IReadOnlyDictionary<string, Rational> values) => Normalize().Evaluate(values);

        // Fábricas curtas
        public static Expr Num(Rational value) => new ConstantExpr(value);
        public static Expr Var(string name) => new VariableExpr(name);
        public static Expr Add(params Expr[] terms) => new SumExpr(terms);
        public static Expr Mul(params Expr[] factors) => new ProductExpr(factors);
        public static Expr Neg(Expr operand) => new NegateExpr(operand);
        public static Expr Div(Expr numerator, Expr denominator) => new QuotientExpr(numerator, denominator);
    }

    public sealed class ConstantExpr : Expr
    {
        public Rational Value { get; }
        public ConstantExpr(Rational value) { Value = value; }
        public override Polynomial Normalize() => Polynomial.Const(Value);
        public override Expr Clone() => new ConstantExpr(Value);
        public override string ToString() => Value.ToString();
    }

    public sealed class VariableExpr : Expr
    {
        public string Name { get; }
        public VariableExpr(string name) { Name = Monomial.Normalize(name); }
        public override Polynomial Normalize() => Polynomial.Var(Name);
        public override Expr Clone() => new VariableExpr(Name);
        public override string ToString() => Name;
    }

    public sealed class SumExpr : Expr
    {
        public IReadOnlyList<Expr> Terms { get; }
        public SumExpr(IEnumerable<Expr> terms) { Terms = terms.ToList(); }
        public override Polynomial Normalize() => Terms.Aggregate(Polynomial.Zero, (acc, t) => acc.Add(t.Normalize()));
        public override Expr Clone() => new SumExpr(Terms.Select(t => t.Clone()));
        public override string ToString() => "(" + string.Join(" + ", Terms.Select(t => t.ToString())) + ")";
    }

    public sealed class ProductExpr : Expr
    {
        public IReadOnlyList<Expr> Factors { get; }
        public ProductExpr(IEnumerable<Expr> factors) { Factors = factors.ToList(); }
        public override Polynomial Normalize() => Factors.Aggregate(Polynomial.Const(Rational.One), (acc, f) => acc.Multiply(f.Normalize()));
        public override Expr Clone() => new ProductExpr(Factors.Select(f => f.Clone()));
        public override string ToString() => string.Join("·", Factors.Select(f => f.ToString()));
    }

    public sealed class NegateExpr : Expr
    {
        public Expr Operand { get; }
        public NegateExpr(Expr operand) { Operand = operand; }
        public override Polynomial Normalize() => Operand.Normalize().Negate();
        public override Expr Clone() => new NegateExpr(Operand.Clone());
        public override string ToString() => "-" + Operand;
    }

    /// <summary>Quociente. Por ora o denominador precisa normalizar para uma constante não nula.</summary>
    public sealed class QuotientExpr : Expr
    {
        public Expr Numerator { get; }
        public Expr Denominator { get; }
        public QuotientExpr(Expr numerator, Expr denominator) { Numerator = numerator; Denominator = denominator; }

        public override Polynomial Normalize()
        {
            var den = Denominator.Normalize();
            if (!den.IsConstant || den.IsZero)
                throw new AlgebraException("Divisão só é suportada por constante não nula (recebido: " + den + ").");
            Numerator.Normalize().TryDivide(den.ConstantTerm, out var result);
            return result;
        }

        public override Expr Clone() => new QuotientExpr(Numerator.Clone(), Denominator.Clone());
        public override string ToString() => Numerator + " ÷ " + Denominator;
    }

    public class AlgebraException : Exception
    {
        public AlgebraException(string message) : base(message) { }
    }
}
