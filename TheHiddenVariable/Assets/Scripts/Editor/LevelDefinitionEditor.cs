using System;
using HiddenVariable.Gameplay;
using HiddenVariable.Runtime;
using UnityEditor;
using UnityEngine;

namespace HiddenVariable.EditorTools
{
    /// <summary>Inspector do LevelDefinition: validação, prévia em texto e atalho para o Editor de Fases.</summary>
    [CustomEditor(typeof(LevelDefinition))]
    public sealed class LevelDefinitionEditor : UnityEditor.Editor
    {
        private string _preview;
        private string _report;

        public override void OnInspectorGUI()
        {
            var def = (LevelDefinition)target;
            EditorGUILayout.HelpBox("Fonte da verdade: o arquivo JSON. Para editar, use o Editor de Fases.", MessageType.Info);
            DrawDefaultInspector();

            EditorGUILayout.Space();
            EditorGUILayout.BeginHorizontal();
            if (GUILayout.Button("Validar")) Refresh(def);
            if (def.json != null && GUILayout.Button("Abrir no Editor de Fases"))
                LevelEditorWindow.Open(AssetDatabase.GetAssetPath(def.json));
            EditorGUILayout.EndHorizontal();

            if (_report != null) EditorGUILayout.HelpBox(_report, _report.StartsWith("OK") ? MessageType.Info : MessageType.Warning);
            if (_preview != null) EditorGUILayout.TextArea(_preview, new GUIStyle(EditorStyles.textArea) { font = EditorStyles.miniFont, wordWrap = false });
        }

        private void Refresh(LevelDefinition def)
        {
            try
            {
                var data = def.GetData();
                var report = LevelValidator.Validate(data);
                _report = report.ToString();
                _preview = report.IsValid ? LevelBuilder.BuildWorld(data).Dump() : null;
            }
            catch (Exception ex) { _report = "Erro: " + ex.Message; _preview = null; }
        }
    }
}
