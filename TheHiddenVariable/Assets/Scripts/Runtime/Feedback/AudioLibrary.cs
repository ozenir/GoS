using System;
using System.Collections.Generic;
using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Sons curtos de feedback. Clipes vazios são ignorados (o jogo roda sem áudio).</summary>
    public enum SfxCue
    {
        Step, Push, Bump, Pickup, Drop, Group, Accept, Reject, Tilt, Seal, Reveal, GateOpen, Complete, UiClick, Hint, Eureka,
    }

    [CreateAssetMenu(menuName = "The Hidden Variable/Audio Library", fileName = "AudioLibrary")]
    public sealed class AudioLibrary : ScriptableObject
    {
        [Serializable]
        public struct Entry
        {
            public SfxCue cue;
            public AudioClip[] clips;
            [Range(0f, 1f)] public float volume;
            [Range(0f, 0.3f)] public float pitchJitter;
        }

        public List<Entry> entries = new List<Entry>();
        public AudioClip music;
        [Range(0f, 1f)] public float musicVolume = 0.4f;

        public bool TryGet(SfxCue cue, out Entry entry)
        {
            foreach (var e in entries)
                if (e.cue == cue && e.clips != null && e.clips.Length > 0) { entry = e; return true; }
            entry = default;
            return false;
        }
    }
}
