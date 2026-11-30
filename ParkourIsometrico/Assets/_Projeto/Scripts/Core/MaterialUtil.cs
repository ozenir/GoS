using UnityEngine;

namespace ParkourIso
{
    /// <summary>Utilitário para trocar cor de objetos funcionando tanto no pipeline Built-in quanto na URP.</summary>
    public static class MaterialUtil
    {
        static readonly int ColorId = Shader.PropertyToID("_Color");
        static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");

        static MaterialPropertyBlock block;

        public static void SetColor(Renderer renderer, Color color)
        {
            if (renderer == null) return;
            block ??= new MaterialPropertyBlock();
            renderer.GetPropertyBlock(block);
            block.SetColor(ColorId, color);
            block.SetColor(BaseColorId, color);
            renderer.SetPropertyBlock(block);
        }
    }
}
