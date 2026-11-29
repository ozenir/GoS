using System.Collections.Generic;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    public enum CommandOutcome
    {
        Applied,   // o estado mudou (vira um passo desfazível)
        NoChange,  // nada a fazer
        Blocked,   // bloqueio físico (parede, peça presa) — não conta como erro de raciocínio
        Rejected,  // operação inválida (ex.: quebra a equivalência) — conta para Eureka/perfil de domínio
    }

    public sealed class CommandResult
    {
        public CommandOutcome Outcome;
        public RejectionReason Reason;
        public string SituationKey;
        /// <summary>Falso para ações que não devem contar como movimento (ex.: apenas virar).</summary>
        public bool CountsAsMove = true;

        public bool Changed => Outcome == CommandOutcome.Applied;

        public static CommandResult Applied() => new CommandResult { Outcome = CommandOutcome.Applied };
        public static CommandResult AppliedWithoutMove() => new CommandResult { Outcome = CommandOutcome.Applied, CountsAsMove = false };
        public static CommandResult NoChange() => new CommandResult { Outcome = CommandOutcome.NoChange };
        public static CommandResult Blocked() => new CommandResult { Outcome = CommandOutcome.Blocked };
        public static CommandResult Rejected(RejectionReason reason, string situationKey) =>
            new CommandResult { Outcome = CommandOutcome.Rejected, Reason = reason, SituationKey = situationKey };
    }

    /// <summary>Regras configuráveis por fase (vêm do JSON).</summary>
    public sealed class LevelRules
    {
        public HashSet<string> AllowedOperations = new HashSet<string>();
        /// <summary>Se verdadeiro, peças podem ser arrastadas com o mouse sem o avatar empurrar.</summary>
        public bool AllowDrag;
        /// <summary>Se verdadeiro, empurrar uma peça pode empurrar a seguinte (fileira).</summary>
        public bool ChainPush;

        public bool Allows(string operationId) => AllowedOperations.Count == 0 || AllowedOperations.Contains(operationId);
    }

    /// <summary>Tudo que um comando precisa para executar. Os eventos gerados são coletados em <see cref="Events"/>.</summary>
    public sealed class GameContext
    {
        /// <summary>Estado de trabalho. Um comando pode substituí-lo (ex.: restaurar um backup após falha).</summary>
        public WorldState World;
        public LevelRules Rules;
        public MechanismRegistry Mechanisms;
        public readonly List<GameEvent> Events = new List<GameEvent>();

        public void Emit(GameEvent e) => Events.Add(e);
        public void Message(string key, string fallback) => Events.Add(new FeedbackMessage { Key = key, Fallback = fallback });
    }

    /// <summary>
    /// Toda ação do jogador é um comando. Comandos são pequenos, determinísticos e testáveis.
    /// Desfazer é feito por snapshot do <see cref="WorldState"/> na <see cref="GameSession"/>,
    /// então comandos não precisam implementar "Undo".
    /// </summary>
    public interface IGameCommand
    {
        string Describe();
        CommandResult Execute(GameContext ctx);
    }
}
