using UnityEngine;

namespace ParkourIso
{
    /// <summary>Gira e flutua um objeto (ex.: o cristal do objetivo).</summary>
    public class Spinner : MonoBehaviour
    {
        [SerializeField] Vector3 degreesPerSecond = new Vector3(0f, 90f, 0f);
        [SerializeField] float bobHeight = 0.25f;
        [SerializeField] float bobSpeed = 2f;

        Vector3 startLocalPos;

        void Awake() => startLocalPos = transform.localPosition;

        void Update()
        {
            transform.Rotate(degreesPerSecond * Time.deltaTime, Space.World);
            transform.localPosition = startLocalPos + Vector3.up * (Mathf.Sin(Time.time * bobSpeed) * bobHeight);
        }
    }
}
