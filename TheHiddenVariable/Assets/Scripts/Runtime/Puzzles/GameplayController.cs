using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Orquestra uma fase na cena Gameplay:
    /// entrada → comandos da <see cref="GameSession"/> → eventos → Views / HUD / áudio / progresso.
    /// Toda regra vive na simulação (HiddenVariable.Gameplay); aqui só há apresentação e fluxo.
    /// </summary>
    public sealed class GameplayController : MonoBehaviour
    {
        public const string EditorTestLevelKey = "HV.TestLevelJson";

        [Tooltip("Opcional: força uma fase específica ao dar Play nesta cena.")]
        public LevelDefinition levelOverride;

        public GameSession Session { get; private set; }

        private GameConfig _config;
        private VisualTheme _theme;
        private LevelData _level;
        private BoardView _board;
        private CameraRig _cameraRig;
        private HudView _hud;
        private InputReader _input;
        private readonly Dictionary<int, EntityView> _views = new Dictionary<int, EntityView>();
        private Transform _entitiesRoot;
        private int _selectedSlot = -1;
        private int _selectedEntity = -1;
        private GridPos? _dragStart;
        private bool _completed;
        private bool _attemptRecorded;
        private bool _fromEditorTest = false;
        private string _error;

        private void Start()
        {
            GameServices.Initialize();
            _config = GameConfig.Instance;
            if (_config == null || _config.theme == null) { _error = Strings.Get("ui.setup_missing"); return; }
            _theme = _config.theme;
            _input = new InputReader(_config.moveRepeatDelay);

            _level = ResolveLevel();
            if (_level == null) { _error = "Nenhuma fase encontrada no LevelCatalog."; return; }

            var report = LevelValidator.Validate(_level);
            if (!report.IsValid) { _error = "Fase inválida (" + _level.levelId + "):\n" + report; Debug.LogError(_error); return; }
            foreach (var w in report.Warnings) Debug.LogWarning("[" + _level.levelId + "] " + w);

            Session = new GameSession(_level);
            Session.EventsRaised += OnEvents;
            BuildScene();
        }

        private LevelData ResolveLevel()
        {
#if UNITY_EDITOR
            // "Testar" no Editor de Fases: a fase chega via SessionState (sobrevive ao recarregamento de domínio).
            string json = UnityEditor.SessionState.GetString(EditorTestLevelKey, string.Empty);
            if (!string.IsNullOrEmpty(json))
            {
                UnityEditor.SessionState.EraseString(EditorTestLevelKey);
                _fromEditorTest = true;
                return LevelJson.FromJson(json);
            }
#endif
            if (levelOverride != null) return levelOverride.GetData();
            var catalog = _config.catalog;
            if (catalog == null) return null;
            var def = !string.IsNullOrEmpty(GameServices.PendingLevelId) ? catalog.Find(GameServices.PendingLevelId) : null;
            if (def == null && GameServices.Progress != null) def = catalog.Find(GameServices.Progress.Data.lastLevelId);
            if (def == null) def = catalog.First;
            return def != null ? def.GetData() : null;
        }

        // ---------- Montagem ----------

        private void BuildScene()
        {
            var boardGo = new GameObject("Board");
            boardGo.transform.SetParent(transform, false);
            _board = boardGo.AddComponent<BoardView>();
            _board.Build(Session.World, _theme);

            _entitiesRoot = new GameObject("Entities").transform;
            _entitiesRoot.SetParent(transform, false);
            SyncAllViews(animate: false);

            var cam = Camera.main;
            if (cam == null)
            {
                var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
                cam = camGo.AddComponent<Camera>();
            }
            _cameraRig = cam.GetComponent<CameraRig>();
            if (_cameraRig == null) _cameraRig = cam.gameObject.AddComponent<CameraRig>();
            _cameraRig.Frame(_board.Space.WorldBounds, _config.camera, _theme.background);
            if (FindLight() == null) CreateKeyLight();

            var hudGo = new GameObject("HUD");
            hudGo.transform.SetParent(transform, false);
            _hud = hudGo.AddComponent<HudView>();
            _hud.Build();
            var world = _config.catalog != null ? _config.catalog.WorldOf(_level.levelId) : null;
            _hud.SetLevelInfo(world != null ? world.displayName : _level.worldId, _level.name, _level.objective);
            _hud.RefreshInventory(Session.World.Inventory, _selectedSlot);
            WireHud();
        }

        private static Light FindLight()
        {
#if UNITY_2022_2_OR_NEWER
            var lights = Object.FindObjectsByType<Light>(FindObjectsSortMode.None);
#else
            var lights = Object.FindObjectsOfType<Light>();
#endif
            foreach (var l in lights) if (l.type == LightType.Directional) return l;
            return null;
        }

        private void CreateKeyLight()
        {
            var go = new GameObject("Key Light");
            var light = go.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.1f;
            light.shadows = LightShadows.Soft;
            go.transform.rotation = Quaternion.Euler(55f, -35f, 0f);
        }

        private void WireHud()
        {
            _hud.UndoClicked += DoUndo;
            _hud.RestartClicked += DoRestart;
            _hud.HintClicked += DoHint;
            _hud.MenuClicked += () => _hud.ShowPause();
            _hud.SlotClicked += SelectSlot;
            _hud.BalanceOperationRequested += (op, arg) =>
            {
                var target = FacingMechanism(EntityKind.Balance);
                if (target != null) Session.Execute(new OperateMechanismCommand(target.Id, op, arg));
            };
            _hud.ValueSubmitted += v =>
            {
                var target = FacingMechanism(EntityKind.ValueLock);
                if (target == null) return;
                var r = Session.Execute(new OperateMechanismCommand(target.Id, "submit_value", v.ToString()));
                if (r.Outcome == CommandOutcome.Applied) _hud.CloseModal();
            };
            _hud.LevelSelectClicked += () => Leave(SceneFlow.GoToLevelSelect);
            _hud.MainMenuClicked += () => Leave(SceneFlow.GoToMainMenu);
            _hud.ReplayClicked += () => Leave(() => SceneFlow.PlayLevel(_level.levelId));
            _hud.NextLevelClicked += () =>
            {
                var next = _config.catalog != null ? _config.catalog.Next(_level.levelId) : null;
                Leave(() => { if (next != null) SceneFlow.PlayLevel(next.LevelId); else SceneFlow.GoToLevelSelect(); });
            };
        }

        // ---------- Entrada ----------

        private void Update()
        {
            if (Session == null || _hud == null) return;
            var f = _input.Read();

            if (_hud.IsModalOpen)
            {
                if (f.Menu && !_completed) _hud.CloseModal();
                return;
            }
            if (f.Menu) { _hud.ShowPause(); return; }
            if (_completed) return;

            if (f.Undo) DoUndo();
            if (f.Restart) DoRestart();
            if (f.Hint) DoHint();
            if (f.SlotPressed >= 0) SelectSlot(f.SlotPressed);

            if (f.Move.HasValue)
            {
                if (f.TurnOnly) Session.Execute(new TurnCommand(f.Move.Value));
                else Session.Execute(new MoveCommand(f.Move.Value));
            }
            if (f.Interact) Session.Execute(new InteractCommand(_selectedSlot));

            HandlePointer(f);
        }

        /// <summary>Clique seleciona uma peça; arrastar até uma célula vizinha move a peça (se a fase permitir).</summary>
        private void HandlePointer(InputFrame f)
        {
            if (_cameraRig == null || _board == null) return;
            if (f.PointerDown && _board.Space.TryPick(_cameraRig.Camera, f.PointerPosition, out var cell))
            {
                var piece = Session.World.PieceAt(cell);
                SetSelectedEntity(piece != null ? piece.Id : -1);
                _dragStart = piece != null ? cell : (GridPos?)null;
            }
            if (f.PointerUp && _dragStart.HasValue && _selectedEntity >= 0 && _board.Space.TryPick(_cameraRig.Camera, f.PointerPosition, out var end))
            {
                var delta = end - _dragStart.Value;
                if (delta.ManhattanDistance(GridPos.Zero) == 1)
                {
                    var dir = delta.x > 0 ? Direction.Right : delta.x < 0 ? Direction.Left : delta.y > 0 ? Direction.Down : Direction.Up;
                    Session.Execute(new DragCommand(_selectedEntity, dir));
                }
                _dragStart = null;
            }
        }

        private void SelectSlot(int slot)
        {
            var inv = Session.World.Inventory;
            if (slot < 0 || slot >= inv.Capacity) return;
            // Selecionado + outro espaço compatível = combinar (decisão do jogador, GDD 6.1).
            if (_selectedSlot >= 0 && _selectedSlot != slot && inv[_selectedSlot] != null && inv[slot] != null &&
                inv.GetCombinationPreviews().Any(p => (p.SlotA == _selectedSlot && p.SlotB == slot) || (p.SlotB == _selectedSlot && p.SlotA == slot)))
            {
                Session.Execute(new CombineInventoryCommand(_selectedSlot, slot));
                _selectedSlot = Mathf.Min(_selectedSlot, slot);
            }
            else _selectedSlot = _selectedSlot == slot ? -1 : slot;
            _hud.RefreshInventory(inv, _selectedSlot);
        }

        private void SetSelectedEntity(int id)
        {
            if (_selectedEntity >= 0 && _views.TryGetValue(_selectedEntity, out var old)) old.SetSelected(false);
            _selectedEntity = id;
            if (id >= 0 && _views.TryGetValue(id, out var v)) v.SetSelected(true);
        }

        private void DoUndo() { if (!_completed) Session.Undo(); }
        private void DoRestart() { if (!_completed) Session.Restart(); }
        private void DoHint()
        {
            if (Session.RequestHint() == null) _hud.ShowToast("…", ToastKind.Hint, 1f);
        }

        private Entity FacingMechanism(EntityKind kind)
        {
            var p = Session.World.Player;
            if (p == null) return null;
            return Session.World.At(Movement.FacingCell(p)).FirstOrDefault(e => e.Kind == kind);
        }

        // ---------- Eventos da simulação ----------

        private void OnEvents(IReadOnlyList<GameEvent> events)
        {
            bool inventoryChanged = false;
            foreach (var e in events)
            {
                switch (e)
                {
                    case EntityMoved m:
                        Play(m.Pushed ? SfxCue.Push : SfxCue.Step);
                        break;
                    case MoveBlocked b:
                        if (_views.TryGetValue(b.EntityId, out var bv)) bv.Bump(b.Direction);
                        Play(SfxCue.Bump);
                        break;
                    case ItemPickedUp _: Play(SfxCue.Pickup); inventoryChanged = true; break;
                    case ItemDropped _: Play(SfxCue.Drop); inventoryChanged = true; break;
                    case InventoryChanged _: inventoryChanged = true; break;
                    case PiecesGrouped g:
                        Play(SfxCue.Group);
                        PulseLater(g.ResultId, _theme.transform);
                        break;
                    case OperationAccepted a:
                        Play(SfxCue.Accept);
                        PulseLater(a.MechanismId, _theme.validation);
                        break;
                    case OperationRejected r:
                        Play(SfxCue.Reject);
                        if (r.MechanismId >= 0 && _views.TryGetValue(r.MechanismId, out var rv)) rv.Reject();
                        if (_cameraRig != null) _cameraRig.Shake();
                        _hud.ShowToast(Strings.Get(r.OperationId == "seal" ? "reject.seal" : "reject." + r.Reason), ToastKind.Error);
                        break;
                    case BalanceTilted _: Play(SfxCue.Tilt); break;
                    case BalanceSealed _: Play(SfxCue.Seal); break;
                    case VariableRevealed _: Play(SfxCue.Reveal); break;
                    case GateStateChanged gs: if (gs.Open) Play(SfxCue.GateOpen); break;
                    case InputRequested ir:
                        if (ir.Kind == BalanceRule.OpenOperationsPanel) _hud.ShowBalancePanel(Session.Rules);
                        else if (ir.Kind == ValueLockRule.RequestValueInput) _hud.ShowValuePanel();
                        break;
                    case FeedbackMessage fm:
                        if (fm.Key == "eureka") { Play(SfxCue.Eureka); _hud.ShowToast(fm.Fallback, ToastKind.Eureka, 6f); }
                        else if (fm.Key.StartsWith("hint.")) { Play(SfxCue.Hint); _hud.ShowToast(fm.Fallback, ToastKind.Hint, 6f); }
                        else _hud.ShowToast(Strings.Get(fm.Key, fm.Fallback));
                        break;
                    case WorldReplaced _:
                        inventoryChanged = true;
                        _selectedSlot = -1;
                        SyncAllViews(animate: false);
                        _board.BuildZones(Session.World);
                        break;
                    case LevelCompleted _:
                        OnCompleted();
                        break;
                }
            }
            SyncAllViews(animate: true);
            if (inventoryChanged)
            {
                if (_selectedSlot >= 0 && Session.World.Inventory[_selectedSlot] == null) _selectedSlot = -1;
                _hud.RefreshInventory(Session.World.Inventory, _selectedSlot);
            }
        }

        /// <summary>Reconcilia Views com o estado (cria, atualiza, remove). Robusto para desfazer/reiniciar.</summary>
        private void SyncAllViews(bool animate)
        {
            var world = Session.World;
            foreach (var e in world.Entities.Values)
            {
                if (_views.TryGetValue(e.Id, out var v) && v != null)
                {
                    if (v.Kind != e.Kind && !(EntityKinds.IsAlgebraic(v.Kind) && EntityKinds.IsAlgebraic(e.Kind))) { Destroy(v.gameObject); _views.Remove(e.Id); }
                    else { v.Sync(e, world, animate); continue; }
                }
                var go = new GameObject();
                go.transform.SetParent(_entitiesRoot, false);
                var view = go.AddComponent<EntityView>();
                view.Init(e, world, _board.Space, _theme);
                _views[e.Id] = view;
            }
            foreach (var id in _views.Keys.Where(id => !world.Entities.ContainsKey(id)).ToList())
            {
                if (_views[id] != null) { if (animate) _views[id].Despawn(); else Destroy(_views[id].gameObject); }
                _views.Remove(id);
                if (id == _selectedEntity) _selectedEntity = -1;
            }
        }

        private void PulseLater(int entityId, Color color)
        {
            // A View pode ser criada neste mesmo lote (ex.: estrutura recém-agrupada).
            SyncAllViews(animate: true);
            if (_views.TryGetValue(entityId, out var v)) v.Pulse(color);
        }

        private void OnCompleted()
        {
            _completed = true;
            Play(SfxCue.Complete);
            int fragments = RecordAttempt(completed: true);
            bool hasNext = _config.catalog != null && _config.catalog.Next(_level.levelId) != null;
            _hud.ShowComplete(fragments, hasNext && !_fromEditorTest);
        }

        private int RecordAttempt(bool completed)
        {
            if (_attemptRecorded || _fromEditorTest || GameServices.Progress == null) return Session != null ? RewardCalculator.Fragments(_level, Session.Stats, completed) : 0;
            _attemptRecorded = true;
            return GameServices.Progress.RecordAttempt(_level, Session.Stats, completed);
        }

        private void Leave(System.Action navigate)
        {
            if (!_completed && Session != null && Session.Stats.Moves > 0) RecordAttempt(completed: false);
            navigate();
        }

        private static void Play(SfxCue cue)
        {
            if (GameServices.Audio != null) GameServices.Audio.Play(cue);
        }

        private void OnGUI()
        {
            if (string.IsNullOrEmpty(_error)) return;
            var style = new GUIStyle(GUI.skin.box) { fontSize = 18, wordWrap = true, alignment = TextAnchor.MiddleCenter };
            GUI.Box(new Rect(40, 40, Screen.width - 80, 180), _error, style);
        }
    }
}
