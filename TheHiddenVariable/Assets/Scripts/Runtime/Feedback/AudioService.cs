using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Toca efeitos sonoros (Unity Audio). Vive no objeto persistente de serviços.</summary>
    public sealed class AudioService : MonoBehaviour
    {
        private AudioSource _sfx;
        private AudioSource _music;
        private AudioLibrary _library;

        public float SfxVolume { get; set; } = 1f;

        public void Initialize(AudioLibrary library)
        {
            _library = library;
            _sfx = gameObject.AddComponent<AudioSource>();
            _sfx.playOnAwake = false;
            _music = gameObject.AddComponent<AudioSource>();
            _music.loop = true;
            _music.playOnAwake = false;
            if (library != null && library.music != null)
            {
                _music.clip = library.music;
                _music.volume = library.musicVolume;
                _music.Play();
            }
        }

        public void Play(SfxCue cue)
        {
            if (_library == null || _sfx == null || !_library.TryGet(cue, out var e)) return;
            var clip = e.clips[Random.Range(0, e.clips.Length)];
            if (clip == null) return;
            _sfx.pitch = 1f + Random.Range(-e.pitchJitter, e.pitchJitter);
            _sfx.PlayOneShot(clip, (e.volume <= 0f ? 1f : e.volume) * SfxVolume);
        }
    }
}
