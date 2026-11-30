using System;
using System.Reflection;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using Object = UnityEngine.Object;

namespace ParkourIso.EditorTools
{
    /// <summary>
    /// Cria um Volume global com Bloom, Vinheta, Tonemapping e ajuste de cor quando a URP está ativa.
    /// Usa reflexão para o projeto continuar compilando mesmo sem o pacote da URP instalado.
    /// </summary>
    public static class NeonPostProcessing
    {
        public static bool IsUrpActive =>
            GraphicsSettings.currentRenderPipeline != null &&
            GraphicsSettings.currentRenderPipeline.GetType().Name.Contains("Universal");

        public static bool TrySetup(Camera camera, string profilePath)
        {
            if (!IsUrpActive) return false;

            Type volumeType = FindType("UnityEngine.Rendering.Volume");
            Type profileType = FindType("UnityEngine.Rendering.VolumeProfile");
            Type bloomType = FindType("UnityEngine.Rendering.Universal.Bloom");
            Type vignetteType = FindType("UnityEngine.Rendering.Universal.Vignette");
            Type tonemappingType = FindType("UnityEngine.Rendering.Universal.Tonemapping");
            Type colorType = FindType("UnityEngine.Rendering.Universal.ColorAdjustments");
            Type cameraDataType = FindType("UnityEngine.Rendering.Universal.UniversalAdditionalCameraData");
            if (volumeType == null || profileType == null || bloomType == null || cameraDataType == null)
            {
                Debug.LogWarning("[ParkourIso] Não encontrei os tipos da URP; pós-processamento não configurado.");
                return false;
            }

            try
            {
                if (AssetDatabase.LoadAssetAtPath<Object>(profilePath) != null) AssetDatabase.DeleteAsset(profilePath);
                var profile = ScriptableObject.CreateInstance(profileType);
                AssetDatabase.CreateAsset(profile, profilePath);

                MethodInfo add = profileType.GetMethod("Add", new[] { typeof(Type), typeof(bool) });

                object Add(Type t)
                {
                    if (t == null) return null;
                    var component = add.Invoke(profile, new object[] { t, true });
                    if (component is Object o)
                    {
                        o.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy;
                        AssetDatabase.AddObjectToAsset(o, profile);
                    }
                    return component;
                }

                var bloom = Add(bloomType);
                SetParam(bloom, "threshold", 0.9f);
                SetParam(bloom, "intensity", 1.4f);
                SetParam(bloom, "scatter", 0.72f);

                var vignette = Add(vignetteType);
                SetParam(vignette, "intensity", 0.38f);
                SetParam(vignette, "smoothness", 0.45f);
                SetParam(vignette, "color", new Color(0.05f, 0f, 0.1f));

                var tonemapping = Add(tonemappingType);
                SetParam(tonemapping, "mode", "ACES");

                var color = Add(colorType);
                SetParam(color, "postExposure", 0.35f);
                SetParam(color, "contrast", 12f);
                SetParam(color, "saturation", 15f);

                EditorUtility.SetDirty(profile);
                AssetDatabase.SaveAssets();

                var volumeGo = new GameObject("Pos-Processamento Neon");
                var volume = volumeGo.AddComponent(volumeType);
                SetMember(volume, "isGlobal", true);
                SetMember(volume, "priority", 10f);
                SetMember(volume, "sharedProfile", profile);

                var cameraData = camera.GetComponent(cameraDataType);
                if (cameraData == null) cameraData = camera.gameObject.AddComponent(cameraDataType);
                SetMember(cameraData, "renderPostProcessing", true);
                SetMember(cameraData, "antialiasing", "SubpixelMorphologicalAntiAliasing");
                return true;
            }
            catch (Exception e)
            {
                Debug.LogWarning($"[ParkourIso] Falha ao configurar o pós-processamento: {e.Message}");
                return false;
            }
        }

        static Type FindType(string fullName)
        {
            foreach (var assembly in AppDomain.CurrentDomain.GetAssemblies())
            {
                var t = assembly.GetType(fullName, false);
                if (t != null) return t;
            }
            return null;
        }

        /// <summary>Liga o override e define o valor de um parâmetro de VolumeComponent (ex.: bloom.intensity).</summary>
        static void SetParam(object component, string fieldName, object value)
        {
            if (component == null) return;
            var field = component.GetType().GetField(fieldName, BindingFlags.Public | BindingFlags.Instance);
            var parameter = field?.GetValue(component);
            if (parameter == null) return;

            SetMember(parameter, "overrideState", true);
            SetMember(parameter, "value", value);
        }

        /// <summary>Define uma propriedade ou campo público, convertendo enums a partir de texto.</summary>
        static void SetMember(object target, string name, object value)
        {
            if (target == null) return;
            for (Type t = target.GetType(); t != null; t = t.BaseType)
            {
                const BindingFlags flags = BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly;
                var prop = t.GetProperty(name, flags);
                if (prop != null && prop.CanWrite)
                {
                    prop.SetValue(target, Convert(value, prop.PropertyType));
                    return;
                }
                var field = t.GetField(name, flags);
                if (field != null)
                {
                    field.SetValue(target, Convert(value, field.FieldType));
                    return;
                }
            }
        }

        static object Convert(object value, Type targetType)
        {
            if (value is string s && targetType.IsEnum) return Enum.Parse(targetType, s);
            if (value != null && targetType.IsPrimitive && value.GetType() != targetType)
                return System.Convert.ChangeType(value, targetType);
            return value;
        }
    }
}
