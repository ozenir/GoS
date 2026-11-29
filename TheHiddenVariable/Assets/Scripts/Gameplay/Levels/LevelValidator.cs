using System;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    public sealed class LevelValidationReport
    {
        public readonly List<string> Errors = new List<string>();
        public readonly List<string> Warnings = new List<string>();
        public bool IsValid => Errors.Count == 0;
        public override string ToString() =>
            (IsValid ? "OK" : "ERROS:\n  " + string.Join("\n  ", Errors)) +
            (Warnings.Count > 0 ? "\nAVISOS:\n  " + string.Join("\n  ", Warnings) : string.Empty);
    }

    /// <summary>
    /// Valida tipos, referências, limites, estados e consistência algébrica ANTES de carregar a fase
    /// (exigência do GDD). Usado pelo carregador, pelo Editor de Fases e pelos testes automáticos.
    /// </summary>
    public static class LevelValidator
    {
        public const int MaxBoardSize = 64;
        private static readonly HashSet<string> KnownGoals = new HashSet<string> { "open_gate", "reveal", "solve_lock", "reach" };

        public static LevelValidationReport Validate(LevelData d)
        {
            var r = new LevelValidationReport();
            if (d == null) { r.Errors.Add("Dados da fase ausentes."); return r; }
            if (string.IsNullOrWhiteSpace(d.levelId)) r.Errors.Add("levelId vazio.");
            if (d.inventorySlots < 1 || d.inventorySlots > 32) r.Errors.Add("inventorySlots deve estar entre 1 e 32.");

            // ---- Tabuleiro ----
            var b = d.board;
            if (b == null || b.width < 1 || b.height < 1 || b.width > MaxBoardSize || b.height > MaxBoardSize)
            {
                r.Errors.Add("Dimensões do tabuleiro inválidas (1.." + MaxBoardSize + ").");
                return r;
            }
            var rows = b.rows ?? new string[0];
            if (rows.Length != b.height) r.Errors.Add("board.rows tem " + rows.Length + " linhas; esperado " + b.height + ".");
            var legend = new Dictionary<char, EntityData>();
            foreach (var l in d.legend ?? new LegendEntry[0])
            {
                if (string.IsNullOrEmpty(l.symbol) || l.symbol.Length != 1) { r.Errors.Add("Símbolo de legenda deve ter 1 caractere: '" + l.symbol + "'."); continue; }
                char c = l.symbol[0];
                if (c == '#' || c == '.' || c == ' ' || c == '_') { r.Errors.Add("Símbolo reservado na legenda: '" + c + "'."); continue; }
                if (legend.ContainsKey(c)) r.Errors.Add("Símbolo duplicado na legenda: '" + c + "'.");
                legend[c] = l.entity;
            }

            var floor = new bool[b.width, b.height];
            var all = new List<EntityData>();
            // Símbolos fora da legenda são aceitos como "marcadores" se houver entidade explícita naquela célula.
            var explicitCells = new HashSet<GridPos>((d.entities ?? new EntityData[0]).Select(e => new GridPos(e.x, e.y)));
            for (int y = 0; y < Math.Min(rows.Length, b.height); y++)
            {
                var row = rows[y] ?? string.Empty;
                if (row.Length > b.width) r.Errors.Add("Linha " + y + " é maior que a largura (" + row.Length + " > " + b.width + ").");
                for (int x = 0; x < Math.Min(row.Length, b.width); x++)
                {
                    char c = row[x];
                    if (c == '#' || c == ' ' || c == '_') continue;
                    floor[x, y] = true;
                    if (c == '.') continue;
                    if (!legend.TryGetValue(c, out var def))
                    {
                        if (!explicitCells.Contains(new GridPos(x, y)))
                            r.Errors.Add("Símbolo '" + c + "' em (" + x + "," + y + ") não está na legenda nem marca uma entidade explícita.");
                        continue;
                    }
                    var copy = def.Clone(); copy.x = x; copy.y = y;
                    all.Add(copy);
                }
            }
            all.AddRange(d.entities ?? new EntityData[0]);

            bool Inside(int x, int y) => x >= 0 && y >= 0 && x < b.width && y < b.height;
            bool IsFloor(int x, int y) => Inside(x, y) && floor[x, y];
            void CheckCells(string owner, string field, CellRef[] cells)
            {
                foreach (var c in cells ?? new CellRef[0])
                    if (!IsFloor(c.x, c.y)) r.Errors.Add(owner + "." + field + ": célula (" + c.x + "," + c.y + ") fora do tabuleiro ou sem piso.");
            }

            // ---- Entidades ----
            var tags = new HashSet<string>();
            var solidCells = new Dictionary<GridPos, string>();
            var variablesUsed = new HashSet<string>();
            int players = 0;
            foreach (var e in all)
            {
                string label = (e.type ?? "?") + (string.IsNullOrEmpty(e.tag) ? "" : "[" + e.tag + "]") + "@(" + e.x + "," + e.y + ")";
                if (!EntityKinds.TryParse(e.type, out var kind)) { r.Errors.Add("Tipo desconhecido: " + label); continue; }
                if (kind == EntityKind.Player) players++;
                if (!IsFloor(e.x, e.y)) r.Errors.Add(label + ": posição fora do tabuleiro ou sem piso.");
                if (!string.IsNullOrEmpty(e.tag) && !tags.Add(e.tag)) r.Errors.Add("Tag duplicada: " + e.tag);

                if (kind == EntityKind.UnknownCore) variablesUsed.Add(Monomial.Normalize(string.IsNullOrEmpty(e.variable) ? "x" : e.variable));
                if (kind == EntityKind.Unit || kind == EntityKind.Group)
                {
                    if (!TryPoly(e.value, kind == EntityKind.Unit ? "1" : null, out var pv)) r.Errors.Add(label + ": valor inválido '" + e.value + "'.");
                    else foreach (var v in pv.Variables) variablesUsed.Add(v);
                }
                if (kind == EntityKind.Unit && TryPoly(e.value, "1", out var unitValue) && !unitValue.IsConstant)
                    r.Errors.Add(label + ": unidade precisa ter valor constante (use 'group' para expressões).");

                CheckCells(label, "cells", e.cells);
                var occupied = (e.cells != null && e.cells.Length > 0) ? e.cells.Select(c => c.ToGrid()).ToList() : new List<GridPos> { new GridPos(e.x, e.y) };
                bool solid = (EntityKinds.DefaultFlags(kind) & EntityFlags.Solid) != 0 && !(kind == EntityKind.Gate && e.startsOpen);
                if (solid)
                    foreach (var cell in occupied)
                    {
                        if (solidCells.TryGetValue(cell, out var other)) r.Errors.Add(label + " sobrepõe " + other + ".");
                        else solidCells[cell] = label;
                    }

                switch (kind)
                {
                    case EntityKind.Balance:
                        CheckCells(label, "leftPan", e.leftPan); CheckCells(label, "rightPan", e.rightPan);
                        if ((e.leftPan?.Length ?? 0) == 0 && string.IsNullOrWhiteSpace(e.leftCounterweight)) r.Errors.Add(label + ": prato esquerdo sem células e sem contrapeso.");
                        if ((e.rightPan?.Length ?? 0) == 0 && string.IsNullOrWhiteSpace(e.rightCounterweight)) r.Errors.Add(label + ": prato direito sem células e sem contrapeso.");
                        if (!TryPoly(e.leftCounterweight, "0", out _)) r.Errors.Add(label + ": leftCounterweight inválido.");
                        if (!TryPoly(e.rightCounterweight, "0", out _)) r.Errors.Add(label + ": rightCounterweight inválido.");
                        break;
                    case EntityKind.Grouper:
                        CheckCells(label, "zone", e.zone);
                        if ((e.zone?.Length ?? 0) < 2) r.Errors.Add(label + ": zona do agrupador precisa de pelo menos 2 células.");
                        break;
                    case EntityKind.Divider:
                        CheckCells(label, "inputs", e.inputs); CheckCells(label, "outputs", e.outputs);
                        if ((e.outputs?.Length ?? 0) < 2) r.Errors.Add(label + ": divisor precisa de pelo menos 2 saídas.");
                        break;
                    case EntityKind.Multiplier:
                        CheckCells(label, "inputs", e.inputs); CheckCells(label, "outputs", e.outputs);
                        if (e.factor < 2) r.Errors.Add(label + ": factor do multiplicador deve ser ≥ 2.");
                        break;
                    case EntityKind.Portal:
                        if (!PortalRule.TryTransform(string.IsNullOrEmpty(e.transform) ? "negate" : e.transform, Polynomial.Var("x"), out _))
                            r.Errors.Add(label + ": transform inválido '" + e.transform + "'.");
                        break;
                    case EntityKind.Gate:
                        if (string.IsNullOrWhiteSpace(e.condition) && !e.startsOpen) r.Warnings.Add(label + ": porta sem condição nunca abrirá.");
                        break;
                }
            }
            if (players != 1) r.Errors.Add("A fase precisa de exatamente 1 jogador (encontrados: " + players + ").");

            // Referências por tag nas condições de portas.
            foreach (var e in all.Where(e => e.type == "gate" && !string.IsNullOrEmpty(e.condition)))
                foreach (var part in e.condition.Split(';').Select(p => p.Trim()).Where(p => p.Length > 0))
                {
                    var kv = part.Split(new[] { ':' }, 2);
                    string type = kv[0].Trim();
                    string arg = kv.Length > 1 ? kv[1].Trim() : "";
                    if ((type == "solved" || type == "activated" || type == "plate") && !tags.Contains(arg))
                        r.Errors.Add("Condição '" + part + "' referencia tag inexistente.");
                    if (type == "sequence")
                        foreach (var t in arg.Split(',').Select(s => s.Trim()).Where(s => s.Length > 0 && !tags.Contains(s)))
                            r.Errors.Add("Condição de sequência referencia tag inexistente: " + t);
                }

            // ---- Álgebra ----
            var hidden = new Dictionary<string, Rational>();
            foreach (var hv in d.hiddenValues ?? new VariableValue[0])
            {
                if (string.IsNullOrWhiteSpace(hv.variable) || !Rational.TryParse(hv.value, out var val)) { r.Errors.Add("hiddenValues inválido: " + hv.variable + "=" + hv.value); continue; }
                hidden[Monomial.Normalize(hv.variable)] = val;
            }
            foreach (var v in variablesUsed.Where(v => !hidden.ContainsKey(v)))
                r.Errors.Add("Incógnita '" + v + "' usada sem valor oculto em hiddenValues.");

            if (!string.IsNullOrWhiteSpace(d.relation))
            {
                if (!ExpressionParser.TryParseEquation(d.relation, out var eq, out var err)) r.Errors.Add("relation inválida: " + err);
                else if (eq.Variables.All(hidden.ContainsKey) && !eq.IsSatisfiedBy(hidden))
                    r.Errors.Add("relation '" + d.relation + "' não é satisfeita pelos valores ocultos.");
            }

            // ---- Objetivos e regras ----
            if ((d.goals?.Length ?? 0) == 0) r.Errors.Add("A fase precisa de pelo menos um objetivo (goals).");
            foreach (var g in d.goals ?? new GoalData[0])
            {
                if (!KnownGoals.Contains(g.type)) r.Errors.Add("Objetivo desconhecido: " + g.type);
                else if ((g.type == "open_gate" || g.type == "solve_lock") && !tags.Contains(g.target)) r.Errors.Add("Objetivo '" + g.type + "' referencia tag inexistente: " + g.target);
                else if (g.type == "reach" && !IsFloor(g.x, g.y)) r.Errors.Add("Objetivo 'reach' em célula sem piso.");
            }
            var knownOps = typeof(OperationIds).GetFields().Select(f => (string)f.GetValue(null)).ToList();
            foreach (var op in d.rules?.allowedOperations ?? new string[0])
                if (!knownOps.Contains(op)) r.Warnings.Add("Operação desconhecida em allowedOperations: " + op);

            foreach (var step in d.solution ?? new string[0])
                if (!SolutionScript.TryParseStep(step, out _, out var stepError)) r.Errors.Add("Passo de solução inválido '" + step + "': " + stepError);

            if ((d.hints?.steps?.Length ?? 0) == 0) r.Warnings.Add("Fase sem dicas graduais.");
            return r;
        }

        private static bool TryPoly(string text, string fallback, out Polynomial p)
        {
            p = null;
            string s = string.IsNullOrWhiteSpace(text) ? fallback : text;
            if (s == null) return false;
            try { p = Polynomial.Parse(s); return true; }
            catch (AlgebraException) { return false; }
            catch (FormatException) { return false; }
            catch (OverflowException) { return false; }
        }
    }
}
