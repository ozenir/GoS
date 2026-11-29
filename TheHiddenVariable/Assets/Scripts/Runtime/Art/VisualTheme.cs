using System;
using System.Collections.Generic;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Tudo que define a APARÊNCIA do jogo, separado das regras.
    /// A equipe de arte troca prefabs/materiais/cores aqui sem tocar em código.
    /// Se um prefab não for definido, o jogo usa formas procedurais (placeholders) com estas cores.
    /// Paleta do GDD: azul = incógnitas, laranja = unidades, violeta = transformação, verde = validação.
    /// </summary>
    [CreateAssetMenu(menuName = "The Hidden Variable/Visual Theme", fileName = "VisualTheme")]
    public sealed class VisualTheme : ScriptableObject
    {
        [Header("Materiais base (criados pelo Setup)")]
        [Tooltip("Material opaco iluminado (URP/Lit). É clonado e recolorido em tempo de execução.")]
        public Material litMaterial;
        [Tooltip("Material iluminado com emissão ligada (para brilhos/neon).")]
        public Material emissiveMaterial;

        [Header("Ambiente")]
        public Color background = new Color(0.035f, 0.04f, 0.09f);
        public Color floorA = new Color(0.22f, 0.25f, 0.34f);
        public Color floorB = new Color(0.19f, 0.22f, 0.30f);
        public Color wall = new Color(0.12f, 0.14f, 0.22f);
        public Color wallEdge = new Color(0.30f, 0.55f, 0.95f);
        public float wallHeight = 0.9f;
        public float cellSize = 1f;
        public float tileGap = 0.04f;

        [Header("Peças")]
        public Color unknownCore = new Color(0.20f, 0.55f, 1.00f);
        public Color unit = new Color(1.00f, 0.58f, 0.15f);
        public Color negativeUnit = new Color(0.55f, 0.25f, 0.85f);
        public Color group = new Color(0.62f, 0.35f, 1.00f);
        public Color block = new Color(0.45f, 0.48f, 0.58f);
        public Color player = new Color(0.95f, 0.35f, 0.45f);

        [Header("Mecanismos")]
        public Color transform = new Color(0.62f, 0.35f, 1.00f);
        public Color validation = new Color(0.25f, 0.95f, 0.55f);
        public Color multiplier = new Color(1.00f, 0.80f, 0.25f);
        public Color gate = new Color(0.35f, 0.75f, 1.00f);
        public Color rejection = new Color(1.00f, 0.25f, 0.30f);
        [Range(0f, 10f)] public float emissionIntensity = 2.2f;

        [Header("Animação")]
        [Range(0.03f, 0.5f)] public float moveDuration = 0.12f;
        [Range(0.05f, 1f)] public float feedbackDuration = 0.35f;

        [Header("Prefabs opcionais (substituem os placeholders)")]
        public List<KindPrefab> prefabs = new List<KindPrefab>();

        [Serializable]
        public struct KindPrefab
        {
            public EntityKind kind;
            public GameObject prefab;
        }

        public GameObject PrefabFor(EntityKind kind)
        {
            foreach (var p in prefabs) if (p.kind == kind && p.prefab != null) return p.prefab;
            return null;
        }

        public Color ColorFor(Entity e)
        {
            switch (e.Kind)
            {
                case EntityKind.Player: return player;
                case EntityKind.UnknownCore: return unknownCore;
                case EntityKind.Unit: return e.Value != null && e.Value.ConstantTerm.IsNegative ? negativeUnit : unit;
                case EntityKind.Group: return group;
                case EntityKind.Block: return block;
                case EntityKind.Grouper: case EntityKind.Portal: return transform;
                case EntityKind.Multiplier: case EntityKind.Divider: return multiplier;
                case EntityKind.ValueLock: case EntityKind.PressurePlate: return validation;
                case EntityKind.Gate: return gate;
                case EntityKind.Balance: return validation;
                default: return Color.white;
            }
        }

        // ---------- Materiais em cache ----------

        private readonly Dictionary<long, Material> _cache = new Dictionary<long, Material>();

        /// <summary>Material colorido (com emissão opcional). Instâncias são compartilhadas por cor.</summary>
        public Material GetMaterial(Color color, float emission = 0f)
        {
            long key = ((long)ColorUtility.ToHtmlStringRGBA(color).GetHashCode() << 8) ^ (long)(emission * 100f);
            if (_cache.TryGetValue(key, out var m) && m != null) return m;
            m = CreateMaterial(color, emission);
            _cache[key] = m;
            return m;
        }

        private Material CreateMaterial(Color color, float emission)
        {
            Material source = emission > 0f && emissiveMaterial != null ? emissiveMaterial : litMaterial;
            Material m;
            if (source != null) m = new Material(source);
            else
            {
                // Sem Setup: tenta URP/Lit e depois Standard (pode aparecer rosa em builds sem o Setup).
                var shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
                m = new Material(shader);
            }
            m.name = "HV_" + ColorUtility.ToHtmlStringRGB(color) + (emission > 0 ? "_E" : "");
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", color);
            if (m.HasProperty("_Color")) m.SetColor("_Color", color);
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.35f);
            if (emission > 0f && m.HasProperty("_EmissionColor"))
            {
                m.EnableKeyword("_EMISSION");
                m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
                m.SetColor("_EmissionColor", color * emission);
            }
            return m;
        }

        private void OnDisable() => _cache.Clear();
    }
}
