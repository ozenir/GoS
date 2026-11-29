using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;
using HiddenVariable.Gameplay;
using UnityEngine;
using UnityEngine.UIElements;

namespace HiddenVariable.Runtime
{
    public enum ToastKind { Info, Error, Hint, Eureka }

    /// <summary>
    /// Interface da fase, organizada nas áreas do GDD 11:
    /// A — identificação · B — tabuleiro (3D, fora da UI) · C — inventário · D — ações · E — feedback.
    /// Não contém regras: só exibe estado e repassa intenções via eventos.
    /// </summary>
    public sealed class HudView : MonoBehaviour
    {
        // Intenções do jogador (o GameplayController decide o que fazer)
        public event Action UndoClicked, RestartClicked, HintClicked, MenuClicked;
        public event Action<int> SlotClicked;
        public event Action<string, string> BalanceOperationRequested; // (operationId, argumento)
        public event Action<int> ValueSubmitted;
        public event Action ResumeClicked, LevelSelectClicked, MainMenuClicked, NextLevelClicked, ReplayClicked;
        public event Action PanelClosed;

        private VisualElement _root;
        private Label _region, _levelName, _objective;
        private VisualElement _slots;
        private VisualElement _toastArea;
        private VisualElement _modal;
        private Coroutine _toastRoutine;

        public bool IsModalOpen => _modal != null;
        public bool IsReady => _root != null;

        public void Build()
        {
            _root = UiKit.CreateScreen(gameObject, sortingOrder: 10);
            if (_root == null) return;

            // Área A — identificação
            var a = UiKit.El("hv-area-a");
            _region = UiKit.Text("", "hv-region");
            _levelName = UiKit.Text("", "hv-level");
            _objective = UiKit.Text("", "hv-objective");
            a.Add(_region); a.Add(_levelName); a.Add(_objective);
            a.pickingMode = PickingMode.Ignore;
            _root.Add(a);

            // Área D — ações
            var d = UiKit.El("hv-area-d");
            d.Add(UiKit.Btn(Strings.Get("ui.hint"), () => HintClicked?.Invoke(), "hv-button--small"));
            d.Add(UiKit.Btn(Strings.Get("ui.undo"), () => UndoClicked?.Invoke(), "hv-button--small"));
            d.Add(UiKit.Btn(Strings.Get("ui.restart"), () => RestartClicked?.Invoke(), "hv-button--small"));
            d.Add(UiKit.Btn(Strings.Get("ui.menu"), () => MenuClicked?.Invoke(), "hv-button--small"));
            _root.Add(d);

            // Área E — feedback
            _toastArea = UiKit.El("hv-area-e");
            _toastArea.pickingMode = PickingMode.Ignore;
            _root.Add(_toastArea);

            // Área C — inventário
            _slots = UiKit.El("hv-area-c");
            _slots.pickingMode = PickingMode.Ignore;
            _root.Add(_slots);
        }

        public void SetLevelInfo(string region, string levelName, string objective)
        {
            if (_root == null) return;
            _region.text = (region ?? string.Empty).ToUpperInvariant();
            _levelName.text = levelName;
            _objective.text = objective;
        }

        // ---------- Área C ----------

        public void RefreshInventory(Inventory inv, int selectedSlot)
        {
            if (_root == null || inv == null) return;
            _slots.Clear();
            var combinable = new HashSet<int>();
            if (selectedSlot >= 0)
                foreach (var c in inv.GetCombinationPreviews().Where(p => p.SlotA == selectedSlot || p.SlotB == selectedSlot))
                    combinable.Add(c.SlotA == selectedSlot ? c.SlotB : c.SlotA);

            for (int i = 0; i < inv.Capacity; i++)
            {
                int slot = i;
                var el = UiKit.El("hv-slot");
                if (slot == selectedSlot) el.AddToClassList("hv-slot--selected");
                if (combinable.Contains(slot)) el.AddToClassList("hv-slot--combinable");
                el.Add(UiKit.Text((slot + 1).ToString(), "hv-slot-key"));
                if (inv[slot] != null) el.Add(UiKit.IconFor(inv[slot]));
                el.RegisterCallback<ClickEvent>(_ => SlotClicked?.Invoke(slot));
                _slots.Add(el);
            }
        }

        // ---------- Área E ----------

        public void ShowToast(string text, ToastKind kind = ToastKind.Info, float seconds = 3f)
        {
            if (_root == null || string.IsNullOrEmpty(text)) return;
            _toastArea.Clear();
            var t = UiKit.Text(text, "hv-toast");
            if (kind == ToastKind.Error) t.AddToClassList("hv-toast--error");
            if (kind == ToastKind.Hint) t.AddToClassList("hv-toast--hint");
            if (kind == ToastKind.Eureka) t.AddToClassList("hv-toast--eureka");
            _toastArea.Add(t);
            if (_toastRoutine != null) StopCoroutine(_toastRoutine);
            _toastRoutine = StartCoroutine(ClearToastAfter(seconds));
        }

        private IEnumerator ClearToastAfter(float seconds)
        {
            yield return new WaitForSecondsRealtime(seconds);
            _toastArea.Clear();
            _toastRoutine = null;
        }

        // ---------- Painéis ----------

        /// <summary>Painel do equilibrador: só mostra as operações permitidas na fase.</summary>
        public void ShowBalancePanel(LevelRules rules)
        {
            var panel = OpenModal(Strings.Get("ui.balance.title"));
            if (panel == null) return;

            if (rules.Allows(OperationIds.RemoveEqualAmount) || rules.Allows(OperationIds.RemoveFromOneSide))
            {
                var cores = new UiKit.Stepper(Strings.Get("ui.balance.cores"), 0, 0, 12);
                var units = new UiKit.Stepper(Strings.Get("ui.balance.units"), 1, 0, 36);
                panel.Add(cores.Root);
                panel.Add(units.Root);
                string Amount() => (cores.Value > 0 ? cores.Value + "x" : "") + (cores.Value > 0 && units.Value > 0 ? "+" : "") + (units.Value > 0 ? units.Value.ToString() : "");

                if (rules.Allows(OperationIds.RemoveEqualAmount))
                    panel.Add(UiKit.Btn(Strings.Get("ui.balance.remove_both"), () => Emit(OperationIds.RemoveEqualAmount, Amount()), "hv-button--accent"));
                if (rules.Allows(OperationIds.RemoveFromOneSide))
                {
                    var row = UiKit.El("hv-row");
                    row.Add(UiKit.Btn(Strings.Get("ui.balance.remove_left"), () => Emit(OperationIds.RemoveFromOneSide, "left:" + Amount()), "hv-button--small"));
                    row.Add(UiKit.Btn(Strings.Get("ui.balance.remove_right"), () => Emit(OperationIds.RemoveFromOneSide, "right:" + Amount()), "hv-button--small"));
                    panel.Add(row);
                }
            }
            if (rules.Allows(OperationIds.DivideBothSides))
            {
                var parts = new UiKit.Stepper(Strings.Get("ui.balance.parts"), 2, 2, 12);
                panel.Add(parts.Root);
                panel.Add(UiKit.Btn(Strings.Get("ui.balance.divide_both"), () => Emit(OperationIds.DivideBothSides, parts.Value.ToString()), "hv-button--accent"));
            }
            panel.Add(UiKit.Btn(Strings.Get("ui.close"), CloseModal));

            void Emit(string op, string arg)
            {
                if (string.IsNullOrEmpty(arg) || arg.EndsWith(":")) return;
                BalanceOperationRequested?.Invoke(op, arg);
            }
        }

        public void ShowValuePanel()
        {
            var panel = OpenModal(Strings.Get("ui.value.title"));
            if (panel == null) return;
            var value = new UiKit.Stepper("", 1, -50, 50);
            panel.Add(value.Root);
            panel.Add(UiKit.Btn(Strings.Get("ui.value.confirm"), () => ValueSubmitted?.Invoke(value.Value), "hv-button--accent"));
            panel.Add(UiKit.Btn(Strings.Get("ui.close"), CloseModal));
        }

        public void ShowPause()
        {
            var panel = OpenModal(Strings.Get("ui.menu").Split('(')[0].Trim());
            if (panel == null) return;
            panel.Add(UiKit.Btn(Strings.Get("ui.resume"), () => { CloseModal(); ResumeClicked?.Invoke(); }));
            panel.Add(UiKit.Btn(Strings.Get("ui.restart"), () => { CloseModal(); RestartClicked?.Invoke(); }));
            panel.Add(UiKit.Btn(Strings.Get("ui.levels"), () => LevelSelectClicked?.Invoke()));
            panel.Add(UiKit.Btn(Strings.Get("ui.main_menu"), () => MainMenuClicked?.Invoke()));
        }

        public void ShowComplete(int fragments, bool hasNext)
        {
            var panel = OpenModal(Strings.Get("ui.complete"), closable: false);
            if (panel == null) return;
            var row = UiKit.El("hv-fragments");
            for (int i = 0; i < 3; i++) row.Add(UiKit.El("hv-fragment", i < fragments ? "hv-fragment--on" : "hv-fragment--off"));
            panel.Add(row);
            if (hasNext) panel.Add(UiKit.Btn(Strings.Get("ui.next"), () => NextLevelClicked?.Invoke(), "hv-button--accent"));
            panel.Add(UiKit.Btn(Strings.Get("ui.replay"), () => ReplayClicked?.Invoke()));
            panel.Add(UiKit.Btn(Strings.Get("ui.levels"), () => LevelSelectClicked?.Invoke()));
        }

        public void CloseModal()
        {
            if (_modal == null) return;
            _modal.RemoveFromHierarchy();
            _modal = null;
            PanelClosed?.Invoke();
        }

        private VisualElement OpenModal(string title, bool closable = true)
        {
            if (_root == null) return null;
            if (_modal != null) _modal.RemoveFromHierarchy();
            _modal = UiKit.El("hv-fill", "hv-center", "hv-modal-bg");
            var panel = UiKit.El("hv-panel", "hv-col", "hv-center");
            panel.Add(UiKit.Text(title, "hv-h2"));
            _modal.Add(panel);
            _root.Add(_modal);
            return panel;
        }
    }
}
