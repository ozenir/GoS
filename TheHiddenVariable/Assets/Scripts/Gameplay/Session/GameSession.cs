using System;
using System.Collections.Generic;
using System.Linq;

namespace HiddenVariable.Gameplay
{
    /// <summary>Estatísticas da tentativa atual (alimentam recompensas, dificuldade adaptativa e perfil de domínio).</summary>
    public sealed class SessionStats
    {
        public int Moves;
        public int Undos;
        public int Restarts;
        public int Rejections;
        public int HintsUsed;
        public int EurekaTriggers;
        public readonly Dictionary<string, int> RejectionsBySituation = new Dictionary<string, int>();
    }

    /// <summary>
    /// Uma fase em andamento. Ponto único de entrada para a camada Unity:
    /// <c>Execute(comando)</c>, <c>Undo()</c>, <c>Restart()</c> e o evento <see cref="EventsRaised"/>.
    /// Cada comando roda sobre uma CÓPIA do estado: se não for aplicado, a cópia é descartada
    /// (transacional — um empurrão em cadeia que falha no meio nunca deixa lixo).
    /// </summary>
    public sealed class GameSession
    {
        public LevelData Level { get; }
        public LevelRules Rules { get; }
        public MechanismRegistry Mechanisms { get; }
        public WorldState World { get; private set; }
        public SessionStats Stats { get; } = new SessionStats();
        public HintSystem Hints { get; }
        public EurekaTracker Eureka { get; }
        public int UndoDepth => _undo.Count;

        /// <summary>Eventos gerados por cada passo (já na ordem certa para animar).</summary>
        public event Action<IReadOnlyList<GameEvent>> EventsRaised;

        private readonly WorldState _initial;
        private readonly List<WorldState> _undo = new List<WorldState>();
        private readonly int _maxUndo;

        // Eventos que fazem sentido mesmo quando o comando não foi aplicado.
        private static readonly HashSet<Type> FeedbackOnlyEvents = new HashSet<Type>
        {
            typeof(MoveBlocked), typeof(OperationRejected), typeof(FeedbackMessage), typeof(InputRequested), typeof(BalanceTilted),
        };

        public GameSession(LevelData level, MechanismRegistry mechanisms = null, int maxUndo = 512)
        {
            Level = level ?? throw new ArgumentNullException(nameof(level));
            Rules = LevelBuilder.BuildRules(level);
            Mechanisms = mechanisms ?? MechanismRegistry.CreateDefault();
            _initial = LevelBuilder.BuildWorld(level);
            World = _initial.Clone();
            _maxUndo = maxUndo;
            Hints = new HintSystem(level.hints);
            Eureka = new EurekaTracker(threshold: 3);
        }

        public bool IsCompleted => World.Completed;

        public CommandResult Execute(IGameCommand command)
        {
            if (World.Completed) return CommandResult.NoChange();

            var working = World.Clone();
            var ctx = new GameContext { World = working, Rules = Rules, Mechanisms = Mechanisms };
            var result = command.Execute(ctx);

            List<GameEvent> events;
            if (result.Outcome == CommandOutcome.Applied)
            {
                PushUndo(World);
                World = ctx.World; // o comando pode ter substituído o estado de trabalho
                if (result.CountsAsMove) { World.MoveCount++; Stats.Moves++; }
                Mechanisms.RefreshAll(ctx);
                CheckGoals(ctx);
                events = ctx.Events;
                // Andar entre tentativas não "zera" a contagem; só uma operação bem-sucedida zera.
                if (events.Any(e => e is OperationAccepted || e is MechanismActivated)) Eureka.RegisterSuccess();
            }
            else
            {
                events = ctx.Events.Where(e => FeedbackOnlyEvents.Contains(e.GetType())).ToList();
            }

            foreach (var rej in events.OfType<OperationRejected>().ToList())
            {
                Stats.Rejections++;
                string key = rej.SituationKey ?? "generic";
                Stats.RejectionsBySituation[key] = (Stats.RejectionsBySituation.TryGetValue(key, out int n) ? n : 0) + 1;
                if (Eureka.RegisterError(key))
                {
                    Stats.EurekaTriggers++;
                    events.Add(new FeedbackMessage { Key = "eureka", Fallback = Level.hints?.eureka ?? string.Empty });
                }
            }

            Raise(events);
            return result;
        }

        public bool Undo()
        {
            if (_undo.Count == 0) return false;
            World = _undo[_undo.Count - 1];
            _undo.RemoveAt(_undo.Count - 1);
            Stats.Undos++;
            Raise(new List<GameEvent> { new WorldReplaced { Cause = "undo" } });
            return true;
        }

        /// <summary>Reinicia a fase. O estado anterior vai para a pilha: reiniciar também pode ser desfeito.</summary>
        public void Restart()
        {
            PushUndo(World);
            World = _initial.Clone();
            Stats.Restarts++;
            Eureka.Reset();
            Raise(new List<GameEvent> { new WorldReplaced { Cause = "restart" } });
        }

        /// <summary>Pede a próxima dica gradual. Retorna null quando não há mais dicas.</summary>
        public string RequestHint()
        {
            var hint = Hints.Next();
            if (hint != null)
            {
                Stats.HintsUsed++;
                Raise(new List<GameEvent> { new FeedbackMessage { Key = "hint." + Hints.Level, Fallback = hint } });
            }
            return hint;
        }

        private void PushUndo(WorldState snapshot)
        {
            _undo.Add(snapshot);
            if (_undo.Count > _maxUndo) _undo.RemoveAt(0);
        }

        private void CheckGoals(GameContext ctx)
        {
            if (World.Completed || !GoalEvaluator.AllSatisfied(World, Level.goals)) return;
            World.Completed = true;
            ctx.Emit(new LevelCompleted { Moves = World.MoveCount });
        }

        private void Raise(IReadOnlyList<GameEvent> events)
        {
            if (events.Count > 0) EventsRaised?.Invoke(events);
        }
    }

    public static class GoalEvaluator
    {
        public static bool AllSatisfied(WorldState w, GoalData[] goals)
        {
            if (goals == null || goals.Length == 0) return false;
            return goals.All(g => IsSatisfied(w, g));
        }

        public static bool IsSatisfied(WorldState w, GoalData g)
        {
            switch (g.type)
            {
                case "open_gate": return w.FindByTag(g.target)?.Mechanism is GateState gs && gs.Open;
                case "reveal": return w.RevealedVariables.Contains(Algebra.Monomial.Normalize(g.target));
                case "solve_lock": return w.FindByTag(g.target)?.Mechanism is ValueLockState vs && vs.Solved;
                case "reach": return w.Player != null && w.Player.Position == new GridPos(g.x, g.y);
                default: return false;
            }
        }
    }
}
