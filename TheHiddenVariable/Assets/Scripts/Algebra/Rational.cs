using System;
using System.Globalization;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Número racional exato (numerador/denominador). O motor algébrico nunca usa float/double,
    /// para que comparações de equivalência sejam sempre exatas.
    /// Invariantes: denominador &gt; 0 e fração sempre reduzida.
    /// </summary>
    [Serializable]
    public readonly struct Rational : IEquatable<Rational>, IComparable<Rational>
    {
        public readonly long Numerator;
        public readonly long Denominator;

        public static readonly Rational Zero = new Rational(0, 1);
        public static readonly Rational One = new Rational(1, 1);
        public static readonly Rational MinusOne = new Rational(-1, 1);

        public Rational(long numerator, long denominator = 1)
        {
            if (denominator == 0) throw new DivideByZeroException("Denominador não pode ser zero.");
            if (denominator < 0) { numerator = -numerator; denominator = -denominator; }
            long g = Gcd(Math.Abs(numerator), denominator);
            if (g > 1) { numerator /= g; denominator /= g; }
            Numerator = numerator;
            Denominator = denominator == 0 ? 1 : denominator;
        }

        public bool IsZero => Numerator == 0;
        public bool IsInteger => Denominator == 1;
        public bool IsNegative => Numerator < 0;
        public int Sign => Math.Sign(Numerator);
        public Rational Abs => new Rational(Math.Abs(Numerator), Denominator);
        public Rational Reciprocal => new Rational(Denominator, Numerator);

        public static Rational FromInt(long value) => new Rational(value, 1);

        public static Rational operator +(Rational a, Rational b) =>
            new Rational(checked(a.Numerator * b.Denominator + b.Numerator * a.Denominator), checked(a.Denominator * b.Denominator));

        public static Rational operator -(Rational a, Rational b) =>
            new Rational(checked(a.Numerator * b.Denominator - b.Numerator * a.Denominator), checked(a.Denominator * b.Denominator));

        public static Rational operator -(Rational a) => new Rational(-a.Numerator, a.Denominator);

        public static Rational operator *(Rational a, Rational b) =>
            new Rational(checked(a.Numerator * b.Numerator), checked(a.Denominator * b.Denominator));

        public static Rational operator /(Rational a, Rational b)
        {
            if (b.IsZero) throw new DivideByZeroException("Divisão por zero.");
            return new Rational(checked(a.Numerator * b.Denominator), checked(a.Denominator * b.Numerator));
        }

        public static implicit operator Rational(long value) => new Rational(value, 1);
        public static implicit operator Rational(int value) => new Rational(value, 1);

        public static bool operator ==(Rational a, Rational b) => a.Equals(b);
        public static bool operator !=(Rational a, Rational b) => !a.Equals(b);
        public static bool operator <(Rational a, Rational b) => a.CompareTo(b) < 0;
        public static bool operator >(Rational a, Rational b) => a.CompareTo(b) > 0;
        public static bool operator <=(Rational a, Rational b) => a.CompareTo(b) <= 0;
        public static bool operator >=(Rational a, Rational b) => a.CompareTo(b) >= 0;

        public bool Equals(Rational other)
        {
            // Normaliza o caso default(Rational) (0/0) como zero.
            long d1 = Denominator == 0 ? 1 : Denominator;
            long d2 = other.Denominator == 0 ? 1 : other.Denominator;
            return Numerator == other.Numerator && d1 == d2;
        }

        public override bool Equals(object obj) => obj is Rational r && Equals(r);

        public override int GetHashCode()
        {
            unchecked { return (Numerator.GetHashCode() * 397) ^ (Denominator == 0 ? 1 : Denominator).GetHashCode(); }
        }

        public int CompareTo(Rational other)
        {
            long d1 = Denominator == 0 ? 1 : Denominator;
            long d2 = other.Denominator == 0 ? 1 : other.Denominator;
            return checked(Numerator * d2).CompareTo(checked(other.Numerator * d1));
        }

        /// <summary>Verdadeiro se este valor dividido por <paramref name="divisor"/> resulta em inteiro.</summary>
        public bool IsDivisibleBy(Rational divisor) => !divisor.IsZero && (this / divisor).IsInteger;

        public double ToDouble() => (double)Numerator / (Denominator == 0 ? 1 : Denominator);

        public override string ToString() =>
            Denominator == 1 || Denominator == 0
                ? Numerator.ToString(CultureInfo.InvariantCulture)
                : Numerator.ToString(CultureInfo.InvariantCulture) + "/" + Denominator.ToString(CultureInfo.InvariantCulture);

        /// <summary>Aceita "3", "-4", "1/2", "-3/4" e "0.25".</summary>
        public static bool TryParse(string text, out Rational value)
        {
            value = Zero;
            if (string.IsNullOrWhiteSpace(text)) return false;
            text = text.Trim();
            int slash = text.IndexOf('/');
            if (slash >= 0)
            {
                if (!long.TryParse(text.Substring(0, slash), NumberStyles.Integer, CultureInfo.InvariantCulture, out long n)) return false;
                if (!long.TryParse(text.Substring(slash + 1), NumberStyles.Integer, CultureInfo.InvariantCulture, out long d) || d == 0) return false;
                value = new Rational(n, d);
                return true;
            }
            int dot = text.IndexOf('.');
            if (dot >= 0)
            {
                string digits = text.Replace(".", string.Empty);
                int decimals = text.Length - dot - 1;
                if (decimals > 9 || !long.TryParse(digits, NumberStyles.Integer, CultureInfo.InvariantCulture, out long raw)) return false;
                long den = 1;
                for (int i = 0; i < decimals; i++) den *= 10;
                value = new Rational(raw, den);
                return true;
            }
            if (!long.TryParse(text, NumberStyles.Integer, CultureInfo.InvariantCulture, out long whole)) return false;
            value = new Rational(whole, 1);
            return true;
        }

        public static Rational Parse(string text)
        {
            if (!TryParse(text, out Rational r)) throw new FormatException("Número racional inválido: " + text);
            return r;
        }

        private static long Gcd(long a, long b)
        {
            while (b != 0) { long t = a % b; a = b; b = t; }
            return a == 0 ? 1 : a;
        }
    }
}
