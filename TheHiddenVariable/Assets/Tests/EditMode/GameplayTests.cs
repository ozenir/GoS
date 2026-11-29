using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;
using HiddenVariable.Gameplay;
using NUnit.Framework;

namespace HiddenVariable.Tests
{
    public class BoardAndMovementTests
    {
        [Test]
        public void Player_CannotWalkThroughWalls_ButTurns()
        {
            var s = TestLevel.FromRows("###", "#@#", "###").Session();
            var r = s.Execute(new MoveCommand(Direction.Left));
            Assert.AreEqual(CommandOutcome.Applied, r.Outcome, "virar conta como mudança");
            Assert.IsFalse(r.CountsAsMove);
            Assert.AreEqual(new GridPos(1, 1), s.World.Player.Position);
            Assert.AreEqual(Direction.Left, s.World.Player.Facing);
            Assert.AreEqual(CommandOutcome.Blocked, s.Execute(new MoveCommand(Direction.Left)).Outcome);
        }

        [Test]
        public void Player_PushesPiece_AndPieceStopsAtWall()
        {
            var s = TestLevel.FromRows("#####", "#@X.#", "#####").Hidden("x", "1").Session();
            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new MoveCommand(Direction.Right)).Outcome);
            Assert.AreEqual(new GridPos(3, 1), s.World.PieceAt(new GridPos(3, 1)).Position);
            Assert.AreEqual(CommandOutcome.Blocked, s.Execute(new MoveCommand(Direction.Right)).Outcome);
            Assert.AreEqual(new GridPos(2, 1), s.World.Player.Position);
        }

        [Test]
        public void Push_TwoPiecesInRow_IsBlockedUnlessChainPushEnabled()
        {
            var rows = new[] { "######", "#@XX.#", "######" };
            var normal = TestLevel.FromRows(rows).Hidden("x", "1").Session();
            normal.Execute(new MoveCommand(Direction.Right)); // já está virado? começa virado para cima
            Assert.AreEqual(new GridPos(1, 1), normal.World.Player.Position);

            var chain = TestLevel.FromRows(rows).Hidden("x", "1").ChainPush().Session();
            chain.Execute(new MoveCommand(Direction.Right));
            Assert.AreEqual(new GridPos(2, 1), chain.World.Player.Position);
            Assert.IsNotNull(chain.World.PieceAt(new GridPos(4, 1)));
        }

        [Test]
        public void Undo_RestoresExactState_AndRestartIsUndoable()
        {
            var s = TestLevel.FromRows("#####", "#@X.#", "#####").Hidden("x", "1").Session();
            string initial = s.World.Dump();
            s.Execute(new MoveCommand(Direction.Right));
            Assert.AreNotEqual(initial, s.World.Dump());
            Assert.IsTrue(s.Undo());
            Assert.AreEqual(initial, s.World.Dump());

            s.Execute(new MoveCommand(Direction.Right));
            string moved = s.World.Dump();
            s.Restart();
            Assert.AreEqual(initial, s.World.Dump());
            s.Undo();
            Assert.AreEqual(moved, s.World.Dump());
        }

        [Test]
        public void MultiCellGroup_MovesOnlyIfAllTargetCellsAreFree()
        {
            var lvl = TestLevel.FromRows("######", "#....#", "#....#", "#.@..#", "######")
                .Hidden("x", "1")
                .Entity(new EntityData { type = "group", value = "2x", x = 1, y = 1, cells = new[] { TestLevel.C(1, 1), TestLevel.C(2, 1) } });
            var s = lvl.Session();
            var group = s.World.OfKind(EntityKind.Group).Single();
            Assert.AreEqual(2, group.OccupiedCells.Count());
            s.Execute(new MoveCommand(Direction.Up)); // empurra a estrutura para cima → parede: bloqueado
            Assert.AreEqual(new GridPos(2, 2), s.World.Player.Position);
            Assert.AreEqual(new GridPos(1, 1), s.World.Get(group.Id).Position);
        }

        [Test]
        public void Inventory_PickupAndDrop_KeepsIdentityAndValue()
        {
            var s = TestLevel.FromRows("#####", "#@X.#", "#####").Hidden("x", "3").Session();
            s.Execute(new TurnCommand(Direction.Right));
            var id = s.World.PieceAt(new GridPos(2, 1)).Id;
            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new InteractCommand()).Outcome);
            Assert.IsNull(s.World.PieceAt(new GridPos(2, 1)));
            Assert.AreEqual(id, s.World.Inventory[0].Id);
            Assert.AreEqual(Polynomial.Var("x"), s.World.Inventory[0].Value);

            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new InteractCommand(selectedSlot: 0)).Outcome);
            Assert.AreEqual(id, s.World.PieceAt(new GridPos(2, 1)).Id);
        }

        [Test]
        public void Inventory_RespectsSlotLimit()
        {
            var s = TestLevel.FromRows("######", "#@XX.#", "######").Hidden("x", "1").Slots(1).Session();
            s.Execute(new TurnCommand(Direction.Right));
            s.Execute(new InteractCommand());
            s.Execute(new MoveCommand(Direction.Right));
            Assert.AreEqual(CommandOutcome.Blocked, s.Execute(new InteractCommand()).Outcome);
        }

        [Test]
        public void Inventory_CombinesOnlyLikeTerms()
        {
            var s = TestLevel.FromRows("#######", "#@XXY.#", "#######")
                .Legend('Y', new EntityData { type = "unknown_core", variable = "y" })
                .Hidden("x", "1").Hidden("y", "2").Session();
            s.Execute(new TurnCommand(Direction.Right));
            s.Execute(new InteractCommand()); s.Execute(new MoveCommand(Direction.Right));
            s.Execute(new InteractCommand()); s.Execute(new MoveCommand(Direction.Right));
            s.Execute(new InteractCommand());
            Assert.AreEqual(1, s.World.Inventory.GetCombinationPreviews().Count, "só x + x é combinável");
            Assert.AreEqual(CommandOutcome.Rejected, s.Execute(new CombineInventoryCommand(0, 2)).Outcome);
            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new CombineInventoryCommand(0, 1)).Outcome);
            Assert.AreEqual(Polynomial.Parse("2x"), s.World.Inventory[0].Value);
            Assert.AreEqual(2, s.World.Inventory.UsedSlots);
        }
    }

    public class MechanismTests
    {
        /// <summary>Sala mínima: balança em (3,1), prato esquerdo (1..2,1..2), direito com contrapeso 12.</summary>
        private static GameSession BalanceRoom(string relationLeftPieces = "XX1111")
        {
            return TestLevel.FromRows(
                    "#######",
                    "#..=..#",
                    "#.....#",
                    "#.....#",
                    "#..@..#",
                    "#######")
                .Hidden("x", "4")
                .Entity(new EntityData
                {
                    type = "balance", tag = "bal", x = 3, y = 1,
                    leftPan = new[] { TestLevel.C(1, 1), TestLevel.C(2, 1), TestLevel.C(1, 2), TestLevel.C(2, 2), TestLevel.C(1, 3), TestLevel.C(2, 3) },
                    rightPan = new[] { TestLevel.C(4, 1), TestLevel.C(5, 1) },
                    rightCounterweight = "12",
                })
                .Entity(new EntityData { type = "unknown_core", variable = "x", x = 1, y = 1 })
                .Entity(new EntityData { type = "unknown_core", variable = "x", x = 2, y = 1 })
                .Entity(new EntityData { type = "unit", value = "1", x = 1, y = 2 })
                .Entity(new EntityData { type = "unit", value = "1", x = 2, y = 2 })
                .Entity(new EntityData { type = "unit", value = "1", x = 1, y = 3 })
                .Entity(new EntityData { type = "unit", value = "1", x = 2, y = 3 })
                .Allow(OperationIds.RemoveEqualAmount, OperationIds.DivideBothSides, OperationIds.RemoveFromOneSide)
                .Session();
        }

        private static Entity Balance(GameSession s) => s.World.FindByTag("bal");

        private static void FaceBalanceAndSeal(GameSession s)
        {
            s.Execute(new MoveCommand(Direction.Up));  // (3,3)
            s.Execute(new MoveCommand(Direction.Up));  // (3,2) virado para a balança (3,1)
            var r = s.Execute(new InteractCommand());
            Assert.AreEqual(CommandOutcome.Applied, r.Outcome, "a balança equilibrada deve selar");
        }

        [Test]
        public void Balance_ReadsEquationFromPans()
        {
            var s = BalanceRoom();
            var eq = BalanceRule.CurrentEquation(s.World, (BalanceState)Balance(s).Mechanism);
            Assert.AreEqual(Polynomial.Parse("2x + 4"), eq.Left);
            Assert.AreEqual(Polynomial.Parse("12"), eq.Right);
            Assert.AreEqual(0, BalanceRule.ComputeTilt(s.World, (BalanceState)Balance(s).Mechanism));
        }

        [Test]
        public void Balance_FullSolution_RevealsX()
        {
            var s = BalanceRoom();
            var events = new List<GameEvent>();
            s.EventsRaised += events.AddRange;
            FaceBalanceAndSeal(s);
            int id = Balance(s).Id;

            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new OperateMechanismCommand(id, OperationIds.RemoveEqualAmount, "4")).Outcome);
            var st = (BalanceState)Balance(s).Mechanism;
            Assert.AreEqual(4, st.Tray.Count, "as unidades retiradas vão para a bandeja (não são destruídas)");
            Assert.AreEqual(Polynomial.Parse("8"), st.RightCounterweight);

            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new OperateMechanismCommand(id, OperationIds.DivideBothSides, "2")).Outcome);
            Assert.IsTrue(s.World.RevealedVariables.Contains("x"));
            Assert.IsTrue(events.OfType<VariableRevealed>().Any(e => e.Variable == "x" && e.Value == new Rational(4)));
        }

        [Test]
        public void Balance_RemovingFromOneSide_IsRejected_AndPiecesAreLocked()
        {
            var s = BalanceRoom();
            FaceBalanceAndSeal(s);
            int id = Balance(s).Id;
            var r = s.Execute(new OperateMechanismCommand(id, OperationIds.RemoveFromOneSide, "left:4"));
            Assert.AreEqual(CommandOutcome.Rejected, r.Outcome);
            Assert.AreEqual(RejectionReason.BreaksEquivalence, r.Reason);

            // Tentar pegar uma peça do prato selado também é rejeitado.
            s.Execute(new MoveCommand(Direction.Down)); // (3,3)
            s.Execute(new MoveCommand(Direction.Left)); // (2,3) é prato com peça presa → bloqueado (vira)
            Assert.AreEqual(Direction.Left, s.World.Player.Facing);
            var pick = s.Execute(new InteractCommand());
            Assert.AreNotEqual(CommandOutcome.Applied, pick.Outcome);
            Assert.GreaterOrEqual(s.Stats.Rejections, 2);
        }

        [Test]
        public void Balance_CannotSealWhenUnbalanced()
        {
            var s = BalanceRoom();
            // tira uma unidade antes de selar → 2x + 3 ≠ 12
            s.Execute(new MoveCommand(Direction.Up));
            s.Execute(new MoveCommand(Direction.Left)); // (2,3) tem unidade; (1,3) também → não empurra, só vira
            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new InteractCommand()).Outcome); // coleta a unidade em (2,3)
            s.Execute(new MoveCommand(Direction.Up));    // (3,2), olhando para a balança
            var r = s.Execute(new InteractCommand());
            Assert.AreEqual(CommandOutcome.Rejected, r.Outcome);
        }

        [Test]
        public void Eureka_TriggersAfterThreeConsecutiveErrorsInSameSituation()
        {
            var s = BalanceRoom();
            FaceBalanceAndSeal(s);
            int id = Balance(s).Id;
            for (int i = 0; i < 3; i++) s.Execute(new OperateMechanismCommand(id, OperationIds.RemoveFromOneSide, "left:1"));
            Assert.AreEqual(1, s.Stats.EurekaTriggers);
        }

        [Test]
        public void Grouper_GroupsLikeTerms_AndRejectsMixedVariables()
        {
            var ok = TestLevel.FromRows("#######", "#.XX&.#", "#.....#", "#..@..#", "#######")
                .Legend('&', new EntityData { type = "grouper", tag = "g", zone = new[] { TestLevel.C(1, 1), TestLevel.C(2, 1), TestLevel.C(3, 1) } })
                .Hidden("x", "2").Session();
            ok.Execute(new MoveCommand(Direction.Up));
            ok.Execute(new MoveCommand(Direction.Right)); // (4,2)
            ok.Execute(new TurnCommand(Direction.Up));    // olha para o agrupador (4,1)
            Assert.AreEqual(CommandOutcome.Applied, ok.Execute(new InteractCommand()).Outcome);
            var g = ok.World.OfKind(EntityKind.Group).Single();
            Assert.AreEqual(Polynomial.Parse("2x"), g.Value);
            Assert.AreEqual(2, g.Segments.Count);
            Assert.AreEqual(2, g.OccupiedCells.Count());

            var bad = TestLevel.FromRows("#######", "#.XY&.#", "#.....#", "#..@..#", "#######")
                .Legend('&', new EntityData { type = "grouper", tag = "g", zone = new[] { TestLevel.C(1, 1), TestLevel.C(2, 1), TestLevel.C(3, 1) } })
                .Legend('Y', new EntityData { type = "unknown_core", variable = "y" })
                .Hidden("x", "2").Hidden("y", "3").Session();
            bad.Execute(new MoveCommand(Direction.Up));
            bad.Execute(new MoveCommand(Direction.Right));
            bad.Execute(new TurnCommand(Direction.Up));
            var r = bad.Execute(new InteractCommand());
            Assert.AreEqual(CommandOutcome.Rejected, r.Outcome);
            Assert.AreEqual(RejectionReason.IncompatibleTerms, r.Reason);
        }

        [Test]
        public void Divider_SplitsEvenly_OrRefuses()
        {
            LevelData Room(string value) => TestLevel.FromRows("#######", "#.....#", "#..%..#", "#.....#", "#..@..#", "#######")
                .Legend('%', new EntityData { type = "divider", tag = "d", inputs = new[] { TestLevel.C(2, 3) }, outputs = new[] { TestLevel.C(1, 1), TestLevel.C(3, 1), TestLevel.C(5, 1) } })
                .Entity(new EntityData { type = "group", value = value, x = 2, y = 3 })
                .Hidden("x", "1").Build();

            var s = new GameSession(Room("3x + 6"));
            s.Execute(new MoveCommand(Direction.Right)); // (4,4)
            s.Execute(new MoveCommand(Direction.Up));    // (4,3)
            s.Execute(new MoveCommand(Direction.Left));  // (3,3)? livre → anda
            s.Execute(new TurnCommand(Direction.Up));    // olha o divisor (3,2)? não: divisor está em (3,2)
            var r = s.Execute(new InteractCommand());
            Assert.AreEqual(CommandOutcome.Applied, r.Outcome);
            var outputs = new[] { new GridPos(1, 1), new GridPos(3, 1), new GridPos(5, 1) }.Select(p => s.World.PieceAt(p)).ToList();
            Assert.IsTrue(outputs.All(o => o != null && o.Value == Polynomial.Parse("x + 2")));

            var bad = new GameSession(Room("3x + 5"));
            bad.Execute(new MoveCommand(Direction.Right));
            bad.Execute(new MoveCommand(Direction.Up));
            bad.Execute(new MoveCommand(Direction.Left));
            bad.Execute(new TurnCommand(Direction.Up));
            Assert.AreEqual(RejectionReason.NotDivisibleIntoWholeParts, bad.Execute(new InteractCommand()).Reason);
        }

        [Test]
        public void Multiplier_ReplicatesWholeStructure()
        {
            var s = TestLevel.FromRows("#######", "#.....#", "#.*...#", "#.....#", "#..@..#", "#######")
                .Legend('*', new EntityData { type = "multiplier", tag = "m", factor = 3, inputs = new[] { TestLevel.C(2, 3) }, outputs = new[] { TestLevel.C(4, 1) } })
                .Entity(new EntityData { type = "group", value = "x + 2", x = 2, y = 3 })
                .Hidden("x", "1").Session();
            s.Execute(new MoveCommand(Direction.Left));  // (2,4)? peça em (2,3) acima; jogador vai para (2,4)
            s.Execute(new MoveCommand(Direction.Left));  // (1,4)
            s.Execute(new MoveCommand(Direction.Up));    // (1,3)
            s.Execute(new MoveCommand(Direction.Up));    // (1,2)
            s.Execute(new TurnCommand(Direction.Right)); // olha o multiplicador (2,2)
            Assert.AreEqual(CommandOutcome.Applied, s.Execute(new InteractCommand()).Outcome);
            var result = s.World.PieceAt(new GridPos(4, 1));
            Assert.AreEqual(Polynomial.Parse("3x + 6"), result.Value);
            Assert.AreEqual(9, result.Segments.Count, "três cópias de (x + 1 + 1)");
        }

        [Test]
        public void Portal_TransformsPiecePassingThrough()
        {
            var s = TestLevel.FromRows("######", "#@1O.#", "######")
                .Legend('O', new EntityData { type = "portal", transform = "negate" })
                .Session();
            s.Execute(new MoveCommand(Direction.Right));
            var piece = s.World.PieceAt(new GridPos(3, 1));
            Assert.AreEqual(Polynomial.Parse("-1"), piece.Value);
        }

        [Test]
        public void ValueLock_RequiresDiscoveryNotGuessing()
        {
            var s = TestLevel.FromRows("#####", "#.V.#", "#.@.#", "#####")
                .Legend('V', new EntityData { type = "value_lock", tag = "lock", variable = "x" })
                .Entity(new EntityData { type = "unknown_core", variable = "x", x = 1, y = 2 })
                .Hidden("x", "4")
                .Goal("solve_lock", "lock").Session();
            int id = s.World.FindByTag("lock").Id;
            var r = s.Execute(new OperateMechanismCommand(id, "submit_value", "4"));
            Assert.AreEqual(CommandOutcome.Rejected, r.Outcome, "valor certo, mas não descoberto por sequência válida");
            Assert.IsFalse(s.IsCompleted);
        }

        [Test]
        public void Gate_OpensOnPlate_AndCompletesLevel()
        {
            var s = TestLevel.FromRows("###D###", "#..p..#", "#..B..#", "#..@..#", "#######")
                .Legend('p', new EntityData { type = "plate" })
                .Legend('D', new EntityData { type = "gate", tag = "gate", condition = "plates" })
                .Goal("open_gate", "gate").Session();
            var events = new List<GameEvent>();
            s.EventsRaised += events.AddRange;
            s.Execute(new MoveCommand(Direction.Up));
            Assert.IsTrue(s.IsCompleted);
            Assert.IsTrue(events.OfType<GateStateChanged>().Any(g => g.Open));
            Assert.IsTrue(events.OfType<LevelCompleted>().Any());
        }
    }

    public class LevelDataTests
    {
        [Test]
        public void Validator_DetectsCommonAuthoringErrors()
        {
            var d = TestLevel.FromRows("#####", "#@Q.#", "#####").Build();
            d.relation = "2x + 4 = 10";
            d.hiddenValues = new[] { new VariableValue { variable = "x", value = "4" } };
            var report = LevelValidator.Validate(d);
            Assert.IsFalse(report.IsValid);
            Assert.IsTrue(report.Errors.Any(e => e.Contains("'Q'")), report.ToString());
            Assert.IsTrue(report.Errors.Any(e => e.Contains("não é satisfeita")), report.ToString());
        }

        [Test]
        public void Validator_RequiresHiddenValueForEveryUnknown()
        {
            var d = TestLevel.FromRows("#####", "#@X.#", "#####").Build();
            Assert.IsTrue(LevelValidator.Validate(d).Errors.Any(e => e.Contains("sem valor oculto")));
        }

        [Test]
        public void SolutionScript_ParsesAllStepKinds()
        {
            foreach (var step in new[] { "U", "R3", "FACE:L", "I", "I:2", "DROP:1", "COMBINE:1,2", "OP:bal:remove_equal_amount:4", "VAL:lock:4", "UNDO", "RESTART" })
                Assert.IsTrue(SolutionScript.TryParseStep(step, out _, out var err), step + ": " + err);
            Assert.IsFalse(SolutionScript.TryParseStep("JUMP", out _, out _));
        }

        [Test]
        public void Progress_RewardsAndMastery()
        {
            var level = new LevelData { levelId = "l", efficiencyMoves = 10, skills = new[] { SkillIds.Equivalence } };
            var progress = new PlayerProgress();
            var stats = new SessionStats { Moves = 8 };
            Assert.AreEqual(3, ProgressRecorder.RecordAttempt(progress, level, stats, completed: true));
            Assert.AreEqual(3, progress.TotalFragments);
            Assert.Greater(progress.GetSkill(SkillIds.Equivalence).Mastery, 0.5f);
            Assert.AreEqual(-1f, new SkillRecord().Mastery, "ainda não avaliada");

            var withHint = new SessionStats { Moves = 30, HintsUsed = 1 };
            Assert.AreEqual(1, RewardCalculator.Fragments(level, withHint, completed: true));
        }
    }
}
