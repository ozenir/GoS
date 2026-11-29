using System;
using HiddenVariable.Gameplay;
using UnityEngine;
using UnityEngine.UIElements;

namespace HiddenVariable.Runtime
{
    /// <summary>Atalhos para montar telas do UI Toolkit em código (estilos em Assets/Settings/UI/HiddenVariable.uss).</summary>
    public static class UiKit
    {
        /// <summary>Cria um UIDocument configurado. Retorna null (e loga) se o Setup não foi executado.</summary>
        public static VisualElement CreateScreen(GameObject host, int sortingOrder = 0)
        {
            var config = GameConfig.Instance;
            if (config == null || config.panelSettings == null) return null;

            // Objeto filho inativo: o UIDocument é configurado antes do seu OnEnable.
            var go = new GameObject("UIDocument");
            go.SetActive(false);
            go.transform.SetParent(host.transform, false);
            var doc = go.AddComponent<UIDocument>();
            doc.panelSettings = config.panelSettings;
            doc.sortingOrder = sortingOrder;
            go.SetActive(true);

            var root = doc.rootVisualElement;
            if (config.styleSheet != null) root.styleSheets.Add(config.styleSheet);
            root.AddToClassList("hv-root");
            root.pickingMode = PickingMode.Ignore;
            return root;
        }

        public static VisualElement El(params string[] classes)
        {
            var e = new VisualElement();
            foreach (var c in classes) e.AddToClassList(c);
            return e;
        }

        public static Label Text(string text, params string[] classes)
        {
            var l = new Label(text);
            foreach (var c in classes) l.AddToClassList(c);
            return l;
        }

        public static Button Btn(string text, Action onClick, params string[] classes)
        {
            var b = new Button(() =>
            {
                if (GameServices.Audio != null) GameServices.Audio.Play(SfxCue.UiClick);
                onClick?.Invoke();
            }) { text = text };
            b.AddToClassList("hv-button");
            foreach (var c in classes) b.AddToClassList(c);
            return b;
        }

        /// <summary>Ícone de inventário: forma + cor (nunca só cor — GDD 2.3).</summary>
        public static VisualElement IconFor(Entity e)
        {
            if (e == null) return new VisualElement();
            switch (e.Kind)
            {
                case EntityKind.UnknownCore: return El("hv-icon", "hv-icon--core");
                case EntityKind.Unit:
                    return e.Value != null && e.Value.ConstantTerm.IsNegative ? El("hv-icon", "hv-icon--negative") : El("hv-icon", "hv-icon--unit");
                case EntityKind.Group:
                {
                    var g = El("hv-icon", "hv-icon--group");
                    int n = Math.Min(e.Segments.Count, 12);
                    for (int i = 0; i < n; i++) g.Add(El("hv-dot", e.Segments[i].IsConstant ? "hv-dot--unit" : "hv-dot--core"));
                    return g;
                }
                default: return El("hv-icon", "hv-icon--item");
            }
        }

        /// <summary>Seletor numérico "− valor +".</summary>
        public sealed class Stepper
        {
            public readonly VisualElement Root;
            private readonly Label _value;
            private readonly int _min, _max;
            public int Value { get; private set; }

            public Stepper(string label, int initial, int min, int max)
            {
                _min = min; _max = max; Value = initial;
                Root = El("hv-stepper");
                Root.Add(Text(label, "hv-stepper-label"));
                Root.Add(Btn("−", () => Set(Value - 1), "hv-button--small"));
                _value = Text(initial.ToString(), "hv-stepper-value");
                Root.Add(_value);
                Root.Add(Btn("+", () => Set(Value + 1), "hv-button--small"));
            }

            public void Set(int v)
            {
                Value = Mathf.Clamp(v, _min, _max);
                _value.text = Value.ToString();
            }
        }
    }
}
