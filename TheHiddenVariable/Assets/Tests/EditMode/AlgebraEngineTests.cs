using System.Collections.Generic;
using HiddenVariable.Algebra;
using NUnit.Framework;

namespace HiddenVariable.Tests
{
    /// <summary>
    /// Especificação de testes do motor algébrico (tabela do GDD) + casos extras.
    /// Rodam na Unity (Test Runner → EditMode) e fora dela (dotnet test em Tools/LogicTests).
    /// </summary>
    public class AlgebraEngineTests
    {
        private static Polynomial P(string s) => Polynomial.Parse(s);

        // ---------- Tabela do GDD ----------

        [Test] public void Gdd_XplusXplusX_NormalizesTo_3X() => Assert.AreEqual(P("3x"), P("X+X+X"));

        [Test] public void Gdd_3_XPlus2_DistributesTo_3XPlus6() => Assert.AreEqual(P("3x + 6"), P("3(X + 2)"));

        [Test] public void Gdd_3XPlus6_DividedBy3_Is_XPlus2() => Assert.AreEqual(P("x + 2"), P("(3X + 6) ÷ 3"));

        [Test]
        public void Gdd_Remove4FromBothSides_IsAccepted_AndGives_2XEquals8()
        {
            var eq = Equation.Parse("2X + 4 = 12");
            var r = new RemoveFromBothSides(P("4")).Apply(eq);
            Assert.IsTrue(r.Accepted, r.ToString());
            Assert.AreEqual(P("2x"), r.After.Left);
            Assert.AreEqual(P("8"), r.After.Right);
        }

        [Test]
        public void Gdd_Remove4FromOneSide_IsRejected()
        {
            var eq = Equation.Parse("2X + 4 = 12");
            var r = new RemoveFromOneSide(Side.Left, P("4")).Apply(eq);
            Assert.IsFalse(r.Accepted);
            Assert.AreEqual(RejectionReason.BreaksEquivalence, r.Reason);
        }

        [Test] public void Gdd_3XPlus2X_GroupsAs_5X()
        {
            Assert.IsTrue(TermRules.CanGroup(new[] { P("3x"), P("2x") }, out var g));
            Assert.AreEqual(P("5x"), g);
        }

        [Test] public void Gdd_3XPlus2Y_AreNotLikeTerms()
        {
            Assert.IsFalse(TermRules.AreLikeTerms(P("3x"), P("2y")));
            Assert.IsFalse(TermRules.CanGroup(new[] { P("3x"), P("2y") }, out _));
        }

        // ---------- Fase 1.07: sequência completa ----------

        [Test]
        public void Level107_FullSequence_DiscoversXEquals4()
        {
            var eq = Equation.Parse("2x + 4 = 12");
            var step1 = new RemoveFromBothSides(P("4")).Apply(eq);
            Assert.IsTrue(step1.Accepted);
            var step2 = new DivideBothSides(2).Apply(step1.After);
            Assert.IsTrue(step2.Accepted);
            Assert.IsTrue(step2.After.IsIsolated(out var v, out var value));
            Assert.AreEqual("x", v);
            Assert.AreEqual(new Rational(4), value);
        }

        [Test]
        public void DivideOnlyOneSide_IsRejected()
        {
            var r = new DivideOneSide(Side.Left, 2).Apply(Equation.Parse("2x = 8"));
            Assert.IsFalse(r.Accepted);
        }

        [Test]
        public void AlternativeValidPath_IsAccepted()
        {
            // Dividir primeiro: (2x + 4)/2 = 12/2 → x + 2 = 6 — caminho alternativo e válido.
            var r = new DivideBothSides(2).Apply(Equation.Parse("2x + 4 = 12"));
            Assert.IsTrue(r.Accepted);
            Assert.AreEqual(P("x + 2"), r.After.Left);
            Assert.AreEqual(P("6"), r.After.Right);
        }

        [Test]
        public void DivisionIntoWholeParts_RejectsUnevenSplit()
        {
            var r = new DivideBothSides(2).Apply(Equation.Parse("2x + 3 = 9"));
            Assert.IsFalse(r.Accepted);
            Assert.AreEqual(RejectionReason.NotDivisibleIntoWholeParts, r.Reason);
            // Em modo racional (níveis futuros com frações) a mesma divisão é válida.
            Assert.IsTrue(new DivideBothSides(2, requireWholeParts: false).Apply(Equation.Parse("2x + 3 = 9")).Accepted);
        }

        [Test]
        public void DivideByZero_IsRejected()
        {
            Assert.AreEqual(RejectionReason.DivisionByZero, new DivideBothSides(0, false).Apply(Equation.Parse("x = 1")).Reason);
        }

        [Test]
        public void NotAllowedOperation_IsRejectedByLevelRules()
        {
            var r = new DivideBothSides(2).Apply(Equation.Parse("2x = 8"), new HashSet<string> { OperationIds.RemoveEqualAmount });
            Assert.AreEqual(RejectionReason.NotAllowedInThisLevel, r.Reason);
        }

        [Test]
        public void UnknownsOnBothSides_Solve()
        {
            var eq = Equation.Parse("3x + 2 = x + 10");
            Assert.IsTrue(eq.TrySolveLinear(out var v, out var value));
            Assert.AreEqual("x", v);
            Assert.AreEqual(new Rational(4), value);
            var r = new RemoveFromBothSides(P("x")).Apply(eq);
            Assert.IsTrue(r.Accepted);
            Assert.AreEqual(P("2x + 2"), r.After.Left);
        }

        [Test]
        public void SwapSides_IsEquivalent() => Assert.IsTrue(new SwapSides().Apply(Equation.Parse("12 = 2x + 4")).Accepted);

        [Test]
        public void Tilt_UsesHiddenValues()
        {
            var hidden = new Dictionary<string, Rational> { { "x", 4 } };
            Assert.AreEqual(0, Equation.Parse("2x + 4 = 12").Tilt(hidden));
            Assert.Greater(Equation.Parse("2x + 4 = 8").Tilt(hidden), 0);
            Assert.Less(Equation.Parse("2x = 12").Tilt(hidden), 0);
        }

        // ---------- Representação ----------

        [Test]
        public void Rational_ArithmeticIsExact()
        {
            Assert.AreEqual(new Rational(1, 2), new Rational(2, 4));
            Assert.AreEqual(new Rational(5, 6), new Rational(1, 2) + new Rational(1, 3));
            Assert.AreEqual(Rational.Parse("0.25"), new Rational(1, 4));
            Assert.AreEqual("-3/4", new Rational(3, -4).ToString());
        }

        [Test]
        public void Parser_HandlesImplicitMultiplicationNegativesAndSymbols()
        {
            Assert.AreEqual(P("2x - 3"), P("2·x − 3"));
            Assert.AreEqual(P("-x + 4"), P("-(x - 4)"));
            Assert.AreEqual(P("x*x + 2x"), P("x(x + 2)"));
            Assert.AreEqual(P("6xy"), P("2x × 3y"));
            Assert.AreEqual(P("x/2"), P("x ÷ 2"));
        }

        [Test]
        public void Parser_RejectsMalformedInput()
        {
            Assert.Throws<AlgebraException>(() => P("2x +"));
            Assert.Throws<AlgebraException>(() => P("(x + 2"));
            Assert.IsFalse(ExpressionParser.TryParseEquation("2x = 3 = 4", out _, out _));
        }

        [Test]
        public void Polynomial_ToString_IsCanonical()
        {
            Assert.AreEqual("3x + 6", P("3(x+2)").ToString());
            Assert.AreEqual("2x - 4", P("-4 + 2x").ToString());
            Assert.AreEqual("0", P("x - x").ToString());
        }

        [Test]
        public void Structural_Replicate_KeepsGroupShape()
        {
            var group = ExpressionParser.ParseExpression("x + 2");
            var tripled = StructuralOps.Replicate(group, 3);
            Assert.IsInstanceOf<SumExpr>(tripled);
            Assert.AreEqual(3, ((SumExpr)tripled).Terms.Count);
            Assert.AreEqual(P("3x + 6"), tripled.Normalize());
        }

        [Test]
        public void Structural_SplitEvenly()
        {
            Assert.IsTrue(StructuralOps.TrySplitEvenly(P("3x + 6"), 3, out var parts));
            Assert.AreEqual(3, parts.Count);
            Assert.AreEqual(P("x + 2"), parts[0]);
            Assert.IsFalse(StructuralOps.TrySplitEvenly(P("3x + 5"), 3, out _));
        }

        [Test]
        public void Substitute_And_Evaluate()
        {
            var p = P("2x + 4");
            Assert.AreEqual(P("12"), p.Substitute("x", P("4")));
            Assert.AreEqual(new Rational(12), p.Evaluate(new Dictionary<string, Rational> { { "x", 4 } }));
        }
    }
}
