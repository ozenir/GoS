using UnityEngine;

namespace HiddenVariable.Runtime
{
    /// <summary>Fábrica de primitivas sem colisor (os cliques usam o plano do tabuleiro, não física).</summary>
    public static class Shapes
    {
        public static GameObject Box(string name, Transform parent, Vector3 position, Vector3 scale, Material mat, bool local = false) =>
            Make(PrimitiveType.Cube, name, parent, position, scale, mat, local);

        public static GameObject Cylinder(string name, Transform parent, Vector3 position, Vector3 scale, Material mat, bool local = true) =>
            Make(PrimitiveType.Cylinder, name, parent, position, scale, mat, local);

        public static GameObject Sphere(string name, Transform parent, Vector3 position, Vector3 scale, Material mat, bool local = true) =>
            Make(PrimitiveType.Sphere, name, parent, position, scale, mat, local);

        public static GameObject Capsule(string name, Transform parent, Vector3 position, Vector3 scale, Material mat, bool local = true) =>
            Make(PrimitiveType.Capsule, name, parent, position, scale, mat, local);

        /// <summary>Cristal: cubo girado 45° e alongado (silhueta distinta da peça cúbica).</summary>
        public static GameObject Crystal(string name, Transform parent, Vector3 localPos, float size, Material mat)
        {
            var go = Make(PrimitiveType.Cube, name, parent, localPos, new Vector3(size * 0.62f, size * 0.62f, size * 0.62f), mat, true);
            go.transform.localRotation = Quaternion.Euler(45f, 0f, 45f);
            go.transform.localScale = new Vector3(size * 0.5f, size * 0.85f, size * 0.5f);
            return go;
        }

        /// <summary>Anel achatado (aro + miolo escuro), usado em portais e travas.</summary>
        public static GameObject Ring(string name, Transform parent, Vector3 localPos, float diameter, Material rim, Material core)
        {
            var root = new GameObject(name);
            root.transform.SetParent(parent, false);
            root.transform.localPosition = localPos;
            Cylinder("Rim", root.transform, Vector3.zero, new Vector3(diameter, 0.03f, diameter), rim);
            Cylinder("Core", root.transform, Vector3.up * 0.005f, new Vector3(diameter * 0.72f, 0.035f, diameter * 0.72f), core);
            return root;
        }

        private static GameObject Make(PrimitiveType type, string name, Transform parent, Vector3 position, Vector3 scale, Material mat, bool local)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            var col = go.GetComponent<Collider>();
            if (col != null) Object.Destroy(col);
            if (parent != null) go.transform.SetParent(parent, false);
            if (local) go.transform.localPosition = position; else go.transform.position = position;
            go.transform.localScale = scale;
            var r = go.GetComponent<MeshRenderer>();
            if (mat != null) r.sharedMaterial = mat;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
            return go;
        }
    }
}
