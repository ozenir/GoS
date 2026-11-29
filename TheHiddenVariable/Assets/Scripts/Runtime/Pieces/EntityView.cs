using System.Collections;
using System.Linq;
using HiddenVariable.Algebra;
using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Representação visual de UMA entidade. Só lê o estado da simulação e anima;
    /// nunca altera regras. Animações curtas e claras (GDD 2.2): deslizar, tranco, pulso, inclinação.
    /// </summary>
    public sealed class EntityView : MonoBehaviour
    {
        public int EntityId { get; private set; }
        public EntityKind Kind { get; private set; }

        private GridSpace _space;
        private VisualTheme _theme;
        private Transform _body;
        private string _signature;
        private Coroutine _moveRoutine;
        private Coroutine _fxRoutine;
        private Vector3 _targetPos;
        private GameObject _lockFrame;
        private GameObject _selection;
        private string _counterweightKey;
        private string _revealKey;
        private bool _usesPrefab;
        private int? _lastTilt;
        private bool? _lastGateOpen;

        public void Init(Entity e, WorldState w, GridSpace space, VisualTheme theme)
        {
            EntityId = e.Id;
            Kind = e.Kind;
            _space = space;
            _theme = theme;
            name = e.ToString();
            transform.position = _targetPos = space.ToWorld(e.Position);
            Rebuild(e, w);
            Sync(e, w, animate: false);
        }

        // ---------- Sincronização com a simulação ----------

        public void Sync(Entity e, WorldState w, bool animate)
        {
            Kind = e.Kind;
            var sig = Signature(e);
            if (sig != _signature) Rebuild(e, w);

            var target = _space.ToWorld(e.Position);
            if (animate && (target - transform.position).sqrMagnitude > 0.0001f) MoveTo(target);
            else if (!animate) { StopMove(); transform.position = _targetPos = target; }

            if (e.Kind == EntityKind.Player)
                transform.rotation = Quaternion.LookRotation(_space.DirectionToWorld(e.Facing), Vector3.up);

            SetLocked(e.Has(EntityFlags.Locked));
            if (!_usesPrefab) SyncMechanismVisuals(e, w, animate);
        }

        private void Rebuild(Entity e, WorldState w)
        {
            if (_body != null) Destroy(_body.gameObject);
            _counterweightKey = null;
            _revealKey = null;
            _lastTilt = null;
            _lastGateOpen = null;
            var prefab = _theme.PrefabFor(e.Kind);
            _usesPrefab = prefab != null;
            _body = _usesPrefab ? Instantiate(prefab, transform).transform : ProceduralVisuals.Build(e, w, _space, _theme, transform).transform;
            _body.name = "Body";
            _signature = Signature(e);
        }

        private static string Signature(Entity e) =>
            e.Kind + "|" + e.Value + "|" + string.Join(",", e.Segments.Select(s => s.ToString())) + "|" + string.Join(";", e.Footprint.Select(f => f.ToString()));

        private void SyncMechanismVisuals(Entity e, WorldState w, bool animate)
        {
            switch (e.Mechanism)
            {
                case GateState g:
                {
                    if (_lastGateOpen == g.Open) break;
                    _lastGateOpen = g.Open;
                    var door = _body.Find("Door");
                    if (door != null) StartCoroutine(Slide(door, new Vector3(0, g.Open ? -_theme.wallHeight * 1.15f : 0f, 0), animate ? 0.4f : 0f));
                    break;
                }
                case PlateState p:
                    SetGlow(p.Pressed ? _theme.validation : _theme.validation * 0.5f, p.Pressed ? _theme.emissionIntensity : 0.4f);
                    break;
                case ValueLockState v:
                    SetGlow(v.Solved ? _theme.validation : _theme.gate, _theme.emissionIntensity);
                    break;
                case BalanceState b:
                    SyncBalance(e, w, b, animate);
                    break;
            }

            if (e.Kind == EntityKind.UnknownCore && e.Value != null)
            {
                string v = e.Value.Variables.FirstOrDefault();
                string key = v != null && w.RevealedVariables.Contains(v) && w.HiddenValues.TryGetValue(v, out var val) ? v + "=" + val : null;
                if (key != _revealKey)
                {
                    _revealKey = key;
                    var old = _body.Find("Pips");
                    if (old != null) Destroy(old.gameObject);
                    if (key != null) { ProceduralVisuals.RevealPips(_body, w.HiddenValues[v], _theme); Pulse(_theme.unit); }
                }
            }
        }

        private void SyncBalance(Entity e, WorldState w, BalanceState b, bool animate)
        {
            SetTilt(b.LastTilt, animate);
            string key = b.LeftCounterweight + "|" + b.RightCounterweight;
            if (key != _counterweightKey)
            {
                _counterweightKey = key;
                var left = _body.Find("Pan_Left");
                var right = _body.Find("Pan_Right");
                if (left != null) ProceduralVisuals.Counterweight(left, b.LeftCounterweight, _space, e, Side.Left, _theme);
                if (right != null) ProceduralVisuals.Counterweight(right, b.RightCounterweight, _space, e, Side.Right, _theme);
            }
            SetGlow(b.Sealed ? _theme.validation : _theme.validation * 0.6f, b.Sealed ? _theme.emissionIntensity * 1.5f : _theme.emissionIntensity * 0.6f);
        }

        // ---------- Feedback visual ----------

        /// <summary>&gt;0 pende à esquerda, &lt;0 à direita. A plataforma inclina (GDD 9: equilíbrio incorreto).</summary>
        public void SetTilt(int tilt, bool animate)
        {
            if (_body == null || _lastTilt == tilt) return;
            bool first = _lastTilt == null;
            _lastTilt = tilt;
            if (first) animate = false;
            float t = Mathf.Clamp(tilt, -1, 1);
            var beam = _body.Find("Beam");
            var left = _body.Find("Pan_Left");
            var right = _body.Find("Pan_Right");
            float dur = animate ? 0.35f : 0f;
            if (beam != null) StartCoroutine(Rotate(beam, Quaternion.Euler(0, 0, t * 14f), dur));
            if (left != null) StartCoroutine(Slide(left, new Vector3(0, -t * 0.08f, 0), dur));
            if (right != null) StartCoroutine(Slide(right, new Vector3(0, t * 0.08f, 0), dur));
            if (tilt != 0 && animate) Pulse(_theme.rejection);
        }

        public void Bump(Direction d)
        {
            if (_fxRoutine != null) StopCoroutine(_fxRoutine);
            _fxRoutine = StartCoroutine(BumpRoutine(_space.DirectionToWorld(d)));
        }

        public void Reject()
        {
            if (_fxRoutine != null) StopCoroutine(_fxRoutine);
            _fxRoutine = StartCoroutine(ShakeRoutine());
            Pulse(_theme.rejection);
        }

        public void Pulse(Color color) => StartCoroutine(PulseRoutine(color));

        public void SetSelected(bool selected)
        {
            if (selected && _selection == null)
                _selection = Shapes.Box("Selection", transform, new Vector3(0, 0.008f, 0), new Vector3(1f, 0.01f, 1f) * _theme.cellSize, _theme.GetMaterial(_theme.validation, _theme.emissionIntensity), local: true);
            else if (!selected && _selection != null) { Destroy(_selection); _selection = null; }
        }

        public void Despawn()
        {
            StopAllCoroutines();
            StartCoroutine(DespawnRoutine());
        }

        // ---------- Internos ----------

        private void SetLocked(bool locked)
        {
            if (locked && _lockFrame == null && EntityKinds.IsPiece(Kind))
                _lockFrame = Shapes.Box("Lock", transform, new Vector3(0, 0.015f, 0), new Vector3(0.98f, 0.02f, 0.98f) * _theme.cellSize, _theme.GetMaterial(_theme.validation, _theme.emissionIntensity * 0.8f), local: true);
            else if (!locked && _lockFrame != null) { Destroy(_lockFrame); _lockFrame = null; }
        }

        private void SetGlow(Color c, float emission)
        {
            if (_body == null) return;
            foreach (var r in _body.GetComponentsInChildren<Renderer>().Where(r => r.name == "Glow" || (r.transform.parent != null && r.transform.parent.name == "Glow")))
                r.sharedMaterial = _theme.GetMaterial(c, emission);
        }

        private void MoveTo(Vector3 target)
        {
            _targetPos = target;
            StopMove();
            _moveRoutine = StartCoroutine(MoveRoutine(target, _theme.moveDuration));
        }

        private void StopMove()
        {
            if (_moveRoutine != null) { StopCoroutine(_moveRoutine); _moveRoutine = null; }
        }

        private IEnumerator MoveRoutine(Vector3 target, float duration)
        {
            var start = transform.position;
            for (float t = 0; t < duration; t += Time.deltaTime)
            {
                float k = 1f - Mathf.Pow(1f - t / duration, 3f); // ease-out cúbico
                transform.position = Vector3.LerpUnclamped(start, target, k);
                yield return null;
            }
            transform.position = target;
            _moveRoutine = null;
        }

        private IEnumerator BumpRoutine(Vector3 dir)
        {
            if (_body == null) yield break;
            var basePos = Vector3.zero;
            float dur = 0.12f;
            for (float t = 0; t < dur; t += Time.deltaTime)
            {
                _body.localPosition = basePos + Quaternion.Inverse(transform.rotation) * dir * Mathf.Sin(t / dur * Mathf.PI) * 0.12f;
                yield return null;
            }
            _body.localPosition = basePos;
        }

        private IEnumerator ShakeRoutine()
        {
            if (_body == null) yield break;
            float dur = _theme.feedbackDuration;
            for (float t = 0; t < dur; t += Time.deltaTime)
            {
                _body.localPosition = new Vector3(Mathf.Sin(t * 70f) * 0.05f * (1f - t / dur), 0, 0);
                yield return null;
            }
            _body.localPosition = Vector3.zero;
        }

        private IEnumerator PulseRoutine(Color color)
        {
            var flash = Shapes.Box("Pulse", transform, new Vector3(0, 0.01f, 0), new Vector3(1f, 0.015f, 1f) * _theme.cellSize, _theme.GetMaterial(color, _theme.emissionIntensity * 1.5f), local: true);
            float dur = _theme.feedbackDuration;
            for (float t = 0; t < dur && flash != null; t += Time.deltaTime)
            {
                flash.transform.localScale = new Vector3(1f + t / dur * 0.4f, 0.015f, 1f + t / dur * 0.4f) * _theme.cellSize;
                yield return null;
            }
            if (flash != null) Destroy(flash);
        }

        private static IEnumerator Slide(Transform tr, Vector3 localTarget, float duration)
        {
            var start = tr.localPosition;
            for (float t = 0; t < duration; t += Time.deltaTime)
            {
                if (tr == null) yield break;
                tr.localPosition = Vector3.Lerp(start, localTarget, Mathf.SmoothStep(0, 1, t / duration));
                yield return null;
            }
            if (tr != null) tr.localPosition = localTarget;
        }

        private static IEnumerator Rotate(Transform tr, Quaternion localTarget, float duration)
        {
            var start = tr.localRotation;
            for (float t = 0; t < duration; t += Time.deltaTime)
            {
                if (tr == null) yield break;
                tr.localRotation = Quaternion.Slerp(start, localTarget, Mathf.SmoothStep(0, 1, t / duration));
                yield return null;
            }
            if (tr != null) tr.localRotation = localTarget;
        }

        private IEnumerator DespawnRoutine()
        {
            var start = transform.localScale;
            for (float t = 0; t < 0.15f; t += Time.deltaTime)
            {
                transform.localScale = Vector3.Lerp(start, Vector3.zero, t / 0.15f);
                yield return null;
            }
            Destroy(gameObject);
        }
    }
}
