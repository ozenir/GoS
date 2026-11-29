using HiddenVariable.Gameplay;
using UnityEngine;

namespace HiddenVariable.EditorTools
{
    /// <summary>Contêiner serializável para editar LevelData com PropertyFields/Undo.</summary>
    public sealed class LevelEditorBuffer : ScriptableObject
    {
        public LevelData data = new LevelData();
    }
}
