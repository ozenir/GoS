using System;
using System.Collections.Generic;
using System.Globalization;

namespace HiddenVariable.Algebra
{
    /// <summary>
    /// Parser de expressões para autoria de fases e testes (o jogador nunca digita notação).
    /// Aceita: inteiros, decimais, variáveis (letras), + - * / × · ÷, parênteses,
    /// multiplicação implícita ("2x", "3(x+2)", "2xy"), menos unário e "=" para igualdades.
    /// Variáveis são letras únicas: "xy" significa x·y.
    /// </summary>
    public static class ExpressionParser
    {
        public static Expr ParseExpression(string text)
        {
            var p = new Parser(text);
            var e = p.ParseSum();
            p.ExpectEnd();
            return e;
        }

        public static Equation ParseEquation(string text)
        {
            if (text == null) throw new AlgebraException("Igualdade vazia.");
            int eq = text.IndexOf('=');
            if (eq < 0 || text.IndexOf('=', eq + 1) >= 0)
                throw new AlgebraException("Uma igualdade precisa de exatamente um '=': " + text);
            var left = ParseExpression(text.Substring(0, eq));
            var right = ParseExpression(text.Substring(eq + 1));
            return new Equation(left, right);
        }

        public static bool TryParseEquation(string text, out Equation equation, out string error)
        {
            try { equation = ParseEquation(text); error = null; return true; }
            catch (Exception ex) when (ex is AlgebraException || ex is FormatException || ex is OverflowException)
            { equation = null; error = ex.Message; return false; }
        }

        private sealed class Parser
        {
            private readonly string _s;
            private int _i;

            public Parser(string s) { _s = s ?? string.Empty; }

            public void ExpectEnd()
            {
                SkipWs();
                if (_i < _s.Length) throw Error("Símbolo inesperado '" + _s[_i] + "'");
            }

            // sum := product (('+'|'-') product)*
            public Expr ParseSum()
            {
                var terms = new List<Expr> { ParseProduct() };
                while (true)
                {
                    SkipWs();
                    if (Match('+')) terms.Add(ParseProduct());
                    else if (Match('-') || Match('−')) terms.Add(Expr.Neg(ParseProduct()));
                    else break;
                }
                return terms.Count == 1 ? terms[0] : new SumExpr(terms);
            }

            // product := unary (('*'|'/'|implícito) unary)*
            private Expr ParseProduct()
            {
                Expr left = ParseUnary();
                var factors = new List<Expr> { left };
                while (true)
                {
                    SkipWs();
                    if (Match('*') || Match('×') || Match('·'))
                    {
                        factors.Add(ParseUnary());
                    }
                    else if (Match('/') || Match('÷'))
                    {
                        Expr num = factors.Count == 1 ? factors[0] : new ProductExpr(factors);
                        Expr den = ParseUnary();
                        factors = new List<Expr> { new QuotientExpr(num, den) };
                    }
                    else if (_i < _s.Length && (char.IsLetter(_s[_i]) || _s[_i] == '('))
                    {
                        factors.Add(ParseUnary()); // multiplicação implícita
                    }
                    else break;
                }
                return factors.Count == 1 ? factors[0] : new ProductExpr(factors);
            }

            private Expr ParseUnary()
            {
                SkipWs();
                if (Match('-') || Match('−')) return Expr.Neg(ParseUnary());
                if (Match('+')) return ParseUnary();
                return ParseAtom();
            }

            private Expr ParseAtom()
            {
                SkipWs();
                if (_i >= _s.Length) throw Error("Expressão incompleta");
                char c = _s[_i];
                if (c == '(')
                {
                    _i++;
                    var inner = ParseSum();
                    SkipWs();
                    if (!Match(')')) throw Error("Parêntese não fechado");
                    return inner;
                }
                if (char.IsDigit(c) || c == '.')
                {
                    int start = _i;
                    while (_i < _s.Length && (char.IsDigit(_s[_i]) || _s[_i] == '.')) _i++;
                    string num = _s.Substring(start, _i - start);
                    if (!Rational.TryParse(num, out var r)) throw Error("Número inválido '" + num + "'");
                    return Expr.Num(r);
                }
                if (char.IsLetter(c))
                {
                    _i++;
                    return Expr.Var(c.ToString(CultureInfo.InvariantCulture));
                }
                throw Error("Símbolo inesperado '" + c + "'");
            }

            private bool Match(char c)
            {
                SkipWs();
                if (_i < _s.Length && _s[_i] == c) { _i++; return true; }
                return false;
            }

            private void SkipWs() { while (_i < _s.Length && char.IsWhiteSpace(_s[_i])) _i++; }

            private AlgebraException Error(string msg) => new AlgebraException(msg + " na posição " + _i + " de \"" + _s + "\".");
        }
    }
}
