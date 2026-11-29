using System;
using System.Collections.Generic;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Mini-linguagem para descrever soluções de referência (e repetições em testes):
    /// <list type="bullet">
    /// <item><c>U D L R</c> (ou <c>R3</c> = 3 vezes) — mover · <c>FACE:U</c> — apenas virar</item>
    /// <item><c>I</c> — interagir · <c>I:2</c> — interagir com o espaço 2 do inventário selecionado</item>
    /// <item><c>DROP:2</c> — soltar o espaço 2 · <c>COMBINE:1,2</c> — combinar espaços (1 = primeiro)</item>
    /// <item><c>OP:balanca:remove_equal_amount:4</c> — operação em mecanismo identificado por tag</item>
    /// <item><c>VAL:trava:4</c> — inserir valor num ValueLock · <c>UNDO</c> · <c>RESTART</c></item>
    /// </list>
    /// </summary>
    public static class SolutionScript
    {
        public enum StepKind { Move, Turn, Interact, Drop, Combine, Operate, SubmitValue, Undo, Restart }

        public sealed class Step
        {
            public StepKind Kind;
            public Direction Direction;
            public int Count = 1;
            public int Slot = -1;
            public int SlotB = -1;
            public string Tag;
            public string Operation;
            public string Argument;
            public string Source;
        }

        public static bool TryParseStep(string text, out Step step, out string error)
        {
            step = null; error = null;
            if (string.IsNullOrWhiteSpace(text)) { error = "vazio"; return false; }
            string s = text.Trim();
            string upper = s.ToUpperInvariant();
            var parts = s.Split(':');
            string head = parts[0].Trim().ToUpperInvariant();

            if (upper == "UNDO") { step = new Step { Kind = StepKind.Undo, Source = s }; return true; }
            if (upper == "RESTART") { step = new Step { Kind = StepKind.Restart, Source = s }; return true; }

            if (head.Length >= 1 && parts.Length == 1 && DirectionExtensions.TryParse(head.Substring(0, 1), out var dir) && (head.Length == 1 || int.TryParse(head.Substring(1), out _)))
            {
                int count = head.Length == 1 ? 1 : int.Parse(head.Substring(1));
                if (count < 1 || count > 64) { error = "repetição fora do intervalo"; return false; }
                step = new Step { Kind = StepKind.Move, Direction = dir, Count = count, Source = s };
                return true;
            }

            switch (head)
            {
                case "FACE":
                    if (parts.Length != 2 || !DirectionExtensions.TryParse(parts[1], out var faceDir)) { error = "use FACE:<U|D|L|R>"; return false; }
                    step = new Step { Kind = StepKind.Turn, Direction = faceDir, Source = s };
                    return true;
                case "I":
                    step = new Step { Kind = StepKind.Interact, Source = s };
                    if (parts.Length > 1 && !TrySlot(parts[1], out step.Slot)) { error = "espaço inválido"; return false; }
                    return true;
                case "DROP":
                    step = new Step { Kind = StepKind.Drop, Source = s };
                    if (parts.Length != 2 || !TrySlot(parts[1], out step.Slot)) { error = "use DROP:<espaço>"; return false; }
                    return true;
                case "COMBINE":
                {
                    var ab = parts.Length == 2 ? parts[1].Split(',') : new string[0];
                    step = new Step { Kind = StepKind.Combine, Source = s };
                    if (ab.Length != 2 || !TrySlot(ab[0], out step.Slot) || !TrySlot(ab[1], out step.SlotB)) { error = "use COMBINE:<a>,<b>"; return false; }
                    return true;
                }
                case "OP":
                    if (parts.Length < 3) { error = "use OP:<tag>:<operação>[:<argumento>]"; return false; }
                    step = new Step
                    {
                        Kind = StepKind.Operate, Tag = parts[1].Trim(), Operation = parts[2].Trim(),
                        Argument = parts.Length > 3 ? string.Join(":", parts, 3, parts.Length - 3) : string.Empty, Source = s,
                    };
                    return true;
                case "VAL":
                    if (parts.Length != 3) { error = "use VAL:<tag>:<valor>"; return false; }
                    step = new Step { Kind = StepKind.SubmitValue, Tag = parts[1].Trim(), Argument = parts[2].Trim(), Source = s };
                    return true;
            }
            error = "comando desconhecido";
            return false;
        }

        private static bool TrySlot(string text, out int zeroBased)
        {
            zeroBased = -1;
            if (!int.TryParse(text.Trim(), out int oneBased) || oneBased < 1) return false;
            zeroBased = oneBased - 1;
            return true;
        }

        /// <summary>Executa a solução numa sessão. Retorna a lista de passos que não foram aplicados (para diagnóstico).</summary>
        public static List<string> Run(GameSession session, IEnumerable<string> steps)
        {
            var failures = new List<string>();
            foreach (var raw in steps)
            {
                if (!TryParseStep(raw, out var step, out var err)) { failures.Add(raw + " (" + err + ")"); continue; }
                switch (step.Kind)
                {
                    case StepKind.Undo: session.Undo(); continue;
                    case StepKind.Restart: session.Restart(); continue;
                }
                for (int i = 0; i < step.Count; i++)
                {
                    var cmd = ToCommand(session.World, step);
                    if (cmd == null) { failures.Add(raw + " (alvo não encontrado)"); break; }
                    var result = session.Execute(cmd);
                    bool ok = result.Outcome == CommandOutcome.Applied || (step.Kind == StepKind.Turn && result.Outcome == CommandOutcome.NoChange);
                    if (!ok) { failures.Add(raw + " (" + result.Outcome + (result.Reason != Algebra.RejectionReason.None ? ": " + result.Reason : "") + ")"); break; }
                }
            }
            return failures;
        }

        public static IGameCommand ToCommand(WorldState w, Step step)
        {
            switch (step.Kind)
            {
                case StepKind.Move: return new MoveCommand(step.Direction);
                case StepKind.Turn: return new TurnCommand(step.Direction);
                case StepKind.Interact: return new InteractCommand(step.Slot);
                case StepKind.Drop: return new DropCommand(step.Slot);
                case StepKind.Combine: return new CombineInventoryCommand(step.Slot, step.SlotB);
                case StepKind.Operate:
                {
                    var m = w.FindByTag(step.Tag);
                    return m == null ? null : new OperateMechanismCommand(m.Id, step.Operation, step.Argument);
                }
                case StepKind.SubmitValue:
                {
                    var m = w.FindByTag(step.Tag);
                    return m == null ? null : new OperateMechanismCommand(m.Id, "submit_value", step.Argument);
                }
                default: throw new ArgumentOutOfRangeException();
            }
        }
    }
}
