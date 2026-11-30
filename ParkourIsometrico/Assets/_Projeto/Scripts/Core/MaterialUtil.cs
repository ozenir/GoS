using UnityEngine;

namespace ParkourIso
{
    /// <summary>
    /// Troca cor e brilho (emissão) de objetos sem duplicar materiais,
    /// funcionando tanto no pipeline Built-in quanto na URP.
    /// Para a emissão aparecer, o material precisa ter a emissão ativada (keyword _EMISSION).
    /// </summary>
    public static class MaterialUtil
    {
        static readonly int ColorId = Shader.PropertyToID("_Color");
        static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");
        static readonly int EmissionId = Shader.PropertyToID("_EmissionColor");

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

        /// <summary>Define o brilho em HDR (valores acima de 1 fazem o bloom "estourar").</summary>
        public static void SetEmission(Renderer renderer, Color hdrColor)
        {
            if (renderer == null) return;
            block ??= new MaterialPropertyBlock();
            renderer.GetPropertyBlock(block);
            block.SetColor(EmissionId, hdrColor);
            renderer.SetPropertyBlock(block);
        }
    }
}
