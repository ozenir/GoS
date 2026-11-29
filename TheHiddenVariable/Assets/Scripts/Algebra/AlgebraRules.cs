using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Regra crítica do GDD: uma transformação precisa preservar a equivalência.
    /// Critério: (L − R) depois = k · (L − R) antes, com k ≠ 0.
    /// Somar/retirar a mesma coisa dos dois lados mantém L − R; multiplicar/dividir ambos por k o escala.
    /// Qualquer sequência alternativa que satisfaça isso é aceita (liberdade de solução).
    /// </summary>
    public static class EquivalenceValidator
    {
        public static bool AreEquivalent(Equation before, Equation after)
        {
            if (before == null || after == null) return false;
            if (after.Difference.IsNonZeroMultipleOf(before.Difference, out _)) return true;
            // Troca de lados: L − R vira R − L (k = −1), já coberto acima.
            // Caso linear com solução única: mesma solução = mesma relação.
            if (before.TrySolveLinear(out var v1, out var s1) && after.TrySolveLinear(out var v2, out var s2))
                return v1 == v2 && s1 == s2 && before.Difference.Variables.SequenceEqual(after.Difference.Variables);
            return false;
        }
    }

    /// <summary>Regras de agrupamento (termos semelhantes).</summary>
    public static class TermRules
    {
        /// <summary>Dois termos são semelhantes quando têm exatamente a mesma parte literal (3X e 2X sim; 3X e 2Y não).</summary>
        public static bool AreLikeTerms(Polynomial a, Polynomial b)
        {
            if (a == null || b == null || a.TermCount != 1 || b.TermCount != 1) return false;
            return a.Terms.First().Key.Equals(b.Terms.First().Key);
        }

        /// <summary>Um conjunto pode virar uma única estrutura quando todos os elementos são termos semelhantes.</summary>
        public static bool CanGroup(IEnumerable<Polynomial> items, out Polynomial grouped)
        {
            grouped = null;
            var list = items?.Where(p => p != null && !p.IsZero).ToList();
            if (list == null || list.Count < 2) return false;
            if (list.Any(p => p.TermCount != 1)) return false;
            var key = list[0].Terms.First().Key;
            if (list.Any(p => !p.Terms.First().Key.Equals(key))) return false;
            grouped = list.Aggregate(Polynomial.Zero, (acc, p) => acc.Add(p));
            return !grouped.IsZero;
        }
    }

    /// <summary>
    /// Operações estruturais usadas pelas máquinas: preservam a forma do conjunto
    /// para que a animação mostre "três grupos de (X + 2)" e não apenas "3X + 6".
    /// </summary>
    public static class StructuralOps
    {
        /// <summary>Multiplicador: replica a estrutura inteira n vezes. 3·(X + 2) → (X+2) + (X+2) + (X+2).</summary>
        public static Expr Replicate(Expr group, int times)
        {
            if (times <= 0) throw new AlgebraException("O multiplicador precisa de um fator positivo.");
            var copies = new List<Expr>();
            for (int i = 0; i < times; i++) copies.Add(group.Clone());
            return new SumExpr(copies);
        }

        /// <summary>Distributiva: k·(a + b + …) → k·a + k·b + …</summary>
        public static Expr Distribute(Rational factor, Expr group)
        {
            if (group is SumExpr sum)
                return new SumExpr(sum.Terms.Select(t => (Expr)new ProductExpr(new[] { Expr.Num(factor), t })));
            return new ProductExpr(new[] { Expr.Num(factor), group });
        }

        /// <summary>Divisor: separa um conjunto em n partes iguais com peças inteiras. (3X + 6) ÷ 3 → 3 partes de (X + 2).</summary>
        public static bool TrySplitEvenly(Polynomial set, int parts, out IReadOnlyList<Polynomial> result)
        {
            result = null;
            if (!set.TryDivideIntoWholeParts(parts, out var share)) return false;
            var list = new List<Polynomial>();
            for (int i = 0; i < parts; i++) list.Add(share);
            result = list;
            return true;
        }
    }
}
