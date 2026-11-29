using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using HiddenVariable.Gameplay;
using HiddenVariable.Runtime;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace HiddenVariable.EditorTools
{
    /// <summary>
    /// Editor de Fases (GDD 13): cria desafios sem alterar código.
    /// Grade (dimensões, paredes, vazio) · Peças e Mecanismos (inserir/posicionar/configurar) ·
    /// Zonas (pratos, entradas, saídas) · Objetivos/Regras/Dicas (painel de propriedades) ·
    /// Validação (LevelValidator) · Teste (abre a fase em Play Mode).
    /// Salva em JSON (Assets/Data/Levels), que é a fonte da verdade.
    /// </summary>
    public sealed class LevelEditorWindow : EditorWindow
    {
        private enum Tool { Select, Floor, Wall, Void, Place, Erase, Zone }

        private static readonly string[] PlaceableTypes =
        {
            "player", "unknown_core", "unit", "block", "plate", "gate", "value_lock",
            "balance", "grouper", "divider", "multiplier", "portal", "fragment", "key", "artifact",
        };
        private static readonly string[] ZoneFields = { "leftPan", "rightPan", "zone", "inputs", "outputs", "cells" };

        private LevelEditorBuffer _buffer;
        private SerializedObject _so;
        private string _filePath;
        private Tool _tool = Tool.Select;
        private int _placeType = 1;
        private int _zoneField;
        private int _selected = -1;
        private Vector2 _propsScroll;
        private string _report = "";
        private int _newWidth = 9, _newHeight = 9;
        private const float CellPx = 34f;

        [MenuItem(ProjectSetup.Menu + "Editor de Fases", priority = 10)]
        public static void Open() => GetWindow<LevelEditorWindow>("Editor de Fases").Show();

        public static void Open(string jsonPath)
        {
            var w = GetWindow<LevelEditorWindow>("Editor de Fases");
            w.Load(jsonPath);
            w.Show();
        }

        private void OnEnable()
        {
            if (_buffer == null)
            {
                _buffer = CreateInstance<LevelEditorBuffer>();
                _buffer.hideFlags = HideFlags.DontSave;
                NewLevel(9, 9);
            }
            _so = new SerializedObject(_buffer);
        }

        private LevelData D => _buffer.data;

        // ---------------- Arquivo ----------------

        private void NewLevel(int w, int h)
        {
            var rows = new string[h];
            for (int y = 0; y < h; y++)
                rows[y] = y == 0 || y == h - 1 ? new string('#', w) : "#" + new string('.', Math.Max(0, w - 2)) + (w > 1 ? "#" : "");
            _buffer.data = new LevelData
            {
                levelId = "world01_level" + DateTime.Now.ToString("HHmmss"),
                name = "Nova câmara",
                board = new BoardData { width = w, height = h, rows = rows },
                entities = new[] { new EntityData { type = "player", x = w / 2, y = h - 2, facing = "U" } },
                goals = new[] { new GoalData { type = "open_gate", target = "porta" } },
            };
            _filePath = null;
            _selected = -1;
            _so = new SerializedObject(_buffer);
        }

        private void Load(string path)
        {
            try
            {
                _buffer.data = LevelJson.FromJson(File.ReadAllText(path));
                _filePath = path;
                _selected = -1;
                _so = new SerializedObject(_buffer);
                Validate();
            }
            catch (Exception ex) { EditorUtility.DisplayDialog("Erro", "Não foi possível abrir: " + ex.Message, "OK"); }
        }

        private void Save(bool saveAs)
        {
            if (saveAs || string.IsNullOrEmpty(_filePath))
            {
                var p = EditorUtility.SaveFilePanelInProject("Salvar fase", D.levelId, "json", "Salvar JSON da fase", "Assets/Data/Levels");
                if (string.IsNullOrEmpty(p)) return;
                _filePath = p;
            }
            File.WriteAllText(_filePath, LevelJson.ToJson(D));
            AssetDatabase.ImportAsset(_filePath);
            Validate();
            Debug.Log("Fase salva: " + _filePath + "  (rode 'Reimportar Fases' para atualizar o catálogo)");
        }

        private void Validate()
        {
            var r = LevelValidator.Validate(D);
            _report = r.ToString();
            if (r.IsValid && D.solution != null && D.solution.Length > 0)
            {
                try
                {
                    var s = new GameSession(D);
                    var fails = SolutionScript.Run(s, D.solution);
                    _report += s.IsCompleted && fails.Count == 0 ? "\nSolução de referência: OK (" + s.Stats.Moves + " movimentos)" : "\nSolução de referência FALHOU:\n  " + string.Join("\n  ", fails);
                }
                catch (Exception ex) { _report += "\nErro ao simular: " + ex.Message; }
            }
        }

        private void TestPlay()
        {
            var r = LevelValidator.Validate(D);
            if (!r.IsValid) { _report = r.ToString(); return; }
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            string scene = "Assets/Scenes/" + SceneFlow.Gameplay + ".unity";
            if (!File.Exists(scene)) { EditorUtility.DisplayDialog("Teste", "Cena Gameplay não encontrada. Rode o Setup do projeto.", "OK"); return; }
            SessionState.SetString(GameplayController.EditorTestLevelKey, LevelJson.ToJson(D, pretty: false));
            EditorSceneManager.OpenScene(scene);
            EditorApplication.isPlaying = true;
        }

        // ---------------- Interface ----------------

        private void OnGUI()
        {
            if (_buffer == null || _buffer.data == null) OnEnable();
            DrawToolbar();
            EditorGUILayout.BeginHorizontal();
            DrawPalette();
            DrawGrid();
            DrawProperties();
            EditorGUILayout.EndHorizontal();
        }

        private void DrawToolbar()
        {
            EditorGUILayout.BeginHorizontal(EditorStyles.toolbar);
            if (GUILayout.Button("Nova", EditorStyles.toolbarButton, GUILayout.Width(50))) NewLevel(_newWidth, _newHeight);
            _newWidth = EditorGUILayout.IntField(_newWidth, GUILayout.Width(30));
            GUILayout.Label("×", GUILayout.Width(12));
            _newHeight = EditorGUILayout.IntField(_newHeight, GUILayout.Width(30));
            if (GUILayout.Button("Redimensionar", EditorStyles.toolbarButton, GUILayout.Width(95))) Resize(_newWidth, _newHeight);
            GUILayout.Space(10);
            if (GUILayout.Button("Abrir…", EditorStyles.toolbarButton, GUILayout.Width(55)))
            {
                var p = EditorUtility.OpenFilePanel("Abrir fase", "Assets/Data/Levels", "json");
                if (!string.IsNullOrEmpty(p)) Load(ToProjectPath(p));
            }
            if (GUILayout.Button("Salvar", EditorStyles.toolbarButton, GUILayout.Width(55))) Save(false);
            if (GUILayout.Button("Salvar como…", EditorStyles.toolbarButton, GUILayout.Width(90))) Save(true);
            GUILayout.Space(10);
            if (GUILayout.Button("Validar", EditorStyles.toolbarButton, GUILayout.Width(60))) Validate();
            if (GUILayout.Button("▶ Testar", EditorStyles.toolbarButton, GUILayout.Width(65))) TestPlay();
            GUILayout.FlexibleSpace();
            GUILayout.Label(string.IsNullOrEmpty(_filePath) ? "(não salvo)" : _filePath, EditorStyles.miniLabel);
            EditorGUILayout.EndHorizontal();
        }

        private void DrawPalette()
        {
            EditorGUILayout.BeginVertical(GUILayout.Width(170));
            GUILayout.Label("Ferramenta", EditorStyles.boldLabel);
            _tool = (Tool)GUILayout.SelectionGrid((int)_tool, new[] { "Selecionar", "Piso", "Parede", "Vazio", "Colocar", "Apagar", "Zona" }, 2);
            if (_tool == Tool.Place)
            {
                GUILayout.Label("Tipo", EditorStyles.boldLabel);
                _placeType = GUILayout.SelectionGrid(_placeType, PlaceableTypes, 1);
            }
            if (_tool == Tool.Zone)
            {
                GUILayout.Label("Campo da zona (entidade selecionada)", EditorStyles.wordWrappedMiniLabel);
                _zoneField = GUILayout.SelectionGrid(_zoneField, ZoneFields, 2);
            }
            GUILayout.Space(8);
            EditorGUILayout.HelpBox("Clique na grade para aplicar. 'Zona' liga/desliga células (pratos, entradas, saídas) da entidade selecionada.", MessageType.None);
            EditorGUILayout.EndVertical();
        }

        private void DrawGrid()
        {
            var b = D.board;
            var area = GUILayoutUtility.GetRect(b.width * CellPx + 20, b.height * CellPx + 20, GUILayout.ExpandWidth(true), GUILayout.ExpandHeight(true));
            var origin = new Vector2(area.x + 10, area.y + 10);
            var explicitEntities = D.entities ?? new EntityData[0];
            var selected = _selected >= 0 && _selected < explicitEntities.Length ? explicitEntities[_selected] : null;
            var zoneCells = selected != null ? GetZone(selected, ZoneFields[_zoneField]).Select(c => new GridPos(c.x, c.y)).ToList() : new List<GridPos>();

            for (int y = 0; y < b.height; y++)
            for (int x = 0; x < b.width; x++)
            {
                var r = new Rect(origin.x + x * CellPx, origin.y + y * CellPx, CellPx - 1, CellPx - 1);
                char c = CharAt(x, y);
                Color col = c == '#' ? new Color(0.15f, 0.17f, 0.25f) : (c == ' ' || c == '_') ? new Color(0.05f, 0.05f, 0.07f) : new Color(0.32f, 0.35f, 0.45f);
                if (zoneCells.Contains(new GridPos(x, y))) col = Color.Lerp(col, new Color(0.25f, 0.95f, 0.55f), 0.5f);
                EditorGUI.DrawRect(r, col);
                if (c != '#' && c != '.' && c != ' ' && c != '_') GUI.Label(r, c.ToString(), Centered(Color.white));

                for (int i = 0; i < explicitEntities.Length; i++)
                {
                    var e = explicitEntities[i];
                    if (e.x != x || e.y != y) continue;
                    if (i == _selected) EditorGUI.DrawRect(new Rect(r.x - 1, r.y - 1, r.width + 2, r.height + 2), new Color(1f, 0.8f, 0.2f, 0.6f));
                    GUI.Label(r, Abbrev(e.type), Centered(ColorOf(e.type)));
                }
            }

            var ev = Event.current;
            if ((ev.type == EventType.MouseDown || (ev.type == EventType.MouseDrag && IsPaintTool())) && ev.button == 0)
            {
                int gx = Mathf.FloorToInt((ev.mousePosition.x - origin.x) / CellPx);
                int gy = Mathf.FloorToInt((ev.mousePosition.y - origin.y) / CellPx);
                if (gx >= 0 && gy >= 0 && gx < b.width && gy < b.height)
                {
                    Undo.RecordObject(_buffer, "Editar fase");
                    Apply(gx, gy, ev.type == EventType.MouseDown);
                    _so.Update();
                    ev.Use();
                    Repaint();
                }
            }
        }

        private void DrawProperties()
        {
            EditorGUILayout.BeginVertical(GUILayout.Width(380));
            _propsScroll = EditorGUILayout.BeginScrollView(_propsScroll);
            _so.Update();
            if (_selected >= 0 && _selected < (D.entities?.Length ?? 0))
            {
                GUILayout.Label("Entidade selecionada", EditorStyles.boldLabel);
                EditorGUILayout.PropertyField(_so.FindProperty("data.entities").GetArrayElementAtIndex(_selected), true);
                if (GUILayout.Button("Remover entidade")) { Undo.RecordObject(_buffer, "Remover"); RemoveEntity(_selected); _selected = -1; _so.Update(); }
                GUILayout.Space(10);
            }
            GUILayout.Label("Fase", EditorStyles.boldLabel);
            foreach (var field in new[] { "levelId", "name", "worldId", "order", "objective", "inventorySlots", "relation", "hiddenValues", "goals", "rules", "hints", "efficiencyMoves", "skills", "legend", "solution" })
                EditorGUILayout.PropertyField(_so.FindProperty("data." + field), true);
            _so.ApplyModifiedProperties();

            GUILayout.Space(10);
            GUILayout.Label("Validação", EditorStyles.boldLabel);
            EditorGUILayout.HelpBox(string.IsNullOrEmpty(_report) ? "Clique em 'Validar'." : _report,
                _report.StartsWith("OK") ? MessageType.Info : string.IsNullOrEmpty(_report) ? MessageType.None : MessageType.Warning);
            EditorGUILayout.EndScrollView();
            EditorGUILayout.EndVertical();
        }

        // ---------------- Edição ----------------

        private bool IsPaintTool() => _tool == Tool.Floor || _tool == Tool.Wall || _tool == Tool.Void;

        private void Apply(int x, int y, bool click)
        {
            int at = Array.FindIndex(D.entities ?? new EntityData[0], e => e.x == x && e.y == y);
            switch (_tool)
            {
                case Tool.Select: _selected = at; break;
                case Tool.Floor: SetChar(x, y, '.'); break;
                case Tool.Wall: SetChar(x, y, '#'); break;
                case Tool.Void: SetChar(x, y, ' '); break;
                case Tool.Erase:
                    if (at >= 0) RemoveEntity(at);
                    else if (CharAt(x, y) != '#' && CharAt(x, y) != ' ') SetChar(x, y, '.');
                    break;
                case Tool.Place:
                    if (!click) break;
                    if (CharAt(x, y) != '.') SetChar(x, y, '.');
                    var e = new EntityData { type = PlaceableTypes[_placeType], x = x, y = y };
                    if (e.type == "unit") e.value = "1";
                    if (e.type == "unknown_core" || e.type == "value_lock") e.variable = "x";
                    if (e.type == "player") { e.facing = "U"; D.entities = D.entities.Where(o => o.type != "player").ToArray(); }
                    if (e.type == "gate") { e.tag = "porta"; e.condition = "revealed:x"; }
                    D.entities = (D.entities ?? new EntityData[0]).Concat(new[] { e }).ToArray();
                    _selected = D.entities.Length - 1;
                    break;
                case Tool.Zone:
                    if (!click || _selected < 0) break;
                    ToggleZone(D.entities[_selected], ZoneFields[_zoneField], x, y);
                    break;
            }
        }

        private void RemoveEntity(int index)
        {
            var list = D.entities.ToList();
            list.RemoveAt(index);
            D.entities = list.ToArray();
        }

        private static CellRef[] GetZone(EntityData e, string field)
        {
            var f = typeof(EntityData).GetField(field);
            return (CellRef[])f.GetValue(e) ?? new CellRef[0];
        }

        private static void ToggleZone(EntityData e, string field, int x, int y)
        {
            var list = GetZone(e, field).ToList();
            int i = list.FindIndex(c => c.x == x && c.y == y);
            if (i >= 0) list.RemoveAt(i); else list.Add(new CellRef(x, y));
            typeof(EntityData).GetField(field).SetValue(e, list.ToArray());
        }

        private char CharAt(int x, int y)
        {
            var rows = D.board.rows;
            if (y < 0 || y >= rows.Length || rows[y] == null || x < 0 || x >= rows[y].Length) return ' ';
            return rows[y][x];
        }

        private void SetChar(int x, int y, char c)
        {
            var rows = D.board.rows;
            if (y < 0 || y >= rows.Length) return;
            var row = (rows[y] ?? string.Empty).PadRight(D.board.width).ToCharArray();
            row[x] = c;
            rows[y] = new string(row);
        }

        private void Resize(int w, int h)
        {
            w = Mathf.Clamp(w, 3, LevelValidator.MaxBoardSize);
            h = Mathf.Clamp(h, 3, LevelValidator.MaxBoardSize);
            Undo.RecordObject(_buffer, "Redimensionar");
            var rows = new string[h];
            for (int y = 0; y < h; y++)
            {
                string old = y < D.board.rows.Length ? D.board.rows[y] ?? "" : "";
                rows[y] = (old.Length > w ? old.Substring(0, w) : old.PadRight(w, '.'));
            }
            D.board = new BoardData { width = w, height = h, rows = rows };
            _so.Update();
        }

        private static string ToProjectPath(string absolute)
        {
            absolute = absolute.Replace('\\', '/');
            string root = Application.dataPath.Replace('\\', '/');
            return absolute.StartsWith(root) ? "Assets" + absolute.Substring(root.Length) : absolute;
        }

        private static string Abbrev(string type)
        {
            switch (type)
            {
                case "player": return "@";
                case "unknown_core": return "X";
                case "unit": return "1";
                case "block": return "B";
                case "plate": return "_";
                case "gate": return "D";
                case "value_lock": return "V";
                case "balance": return "=";
                case "grouper": return "&";
                case "divider": return "÷";
                case "multiplier": return "×";
                case "portal": return "O";
                case "group": return "G";
                default: return type.Length > 0 ? type.Substring(0, 1).ToUpperInvariant() : "?";
            }
        }

        private static Color ColorOf(string type)
        {
            switch (type)
            {
                case "unknown_core": return new Color(0.4f, 0.7f, 1f);
                case "unit": return new Color(1f, 0.65f, 0.25f);
                case "grouper": case "portal": return new Color(0.75f, 0.5f, 1f);
                case "balance": case "value_lock": case "plate": return new Color(0.4f, 1f, 0.6f);
                case "player": return new Color(1f, 0.45f, 0.55f);
                default: return Color.white;
            }
        }

        private static GUIStyle Centered(Color c) => new GUIStyle(EditorStyles.boldLabel) { alignment = TextAnchor.MiddleCenter, normal = { textColor = c }, fontSize = 15 };
    }
}
