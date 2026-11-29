using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Parte literal de um termo: produto de variáveis com expoentes (ex.: x, x², x·y).
    /// O monômio vazio representa a parte constante.
    /// Dois termos são "semelhantes" quando têm o mesmo monômio.
    /// </summary>
    public sealed class Monomial : IEquatable<Monomial>, IComparable<Monomial>
    {
        public static readonly Monomial Constant = new Monomial(new SortedDictionary<string, int>(StringComparer.Ordinal));

        private readonly KeyValuePair<string, int>[] _factors; // ordenado por nome da variável
        private readonly int _hash;

        private Monomial(SortedDictionary<string, int> factors)
        {
            _factors = factors.Where(f => f.Value != 0).ToArray();
            unchecked
            {
                int h = 17;
                foreach (var f in _factors) h = h * 31 + StringComparer.Ordinal.GetHashCode(f.Key) * 7 + f.Value;
                _hash = h;
            }
        }

        public static Monomial Of(string variable, int power = 1)
        {
            if (string.IsNullOrEmpty(variable)) throw new ArgumentException("Nome de variável vazio.", nameof(variable));
            if (power == 0) return Constant;
            var d = new SortedDictionary<string, int>(StringComparer.Ordinal) { { Normalize(variable), power } };
            return new Monomial(d);
        }

        /// <summary>Nomes de variáveis são case-insensitive no jogo ("X" == "x").</summary>
        public static string Normalize(string variable) => variable.Trim().ToLowerInvariant();

        public bool IsConstant => _factors.Length == 0;
        public int Degree => _factors.Sum(f => f.Value);
        public IEnumerable<KeyValuePair<string, int>> Factors => _factors;
        public IEnumerable<string> Variables => _factors.Select(f => f.Key);

        public int PowerOf(string variable)
        {
            variable = Normalize(variable);
            foreach (var f in _factors) if (f.Key == variable) return f.Value;
            return 0;
        }

        public Monomial Multiply(Monomial other)
        {
            var d = new SortedDictionary<string, int>(StringComparer.Ordinal);
            foreach (var f in _factors) d[f.Key] = f.Value;
            foreach (var f in other._factors) d[f.Key] = (d.TryGetValue(f.Key, out int p) ? p : 0) + f.Value;
            return new Monomial(d);
        }

        public Rational Evaluate(IReadOnlyDictionary<string, Rational> values)
        {
            Rational result = Rational.One;
            foreach (var f in _factors)
            {
                if (!values.TryGetValue(f.Key, out Rational v))
                    throw new KeyNotFoundException("Valor da variável '" + f.Key + "' não informado.");
                for (int i = 0; i < Math.Abs(f.Value); i++) result = f.Value > 0 ? result * v : result / v;
            }
            return result;
        }

        public bool Equals(Monomial other)
        {
            if (ReferenceEquals(this, other)) return true;
            if (other is null || other._hash != _hash || other._factors.Length != _factors.Length) return false;
            for (int i = 0; i < _factors.Length; i++)
            {
                if (_factors[i].Key != other._factors[i].Key || _factors[i].Value != other._factors[i].Value) return false;
            }
            return true;
        }

        public override bool Equals(object obj) => obj is Monomial m && Equals(m);
        public override int GetHashCode() => _hash;

        /// <summary>Ordenação canônica: maior grau primeiro, depois ordem alfabética; constante por último.</summary>
        public int CompareTo(Monomial other)
        {
            if (other is null) return -1;
            int byDegree = other.Degree.CompareTo(Degree);
            if (byDegree != 0) return byDegree;
            int n = Math.Min(_factors.Length, other._factors.Length);
            for (int i = 0; i < n; i++)
            {
                int c = string.CompareOrdinal(_factors[i].Key, other._factors[i].Key);
                if (c != 0) return c;
                c = other._factors[i].Value.CompareTo(_factors[i].Value);
                if (c != 0) return c;
            }
            return _factors.Length.CompareTo(other._factors.Length);
        }

        public override string ToString()
        {
            if (IsConstant) return string.Empty;
            var sb = new StringBuilder();
            foreach (var f in _factors)
            {
                sb.Append(f.Key);
                if (f.Value != 1) sb.Append('^').Append(f.Value);
            }
            return sb.ToString();
        }
    }
}
