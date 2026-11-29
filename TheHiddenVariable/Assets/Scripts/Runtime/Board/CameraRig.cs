using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Enquadra o tabuleiro inteiro com uma câmera inclinada (vista superior/isométrica 2.5D,
    /// como nas referências visuais). Recalcula quando a janela muda de proporção.
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public sealed class CameraRig : MonoBehaviour
    {
        private Camera _cam;
        private Bounds _bounds;
        private CameraSettings _settings;
        private float _lastAspect;
        private Vector3 _shakeOffset;
        private float _shakeTime;

        public Camera Camera => _cam;

        public void Frame(Bounds bounds, CameraSettings settings, Color background)
        {
            _cam = GetComponent<Camera>();
            _bounds = bounds;
            _settings = settings ?? new CameraSettings();
            _cam.clearFlags = CameraClearFlags.SolidColor;
            _cam.backgroundColor = background;
            Apply();
        }

        /// <summary>Pequeno tremor (operação inválida / bloqueio).</summary>
        public void Shake(float duration = 0.18f) => _shakeTime = duration;

        private void LateUpdate()
        {
            if (_cam == null) return;
            if (!Mathf.Approximately(_lastAspect, _cam.aspect)) Apply();
            if (_shakeTime > 0f)
            {
                _shakeTime -= Time.unscaledDeltaTime;
                var off = Random.insideUnitSphere * 0.04f * Mathf.Clamp01(_shakeTime * 6f);
                transform.position += off - _shakeOffset;
                _shakeOffset = off;
            }
            else if (_shakeOffset != Vector3.zero)
            {
                transform.position -= _shakeOffset;
                _shakeOffset = Vector3.zero;
            }
        }

        private void Apply()
        {
            _lastAspect = _cam.aspect;
            var s = _settings;
            var rot = Quaternion.Euler(s.pitch, s.yaw, 0f);
            transform.rotation = rot;

            // Tamanho necessário para caber o tabuleiro (com margem) na largura e na altura da tela.
            float w = _bounds.size.x + s.padding * 2f;
            float d = _bounds.size.z + s.padding * 2f;
            float halfHeightNeeded = Mathf.Max(d * Mathf.Sin(s.pitch * Mathf.Deg2Rad) * 0.5f + 0.5f, w * 0.5f / Mathf.Max(0.1f, _cam.aspect));

            _cam.orthographic = s.orthographic;
            if (s.orthographic)
            {
                _cam.orthographicSize = halfHeightNeeded;
                transform.position = _bounds.center - rot * Vector3.forward * 50f;
                _cam.nearClipPlane = 0.1f;
                _cam.farClipPlane = 200f;
            }
            else
            {
                _cam.fieldOfView = s.fieldOfView;
                float distance = halfHeightNeeded / Mathf.Tan(s.fieldOfView * 0.5f * Mathf.Deg2Rad);
                transform.position = _bounds.center - rot * Vector3.forward * distance;
                _cam.nearClipPlane = 0.1f;
                _cam.farClipPlane = distance * 3f;
            }
            _shakeOffset = Vector3.zero;
        }
    }
}
