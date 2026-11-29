using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Forma normal (canônica) de uma expressão: soma de termos semelhantes já agrupados.
    /// Ex.: X + X + X  →  3x ;  3(X + 2) →  3x + 6.
    /// Imutável. Duas expressões são idênticas se e somente se suas formas normais são iguais.
    /// </summary>
    public sealed class Polynomial : IEquatable<Polynomial>
    {
        public static readonly Polynomial Zero = new Polynomial(new Dictionary<Monomial, Rational>());

        private readonly Dictionary<Monomial, Rational> _terms;

        private Polynomial(Dictionary<Monomial, Rational> terms)
        {
            _terms = new Dictionary<Monomial, Rational>();
            foreach (var t in terms) if (!t.Value.IsZero) _terms[t.Key] = t.Value;
        }

        // ---------- Construção ----------

        public static Polynomial Const(Rational value) =>
            new Polynomial(new Dictionary<Monomial, Rational> { { Monomial.Constant, value } });

        public static Polynomial Var(string variable, Rational coefficient) =>
            new Polynomial(new Dictionary<Monomial, Rational> { { Monomial.Of(variable), coefficient } });

        public static Polynomial Var(string variable) => Var(variable, Rational.One);

        public static Polynomial Term(Monomial monomial, Rational coefficient) =>
            new Polynomial(new Dictionary<Monomial, Rational> { { monomial, coefficient } });

        /// <summary>Atalho para testes e dados: "2x + 4".</summary>
        public static Polynomial Parse(string text) => ExpressionParser.ParseExpression(text).Normalize();

        // ---------- Consulta ----------

        public bool IsZero => _terms.Count == 0;
        public bool IsConstant => _terms.Keys.All(m => m.IsConstant);
        public int TermCount => _terms.Count;
        public int Degree => _terms.Count == 0 ? 0 : _terms.Keys.Max(m => m.Degree);

        /// <summary>Termos em ordem canônica (maior grau primeiro, constante por último).</summary>
        public IEnumerable<KeyValuePair<Monomial, Rational>> Terms => _terms.OrderBy(t => t.Key);

        public Rational CoefficientOf(Monomial monomial) => _terms.TryGetValue(monomial, out var c) ? c : Rational.Zero;
        public Rational CoefficientOf(string variable) => CoefficientOf(Monomial.Of(variable));
        public Rational ConstantTerm => CoefficientOf(Monomial.Constant);

        public IReadOnlyCollection<string> Variables =>
            _terms.Keys.SelectMany(m => m.Variables).Distinct().OrderBy(v => v, StringComparer.Ordinal).ToList();

        public bool ContainsVariable(string variable) => Variables.Contains(Monomial.Normalize(variable));

        /// <summary>Verdadeiro quando é linear (grau ≤ 1).</summary>
        public bool IsLinear => Degree <= 1;

        // ---------- Aritmética ----------

        public Polynomial Add(Polynomial other)
        {
            var d = new Dictionary<Monomial, Rational>(_terms);
            foreach (var t in other._terms) d[t.Key] = (d.TryGetValue(t.Key, out var c) ? c : Rational.Zero) + t.Value;
            return new Polynomial(d);
        }

        public Polynomial Negate() => Scale(Rational.MinusOne);
        public Polynomial Subtract(Polynomial other) => Add(other.Negate());

        public Polynomial Scale(Rational factor)
        {
            var d = new Dictionary<Monomial, Rational>();
            foreach (var t in _terms) d[t.Key] = t.Value * factor;
            return new Polynomial(d);
        }

        public Polynomial Multiply(Polynomial other)
        {
            var d = new Dictionary<Monomial, Rational>();
            foreach (var a in _terms)
            foreach (var b in other._terms)
            {
                var m = a.Key.Multiply(b.Key);
                d[m] = (d.TryGetValue(m, out var c) ? c : Rational.Zero) + a.Value * b.Value;
            }
            return new Polynomial(d);
        }

        /// <summary>Divisão por constante (sempre exata em racionais, exceto por zero).</summary>
        public bool TryDivide(Rational divisor, out Polynomial result)
        {
            result = null;
            if (divisor.IsZero) return false;
            result = Scale(divisor.Reciprocal);
            return true;
        }

        /// <summary>
        /// Divisão "física": cada coeficiente precisa ser divisível em partes inteiras.
        /// Usada pelo Divisor — (3X + 6) ÷ 3 = X + 2 é aceito; (2X + 3) ÷ 2 não é.
        /// </summary>
        public bool TryDivideIntoWholeParts(int parts, out Polynomial result)
        {
            result = null;
            if (parts <= 0) return false;
            foreach (var t in _terms)
                if (!t.Value.IsInteger || !t.Value.IsDivisibleBy(parts)) return false;
            result = Scale(new Rational(1, parts));
            return true;
        }

        public Rational Evaluate(IReadOnlyDictionary<string, Rational> values)
        {
            Rational sum = Rational.Zero;
            foreach (var t in _terms) sum += t.Value * t.Key.Evaluate(values);
            return sum;
        }

        /// <summary>Substitui uma variável por uma expressão.</summary>
        public Polynomial Substitute(string variable, Polynomial replacement)
        {
            variable = Monomial.Normalize(variable);
            Polynomial result = Zero;
            foreach (var t in _terms)
            {
                Polynomial term = Const(t.Value);
                foreach (var f in t.Key.Factors)
                {
                    Polynomial factor = f.Key == variable ? replacement : Var(f.Key);
                    if (f.Value < 0) throw new NotSupportedException("Substituição com expoente negativo não suportada.");
                    for (int i = 0; i < f.Value; i++) term = term.Multiply(factor);
                }
                result = result.Add(term);
            }
            return result;
        }

        /// <summary>
        /// Verifica se este polinômio é um múltiplo constante não nulo de <paramref name="other"/>
        /// (this = k · other, k ≠ 0). Base da checagem de equivalência de igualdades.
        /// </summary>
        public bool IsNonZeroMultipleOf(Polynomial other, out Rational factor)
        {
            factor = Rational.Zero;
            if (IsZero && other.IsZero) { factor = Rational.One; return true; }
            if (IsZero || other.IsZero || _terms.Count != other._terms.Count) return false;
            bool first = true;
            foreach (var t in _terms)
            {
                if (!other._terms.TryGetValue(t.Key, out var oc)) return false;
                var k = t.Value / oc;
                if (first) { factor = k; first = false; }
                else if (k != factor) return false;
            }
            return !factor.IsZero;
        }

        // ---------- Igualdade e texto ----------

        public bool Equals(Polynomial other)
        {
            if (ReferenceEquals(this, other)) return true;
            if (other is null || other._terms.Count != _terms.Count) return false;
            foreach (var t in _terms)
                if (!other._terms.TryGetValue(t.Key, out var c) || c != t.Value) return false;
            return true;
        }

        public override bool Equals(object obj) => obj is Polynomial p && Equals(p);

        public override int GetHashCode()
        {
            int h = 0;
            foreach (var t in _terms) h ^= t.Key.GetHashCode() * 397 ^ t.Value.GetHashCode();
            return h;
        }

        public static bool operator ==(Polynomial a, Polynomial b) => ReferenceEquals(a, b) || (!(a is null) && a.Equals(b));
        public static bool operator !=(Polynomial a, Polynomial b) => !(a == b);
        public static Polynomial operator +(Polynomial a, Polynomial b) => a.Add(b);
        public static Polynomial operator -(Polynomial a, Polynomial b) => a.Subtract(b);
        public static Polynomial operator -(Polynomial a) => a.Negate();
        public static Polynomial operator *(Polynomial a, Polynomial b) => a.Multiply(b);
        public static Polynomial operator *(Rational k, Polynomial a) => a.Scale(k);

        /// <summary>Notação interna (debug/editor). O jogador nunca vê este texto.</summary>
        public override string ToString()
        {
            if (IsZero) return "0";
            var sb = new StringBuilder();
            bool first = true;
            foreach (var t in Terms)
            {
                Rational c = t.Value;
                bool negative = c.IsNegative;
                if (first) { if (negative) sb.Append('-'); }
                else sb.Append(negative ? " - " : " + ");
                Rational abs = c.Abs;
                bool showCoefficient = t.Key.IsConstant || abs != Rational.One;
                if (showCoefficient)
                {
                    string s = abs.ToString();
                    if (!abs.IsInteger && !t.Key.IsConstant) s = "(" + s + ")";
                    sb.Append(s);
                }
                sb.Append(t.Key);
                first = false;
            }
            return sb.ToString();
        }
    }
}
