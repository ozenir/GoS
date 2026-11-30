using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace ParkourIso.EditorTools
{
    /// <summary>
    /// Gera uma fase de teste (greybox) com todas as mecânicas da Etapa 1.
    /// Menu: ParkourIso > Gerar Fase de Teste
    /// </summary>
    public static class TestLevelBuilder
    {
        const string ScenePath = "Assets/_Projeto/Cenas/FaseTeste.unity";
        const string MaterialFolder = "Assets/_Projeto/Materiais";

        static readonly Dictionary<string, Material> materials = new Dictionary<string, Material>();

        [MenuItem("ParkourIso/Gerar Fase de Teste", priority = 0)]
        public static void Build()
        {
            if (System.IO.File.Exists(ScenePath) &&
                !EditorUtility.DisplayDialog("Gerar Fase de Teste",
                    $"A cena '{ScenePath}' já existe e será substituída. Continuar?", "Substituir", "Cancelar"))
                return;

            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;

            EnsureFolder("Assets/_Projeto/Cenas");
            EnsureFolder(MaterialFolder);
            materials.Clear();

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            SetupLighting();
            Transform level = new GameObject("Fase").transform;

            BuildStart(level);
            BuildJumpPlatforms(level);
            BuildLedgeSection(level);
            BuildChimney(level);
            BuildSlideTunnel(level);
            BuildBlockPuzzle(level);
            BuildLeverPuzzle(level);

            var kill = Zone<KillZone>("ZonaDeMorte", new Vector3(0f, -16f, 45f), new Vector3(300f, 2f, 300f), level);
            kill.transform.SetAsLastSibling();

            GameObject player = BuildPlayer(new Vector3(0f, 0.05f, -3f));
            BuildCamera(player.transform);
            new GameObject("HUD").AddComponent<SimpleHUD>();

            EditorSceneManager.SaveScene(scene, ScenePath);
            AddSceneToBuildSettings(ScenePath);
            AssetDatabase.SaveAssets();

            Selection.activeGameObject = player;
            Debug.Log($"[ParkourIso] Fase de teste gerada em {ScenePath}. Aperte Play para jogar!");
        }

        // ------------------------------------------------------------------ Seções da fase

        static void BuildStart(Transform level)
        {
            var g = Group("01_Inicio", level);
            Box("Chao", new Vector3(-6, -1, -6), new Vector3(6, 0, 6), Mat("Chao"), g);
            Zone<TutorialZone>("Dica_Movimento", new Vector3(0, 0, -3), new Vector3(12, 3, 6), g)
                .Configure("Bem-vindo! WASD/analógico para correr, Espaço para pular.\nQ/E giram a câmera.", 6f);
            Zone<TutorialZone>("Dica_Pulo", new Vector3(0, 0, 4.5f), new Vector3(12, 3, 3), g)
                .Configure("Pule as plataformas! Segure Espaço para pular mais alto,\ntoque rápido para um pulo curto.", 5f);
        }

        static void BuildJumpPlatforms(Transform level)
        {
            var g = Group("02_Plataformas", level);
            Box("Plataforma1", new Vector3(-2, -1, 8.5f), new Vector3(2, 0, 11.5f), Mat("Plataforma"), g);
            Box("Plataforma2", new Vector3(-2, -1, 14), new Vector3(2, 0.8f, 17), Mat("Plataforma"), g);
            Box("Plataforma3", new Vector3(-2, -1, 19.5f), new Vector3(2, 0, 22.5f), Mat("Plataforma"), g);
        }

        static void BuildLedgeSection(Transform level)
        {
            var g = Group("03_Beirada", level);
            Box("Chao", new Vector3(-6, -1, 25), new Vector3(6, 0, 31), Mat("Chao"), g);
            Box("NivelSuperior", new Vector3(-6, -1, 31), new Vector3(6, 3.4f, 45), Mat("Parede"), g);
            MakeCheckpoint("Checkpoint1", new Vector3(0, 0.05f, 26.5f), g);
            Zone<TutorialZone>("Dica_Beirada", new Vector3(0, 0, 28.5f), new Vector3(12, 3, 2.5f), g)
                .Configure("Parede alta! Pule em direção a ela para se agarrar na beirada.\nEspaço ou direcional para frente: subir. Ctrl: soltar.", 6f);
            MakeCheckpoint("Checkpoint2", new Vector3(0, 3.45f, 33.5f), g);
        }

        static void BuildChimney(Transform level)
        {
            var g = Group("04_Chamine", level);
            Box("ParedeEsquerda", new Vector3(-2.6f, 3.4f, 40), new Vector3(-1.6f, 8.9f, 45), Mat("Parede"), g);
            Box("ParedeDireita", new Vector3(1.6f, 3.4f, 40), new Vector3(2.6f, 8.9f, 45), Mat("Parede"), g);
            Box("Paredao", new Vector3(-6, -1, 45), new Vector3(6, 8.9f, 46), Mat("Parede"), g);
            Zone<TutorialZone>("Dica_PuloNaParede", new Vector3(0, 3.4f, 37), new Vector3(12, 3, 3), g)
                .Configure("Chaminé: pule numa parede e aperte Espaço de novo para saltar para a outra,\nsegurando o direcional na direção dela. Repita para subir e agarre a beirada no topo!", 8f);
        }

        static void BuildSlideTunnel(Transform level)
        {
            var g = Group("05_Deslize", level);
            Box("ChaoAlto", new Vector3(-6, 7.9f, 46), new Vector3(6, 8.9f, 72), Mat("Chao"), g);
            MakeCheckpoint("Checkpoint3", new Vector3(0, 8.95f, 47.5f), g);
            Zone<TutorialZone>("Dica_Deslize", new Vector3(0, 8.9f, 49.5f), new Vector3(12, 3, 2), g)
                .Configure("Obstáculo baixo à frente: corra e aperte Ctrl/C (B no controle)\npara deslizar por baixo. Dá para pular no fim do deslize!", 6f);
            Box("TetoBaixo", new Vector3(-6, 10.0f, 51), new Vector3(6, 13, 56), Mat("Teto"), g);
        }

        static void BuildBlockPuzzle(Transform level)
        {
            var g = Group("06_PuzzleBlocos", level);
            const float floorY = 8.9f;

            Zone<TutorialZone>("Dica_Blocos", new Vector3(0, floorY, 57.5f), new Vector3(12, 3, 2), g)
                .Configure("Puzzle! Empurre os blocos (ande contra eles) até as DUAS placas\namarelas para abrir o portão. R reinicia a sala.", 8f);

            MakeBlock("BlocoA", new Vector3(-2.5f, floorY + 0.5f, 59.5f), g);
            MakeBlock("BlocoB", new Vector3(3.5f, floorY + 0.5f, 59.5f), g);

            var plateA = MakePlate("PlacaA", new Vector3(-2.5f, floorY, 62.5f), g);
            var plateB = MakePlate("PlacaB", new Vector3(2.5f, floorY, 62.5f), g);

            Box("MuroEsquerdo", new Vector3(-6, floorY, 65), new Vector3(-1.5f, floorY + 6, 66), Mat("Parede"), g);
            Box("MuroDireito", new Vector3(1.5f, floorY, 65), new Vector3(6, floorY + 6, 66), Mat("Parede"), g);
            var doorGo = Box("Portao", new Vector3(-1.5f, floorY, 65), new Vector3(1.5f, floorY + 6, 66), Mat("Porta"), g);
            var door = doorGo.AddComponent<Door>();
            door.Configure(new Vector3(0f, -6.1f, 0f), 6f);
            door.SourceLogic = Activatable.Logic.All;

            plateA.AddTarget(door);
            plateB.AddTarget(door);
        }

        static void BuildLeverPuzzle(Transform level)
        {
            var g = Group("07_Alavanca", level);
            const float floorY = 8.9f;

            MakeCheckpoint("Checkpoint4", new Vector3(0, floorY + 0.05f, 67.2f), g);
            Zone<TutorialZone>("Dica_Alavanca", new Vector3(0, floorY, 69.5f), new Vector3(12, 3, 2), g)
                .Configure("Aperte F (X no controle) perto da alavanca\npara ligar a plataforma móvel.", 6f);

            var platformGo = Box("PlataformaMovel", new Vector3(-1.5f, floorY - 0.5f, 72.1f), new Vector3(1.5f, floorY, 75.1f), Mat("PlataformaMovel"), g);
            var platform = platformGo.AddComponent<MovingPlatform>();
            platform.Configure(MovingPlatform.Mode.Patrol, false, new[] { Vector3.zero, new Vector3(0f, 0f, 8.8f) }, 3f, 1f);

            var lever = MakeLever("Alavanca", new Vector3(3.5f, floorY, 69.5f), g);
            lever.AddTarget(platform);

            Box("ChaoFinal", new Vector3(-6, floorY - 1, 84), new Vector3(6, floorY, 94), Mat("Chao"), g);

            // Objetivo
            var goal = Zone<LevelGoal>("Objetivo", new Vector3(0, floorY, 90), new Vector3(3, 3, 3), g);
            Box("Pedestal", new Vector3(-0.75f, floorY, 89.25f), new Vector3(0.75f, floorY + 0.3f, 90.75f), Mat("Parede"), goal.transform);
            var crystal = GameObject.CreatePrimitive(PrimitiveType.Cube);
            crystal.name = "Cristal";
            Object.DestroyImmediate(crystal.GetComponent<Collider>());
            crystal.transform.SetParent(goal.transform, false);
            crystal.transform.localPosition = new Vector3(0f, 1.5f, 0f);
            crystal.transform.localRotation = Quaternion.Euler(45f, 0f, 45f);
            crystal.transform.localScale = Vector3.one * 0.8f;
            crystal.GetComponent<Renderer>().sharedMaterial = Mat("Objetivo");
            crystal.AddComponent<Spinner>();
        }

        // ------------------------------------------------------------------ Objetos

        static GameObject BuildPlayer(Vector3 position)
        {
            var player = new GameObject("Jogador");
            player.transform.position = position;

            var cc = player.AddComponent<CharacterController>();
            cc.height = 1.8f;
            cc.radius = 0.35f;
            cc.center = new Vector3(0f, 0.9f, 0f);
            cc.stepOffset = 0.3f;
            cc.skinWidth = 0.03f;
            cc.slopeLimit = 50f;
            cc.minMoveDistance = 0f;

            var visual = new GameObject("Visual").transform;
            visual.SetParent(player.transform, false);

            var body = Primitive(PrimitiveType.Capsule, "Corpo", visual, Mat("Jogador"));
            body.transform.localPosition = new Vector3(0f, 0.9f, 0f);
            body.transform.localScale = new Vector3(0.7f, 0.9f, 0.7f);

            var visor = Primitive(PrimitiveType.Cube, "Visor", visual, Mat("Visor"));
            visor.transform.localPosition = new Vector3(0f, 1.45f, 0.28f);
            visor.transform.localScale = new Vector3(0.5f, 0.14f, 0.15f);

            player.AddComponent<PlayerController>();
            return player;
        }

        static void BuildCamera(Transform target)
        {
            var go = new GameObject("Camera Isometrica") { tag = "MainCamera" };
            var cam = go.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 7.5f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.55f, 0.72f, 0.88f);
            go.AddComponent<AudioListener>();
            var iso = go.AddComponent<IsometricCamera>();
            iso.Target = target;
        }

        static void SetupLighting()
        {
            var lightGo = new GameObject("Luz Direcional");
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.1f;
            light.color = new Color(1f, 0.96f, 0.88f);
            light.shadows = LightShadows.Soft;
            lightGo.transform.rotation = Quaternion.Euler(50f, 20f, 0f);

            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.75f, 0.8f, 0.92f);
            RenderSettings.ambientEquatorColor = new Color(0.55f, 0.55f, 0.62f);
            RenderSettings.ambientGroundColor = new Color(0.3f, 0.3f, 0.36f);
            RenderSettings.skybox = null;
            RenderSettings.sun = light;
        }

        static void MakeCheckpoint(string name, Vector3 position, Transform parent)
        {
            var cp = Zone<Checkpoint>(name, position, new Vector3(12f, 3f, 2f), parent);
            var pole = Box("Poste", position + new Vector3(-5.3f, 0f, -0.1f), position + new Vector3(-5.1f, 2.2f, 0.1f), Mat("Parede"), cp.transform);
            var flag = Primitive(PrimitiveType.Cube, "Bandeira", cp.transform, Mat("Checkpoint"));
            flag.transform.position = position + new Vector3(-4.75f, 1.9f, 0f);
            flag.transform.localScale = new Vector3(0.6f, 0.4f, 0.05f);
            cp.SetFlag(flag.GetComponent<Renderer>());
            pole.isStatic = true;
        }

        static void MakeBlock(string name, Vector3 center, Transform parent)
        {
            var block = GameObject.CreatePrimitive(PrimitiveType.Cube);
            block.name = name;
            block.transform.SetParent(parent, false);
            block.transform.position = center;
            block.GetComponent<Renderer>().sharedMaterial = Mat("Bloco");
            block.AddComponent<PushableBlock>();
        }

        static PressurePlate MakePlate(string name, Vector3 position, Transform parent)
        {
            var root = new GameObject(name);
            root.transform.SetParent(parent, false);
            root.transform.position = position;
            var top = Primitive(PrimitiveType.Cube, "Tampa", root.transform, Mat("Placa"));
            top.transform.localPosition = new Vector3(0f, 0.04f, 0f);
            top.transform.localScale = new Vector3(0.9f, 0.08f, 0.9f);
            return root.AddComponent<PressurePlate>();
        }

        static Lever MakeLever(string name, Vector3 position, Transform parent)
        {
            var root = new GameObject(name);
            root.transform.SetParent(parent, false);
            root.transform.position = position;

            var baseGo = GameObject.CreatePrimitive(PrimitiveType.Cube);
            baseGo.name = "Base";
            baseGo.transform.SetParent(root.transform, false);
            baseGo.transform.localPosition = new Vector3(0f, 0.15f, 0f);
            baseGo.transform.localScale = new Vector3(0.7f, 0.3f, 0.7f);
            baseGo.GetComponent<Renderer>().sharedMaterial = Mat("Alavanca");

            var pivot = new GameObject("Alavanca").transform;
            pivot.SetParent(root.transform, false);
            pivot.localPosition = new Vector3(0f, 0.3f, 0f);

            var stick = Primitive(PrimitiveType.Cube, "Haste", pivot, Mat("Alavanca"));
            stick.transform.localPosition = new Vector3(0f, 0.4f, 0f);
            stick.transform.localScale = new Vector3(0.1f, 0.8f, 0.1f);

            var knob = Primitive(PrimitiveType.Sphere, "Pomo", pivot, Mat("Pomo"));
            knob.transform.localPosition = new Vector3(0f, 0.85f, 0f);
            knob.transform.localScale = Vector3.one * 0.25f;

            var lever = root.AddComponent<Lever>();
            var so = new SerializedObject(lever);
            so.FindProperty("handle").objectReferenceValue = pivot;
            so.FindProperty("indicator").objectReferenceValue = knob.GetComponent<Renderer>();
            so.ApplyModifiedPropertiesWithoutUndo();
            return lever;
        }

        // ------------------------------------------------------------------ Utilitários

        static Transform Group(string name, Transform parent)
        {
            var t = new GameObject(name).transform;
            t.SetParent(parent, false);
            return t;
        }

        /// <summary>Cria um cubo definido pelos cantos mínimo e máximo (em coordenadas do mundo).</summary>
        static GameObject Box(string name, Vector3 min, Vector3 max, Material material, Transform parent)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.position = (min + max) * 0.5f;
            go.transform.localScale = max - min;
            go.GetComponent<Renderer>().sharedMaterial = material;
            return go;
        }

        /// <summary>Primitiva só visual (sem colisor).</summary>
        static GameObject Primitive(PrimitiveType type, string name, Transform parent, Material material)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            Object.DestroyImmediate(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.GetComponent<Renderer>().sharedMaterial = material;
            return go;
        }

        static T Zone<T>(string name, Vector3 feetPosition, Vector3 size, Transform parent) where T : PlayerZone
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = feetPosition;
            var box = go.AddComponent<BoxCollider>();
            box.isTrigger = true;
            box.size = size;
            box.center = new Vector3(0f, size.y * 0.5f, 0f);
            return go.AddComponent<T>();
        }

        static Material Mat(string name)
        {
            if (materials.TryGetValue(name, out var cached)) return cached;

            Color color = name switch
            {
                "Chao" => new Color(0.62f, 0.66f, 0.72f),
                "Plataforma" => new Color(0.95f, 0.55f, 0.25f),
                "Parede" => new Color(0.9f, 0.85f, 0.75f),
                "Teto" => new Color(0.7f, 0.55f, 0.8f),
                "Bloco" => new Color(0.6f, 0.4f, 0.25f),
                "Porta" => new Color(0.8f, 0.22f, 0.2f),
                "PlataformaMovel" => new Color(0.2f, 0.75f, 0.75f),
                "Placa" => new Color(0.85f, 0.65f, 0.15f),
                "Alavanca" => new Color(0.3f, 0.3f, 0.35f),
                "Pomo" => new Color(0.85f, 0.25f, 0.2f),
                "Checkpoint" => new Color(0.4f, 0.4f, 0.5f),
                "Objetivo" => new Color(1f, 0.85f, 0.2f),
                "Jogador" => new Color(0.25f, 0.5f, 0.95f),
                "Visor" => new Color(0.1f, 0.1f, 0.15f),
                _ => Color.magenta
            };

            string path = $"{MaterialFolder}/{name}.mat";
            Shader shader = FindLitShader();
            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(shader);
                AssetDatabase.CreateAsset(mat, path);
            }
            else if (mat.shader != shader)
            {
                mat.shader = shader;
            }

            mat.color = color;
            if (mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor", color);
            if (name == "Objetivo")
            {
                mat.EnableKeyword("_EMISSION");
                mat.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
                mat.SetColor("_EmissionColor", color * 1.5f);
            }
            EditorUtility.SetDirty(mat);
            materials[name] = mat;
            return mat;
        }

        static Shader FindLitShader()
        {
            if (GraphicsSettings.currentRenderPipeline != null)
            {
                var urp = Shader.Find("Universal Render Pipeline/Lit");
                if (urp != null) return urp;
            }
            return Shader.Find("Standard");
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = System.IO.Path.GetDirectoryName(path)?.Replace('\\', '/');
            if (!string.IsNullOrEmpty(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, System.IO.Path.GetFileName(path));
        }

        static void AddSceneToBuildSettings(string path)
        {
            var scenes = EditorBuildSettings.scenes.ToList();
            if (scenes.Any(s => s.path == path)) return;
            scenes.Insert(0, new EditorBuildSettingsScene(path, true));
            EditorBuildSettings.scenes = scenes.ToArray();
        }
    }
}
