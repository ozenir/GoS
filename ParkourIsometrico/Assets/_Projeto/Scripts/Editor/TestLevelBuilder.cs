using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace ParkourIso.EditorTools
{
    /// <summary>
    /// Gera a fase de teste no estilo visual do jogo: ilhas de tiles flutuando no vazio,
    /// bordas neon que indicam o que dá para escalar, puzzle de blocos coloridos,
    /// cristais coletáveis, partículas de ambiente e pós-processamento (bloom) na URP.
    /// Menu: ParkourIso > Gerar Fase de Teste
    /// </summary>
    public static class TestLevelBuilder
    {
        const string Root = "Assets/_Projeto";
        const string ScenePath = Root + "/Cenas/FaseTeste.unity";
        const string MaterialFolder = Root + "/Materiais";
        const string TextureFolder = Root + "/Texturas";
        const string SettingsFolder = Root + "/Configuracoes";

        // Paleta do cenário (tiles roxos, vazio quase preto)
        static readonly Color TileA = new Color(0.42f, 0.29f, 0.62f);
        static readonly Color TileB = new Color(0.38f, 0.26f, 0.57f);
        static readonly Color WallA = new Color(0.31f, 0.22f, 0.48f);
        static readonly Color WallB = new Color(0.28f, 0.20f, 0.44f);
        static readonly Color MetalColor = new Color(0.14f, 0.13f, 0.2f);
        static readonly Color VoidColor = new Color(0.055f, 0.025f, 0.11f);

        static readonly Dictionary<string, Material> materials = new Dictionary<string, Material>();

        [MenuItem("ParkourIso/Gerar Fase de Teste", priority = 0)]
        public static void Build()
        {
            if (File.Exists(ScenePath) &&
                !EditorUtility.DisplayDialog("Gerar Fase de Teste",
                    $"A cena '{ScenePath}' já existe e será substituída. Continuar?", "Substituir", "Cancelar"))
                return;

            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;

            EnsureFolder(Root + "/Cenas");
            EnsureFolder(MaterialFolder);
            EnsureFolder(TextureFolder);
            EnsureFolder(SettingsFolder);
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
            BuildLeverAndGoal(level);
            Zone<KillZone>("ZonaDeMorte", new Vector3(0f, -16f, 45f), new Vector3(300f, 2f, 300f), level);

            GameObject player = BuildPlayer(new Vector3(0f, 0.05f, -3f));
            Camera cam = BuildCamera(player.transform);
            BuildAmbientParticles();

            var hud = new GameObject("HUD").AddComponent<SimpleHUD>();
            hud.LevelName = "Fase 1 · Ilha de Testes";

            bool postOk = NeonPostProcessing.TrySetup(cam, SettingsFolder + "/PerfilNeon.asset");

            EditorSceneManager.SaveScene(scene, ScenePath);
            AddSceneToBuildSettings(ScenePath);
            AssetDatabase.SaveAssets();

            Selection.activeGameObject = player;
            Debug.Log($"[ParkourIso] Fase de teste gerada em {ScenePath}. Aperte Play para jogar!");
            if (!postOk)
                Debug.LogWarning("[ParkourIso] A URP não está ativa, então a fase ficou sem bloom (o brilho neon fica bem mais fraco). " +
                                 "Veja no README como ativar a URP e depois gere a fase de novo.");
        }

        // ================================================================== Seções da fase

        static void BuildStart(Transform level)
        {
            var g = Group("01_Inicio", level);
            Solid("Ilha", new Vector3(-6, -1, -6), new Vector3(6, 0, 6), g);
            MakeCrystal("Cristal_Inicio", new Vector3(4.5f, 0.9f, -4.5f), g);
            Zone<TutorialZone>("Dica_Movimento", new Vector3(0, 0, -3), new Vector3(12, 3, 6), g)
                .Configure("Bem-vindo! WASD/analógico para correr, Espaço para pular.\nQ/E giram a câmera. Pegue os cristais azuis!", 6f);
            Zone<TutorialZone>("Dica_Pulo", new Vector3(0, 0, 4.5f), new Vector3(12, 3, 3), g)
                .Configure("Pule as plataformas! Segure Espaço para pular mais alto,\ntoque rápido para um pulo curto.", 5f);
        }

        static void BuildJumpPlatforms(Transform level)
        {
            var g = Group("02_Plataformas", level);
            Solid("Plataforma1", new Vector3(-2, -1, 8.5f), new Vector3(2, 0, 11.5f), g);
            Solid("Plataforma2", new Vector3(-2, -1, 14), new Vector3(2, 0.8f, 17), g);
            Solid("Plataforma3", new Vector3(-2, -1, 19.5f), new Vector3(2, 0, 22.5f), g);
            MakeCrystal("Cristal_Pulo", new Vector3(0f, 2.3f, 15.5f), g);
        }

        static void BuildLedgeSection(Transform level)
        {
            var g = Group("03_Beirada", level);
            var cyan = Neon("Ciano", NeonPalette.Ciano);

            Solid("Ilha", new Vector3(-6, -1, 25), new Vector3(6, 0, 31), g);
            Solid("NivelSuperior", new Vector3(-6, -1, 31), new Vector3(6, 3.4f, 45), g, wall: true);
            // Borda ciano = "dá para agarrar aqui"
            Strip("Borda_Escalavel", new Vector3(-6, 3.4f, 31), new Vector3(6, 3.4f, 31), cyan, g);

            MakeCheckpoint("Checkpoint1", new Vector3(0, 0.05f, 26.5f), g);
            Zone<TutorialZone>("Dica_Beirada", new Vector3(0, 0, 28.5f), new Vector3(12, 3, 2.5f), g)
                .Configure("Bordas CIANO dão para agarrar! Pule em direção à parede.\nEspaço ou direcional para frente: subir. Ctrl: soltar.", 6f);
            MakeCheckpoint("Checkpoint2", new Vector3(0, 3.45f, 33.5f), g);
            MakeCrystal("Cristal_Canto", new Vector3(4.5f, 4.3f, 43.5f), g);
        }

        static void BuildChimney(Transform level)
        {
            var g = Group("04_Chamine", level);
            var cyan = Neon("Ciano", NeonPalette.Ciano);

            Solid("ParedeEsquerda", new Vector3(-2.6f, 3.4f, 40), new Vector3(-1.6f, 8.9f, 45), g, wall: true);
            Solid("ParedeDireita", new Vector3(1.6f, 3.4f, 40), new Vector3(2.6f, 8.9f, 45), g, wall: true);
            Solid("Paredao", new Vector3(-6, -1, 45), new Vector3(6, 8.9f, 46), g, wall: true);

            // Linhas verticais nas paredes de pulo + bordas do topo
            Strip("Guia_Esquerda", new Vector3(-1.6f, 3.4f, 40), new Vector3(-1.6f, 8.9f, 40), cyan, g);
            Strip("Guia_Direita", new Vector3(1.6f, 3.4f, 40), new Vector3(1.6f, 8.9f, 40), cyan, g);
            Strip("Topo_Esquerda", new Vector3(-1.6f, 8.9f, 40), new Vector3(-1.6f, 8.9f, 45), cyan, g);
            Strip("Topo_Direita", new Vector3(1.6f, 8.9f, 40), new Vector3(1.6f, 8.9f, 45), cyan, g);
            Strip("Topo_Paredao", new Vector3(-6, 8.9f, 45), new Vector3(6, 8.9f, 45), cyan, g);

            MakeCrystal("Cristal_Chamine", new Vector3(0f, 6.6f, 42.5f), g);
            Zone<TutorialZone>("Dica_PuloNaParede", new Vector3(0, 3.4f, 37), new Vector3(12, 3, 3), g)
                .Configure("Chaminé: pule numa parede e aperte Espaço de novo para saltar para a outra,\nsegurando o direcional na direção dela. Repita e agarre a borda no topo!", 8f);
        }

        static void BuildSlideTunnel(Transform level)
        {
            var g = Group("05_Deslize", level);
            var yellow = Neon("Amarelo", NeonPalette.Amarelo);

            Solid("IlhaAlta", new Vector3(-6, 7.9f, 46), new Vector3(6, 8.9f, 72), g);
            MakeCheckpoint("Checkpoint3", new Vector3(0, 8.95f, 47.5f), g);
            Zone<TutorialZone>("Dica_Deslize", new Vector3(0, 8.9f, 49.5f), new Vector3(12, 3, 2), g)
                .Configure("Faixa AMARELA = obstáculo baixo. Corra e aperte Ctrl/C (B no controle)\npara deslizar por baixo. Dá para pular no fim do deslize!", 6f);

            Solid("TetoBaixo", new Vector3(-6, 10.0f, 51), new Vector3(6, 13, 56), g, wall: true);
            Strip("Aviso_Frente", new Vector3(-6, 10.0f, 51), new Vector3(6, 10.0f, 51), yellow, g);
            Strip("Aviso_Tras", new Vector3(-6, 10.0f, 56), new Vector3(6, 10.0f, 56), yellow, g);
            MakeCrystal("Cristal_Tunel", new Vector3(0.5f, 9.35f, 53.5f), g);
        }

        static void BuildBlockPuzzle(Transform level)
        {
            var g = Group("06_PuzzleBlocos", level);
            const float floorY = 8.9f;
            var violet = Neon("Violeta", NeonPalette.Violeta);

            Zone<TutorialZone>("Dica_Blocos", new Vector3(0, floorY, 57.5f), new Vector3(12, 3, 2), g)
                .Configure("Puzzle! Leve cada bloco até a placa da MESMA COR para abrir o portão.\nAnde contra um bloco para empurrar. Travou? R reinicia a sala.", 8f);

            // Os blocos começam "do lado errado": é preciso abrir caminho antes.
            MakeBlock("Bloco_Rosa", new Vector3(1.5f, floorY + 0.5f, 59.5f), PuzzleColor.Rosa, g);
            MakeBlock("Bloco_Laranja", new Vector3(-1.5f, floorY + 0.5f, 59.5f), PuzzleColor.Laranja, g);

            var plateRosa = MakePlate("Placa_Rosa", new Vector3(-2.5f, floorY, 62.5f), PuzzleColor.Rosa, g);
            var plateLaranja = MakePlate("Placa_Laranja", new Vector3(2.5f, floorY, 62.5f), PuzzleColor.Laranja, g);

            Solid("MuroEsquerdo", new Vector3(-6, floorY, 65), new Vector3(-1.5f, floorY + 6, 66), g, wall: true);
            Solid("MuroDireito", new Vector3(1.5f, floorY, 65), new Vector3(6, floorY + 6, 66), g, wall: true);
            Strip("Moldura_E", new Vector3(-1.5f, floorY, 65), new Vector3(-1.5f, floorY + 6, 65), violet, g);
            Strip("Moldura_D", new Vector3(1.5f, floorY, 65), new Vector3(1.5f, floorY + 6, 65), violet, g);

            var doorGo = Box("PortaoEnergia", new Vector3(-1.45f, floorY, 65.2f), new Vector3(1.45f, floorY + 6, 65.8f),
                             Neon("PortaoEnergia", NeonPalette.Violeta, 1.6f), g);
            var door = doorGo.AddComponent<Door>();
            door.Configure(new Vector3(0f, -6.1f, 0f), 6f);
            door.SourceLogic = Activatable.Logic.All;

            plateRosa.AddTarget(door);
            plateLaranja.AddTarget(door);
        }

        static void BuildLeverAndGoal(Transform level)
        {
            var g = Group("07_Alavanca", level);
            const float floorY = 8.9f;
            var cyan = Neon("Ciano", NeonPalette.Ciano);

            MakeCheckpoint("Checkpoint4", new Vector3(0, floorY + 0.05f, 67.2f), g);
            Zone<TutorialZone>("Dica_Alavanca", new Vector3(0, floorY, 69.5f), new Vector3(12, 3, 2), g)
                .Configure("Aperte F (X no controle) perto da alavanca\npara ligar a plataforma móvel.", 6f);

            // Plataforma móvel com bordas ciano
            var platformGo = Box("PlataformaMovel", new Vector3(-1.5f, floorY - 0.5f, 72.1f), new Vector3(1.5f, floorY, 75.1f), Mat("Metal", MetalColor, smoothness: 0.6f), g);
            var pt = platformGo.transform;
            LocalStrip("Borda1", pt, new Vector3(-0.5f, 0.5f, -0.5f), new Vector3(0.5f, 0.5f, -0.5f), cyan);
            LocalStrip("Borda2", pt, new Vector3(-0.5f, 0.5f, 0.5f), new Vector3(0.5f, 0.5f, 0.5f), cyan);
            LocalStrip("Borda3", pt, new Vector3(-0.5f, 0.5f, -0.5f), new Vector3(-0.5f, 0.5f, 0.5f), cyan);
            LocalStrip("Borda4", pt, new Vector3(0.5f, 0.5f, -0.5f), new Vector3(0.5f, 0.5f, 0.5f), cyan);
            var platform = platformGo.AddComponent<MovingPlatform>();
            platform.Configure(MovingPlatform.Mode.Patrol, false, new[] { Vector3.zero, new Vector3(0f, 0f, 8.8f) }, 3f, 1f);

            var lever = MakeLever("Alavanca", new Vector3(3.5f, floorY, 69.5f), g);
            lever.AddTarget(platform);

            MakeCrystal("Cristal_Abismo", new Vector3(0f, 10.6f, 78.5f), g);

            Solid("IlhaFinal", new Vector3(-6, floorY - 1, 84), new Vector3(6, floorY, 94), g);

            // Objetivo: cristal dourado com luz
            var goal = Zone<LevelGoal>("Objetivo", new Vector3(0, floorY, 89.5f), new Vector3(3, 3, 3), g);
            Box("Pedestal", new Vector3(-0.75f, floorY, 88.75f), new Vector3(0.75f, floorY + 0.3f, 90.25f), Mat("Metal", MetalColor, smoothness: 0.6f), goal.transform);
            var crystal = Primitive(PrimitiveType.Cube, "CristalDourado", goal.transform, Neon("Ouro", NeonPalette.Ouro, 3f));
            crystal.transform.localPosition = new Vector3(0f, 1.6f, 0f);
            crystal.transform.localRotation = Quaternion.Euler(45f, 0f, 45f);
            crystal.transform.localScale = Vector3.one * 0.7f;
            crystal.AddComponent<Spinner>();
            var light = PointLight("Luz", goal.transform, new Vector3(0f, 1.6f, 0f), NeonPalette.Ouro, 7f, 3f);
            crystal.AddComponent<NeonGlow>().Configure(new[] { crystal.GetComponent<Renderer>() }, NeonPalette.Ouro, true, light, 1f, 3.5f);
        }

        // ================================================================== Objetos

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

            var body = Primitive(PrimitiveType.Capsule, "Corpo", visual, Mat("Jogador", new Color(0.88f, 0.88f, 0.96f), smoothness: 0.5f));
            body.transform.localPosition = new Vector3(0f, 0.9f, 0f);
            body.transform.localScale = new Vector3(0.7f, 0.9f, 0.7f);

            var visor = Primitive(PrimitiveType.Cube, "Visor", visual, Neon("Ciano", NeonPalette.Ciano));
            visor.transform.localPosition = new Vector3(0f, 1.45f, 0.28f);
            visor.transform.localScale = new Vector3(0.5f, 0.14f, 0.15f);

            // Luz suave que acompanha o personagem (ajuda a ler a posição no cenário escuro)
            PointLight("Luz", player.transform, new Vector3(0f, 1.3f, 0f), new Color(0.6f, 0.85f, 1f), 5f, 1.2f);

            player.AddComponent<PlayerController>();
            return player;
        }

        static Camera BuildCamera(Transform target)
        {
            var go = new GameObject("Camera Isometrica") { tag = "MainCamera" };
            var cam = go.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 7.5f;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = VoidColor;
            cam.allowHDR = true;
            go.AddComponent<AudioListener>();
            go.AddComponent<IsometricCamera>().Target = target;
            return cam;
        }

        static void SetupLighting()
        {
            var lightGo = new GameObject("Luz Direcional");
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 0.75f;
            light.color = new Color(0.82f, 0.76f, 1f);
            light.shadows = LightShadows.Soft;
            light.shadowStrength = 0.75f;
            lightGo.transform.rotation = Quaternion.Euler(55f, 25f, 0f);

            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.38f, 0.3f, 0.6f);
            RenderSettings.ambientEquatorColor = new Color(0.22f, 0.15f, 0.36f);
            RenderSettings.ambientGroundColor = new Color(0.08f, 0.05f, 0.13f);
            RenderSettings.skybox = null;
            RenderSettings.sun = light;
            RenderSettings.fog = false;
        }

        /// <summary>Partículas flutuando no vazio, como o "bokeh" das referências.</summary>
        static void BuildAmbientParticles()
        {
            var go = new GameObject("Particulas Ambiente");
            go.transform.position = new Vector3(0f, 0f, 45f);

            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.loop = true;
            main.prewarm = true;
            main.duration = 10f;
            main.startLifetime = new ParticleSystem.MinMaxCurve(10f, 18f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(0.05f, 0.25f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.12f, 0.7f);
            main.startColor = new ParticleSystem.MinMaxGradient(
                new Color(1f, 0.3f, 0.8f, 0.55f), new Color(0.55f, 0.35f, 1f, 0.45f));
            main.maxParticles = 600;
            main.simulationSpace = ParticleSystemSimulationSpace.World;

            var emission = ps.emission;
            emission.rateOverTime = 40f;

            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(70f, 40f, 130f);

            var fade = new Gradient();
            fade.SetKeys(
                new[] { new GradientColorKey(Color.white, 0f), new GradientColorKey(Color.white, 1f) },
                new[] { new GradientAlphaKey(0f, 0f), new GradientAlphaKey(1f, 0.2f), new GradientAlphaKey(1f, 0.8f), new GradientAlphaKey(0f, 1f) });
            var colorOverLifetime = ps.colorOverLifetime;
            colorOverLifetime.enabled = true;
            colorOverLifetime.color = new ParticleSystem.MinMaxGradient(fade);

            var noise = ps.noise;
            noise.enabled = true;
            noise.strength = 0.25f;
            noise.frequency = 0.15f;

            var renderer = go.GetComponent<ParticleSystemRenderer>();
            renderer.renderMode = ParticleSystemRenderMode.Billboard;
            renderer.sharedMaterial = ParticleMaterial();
        }

        static void MakeCheckpoint(string name, Vector3 position, Transform parent)
        {
            var cp = Zone<Checkpoint>(name, position, new Vector3(12f, 3f, 2f), parent);
            Box("Poste", position + new Vector3(-5.3f, 0f, -0.1f), position + new Vector3(-5.1f, 2.2f, 0.1f), Mat("Metal", MetalColor, smoothness: 0.6f), cp.transform);
            var flag = Primitive(PrimitiveType.Cube, "Bandeira", cp.transform, Neon("Branco", NeonPalette.Branco, 0.5f));
            flag.transform.position = position + new Vector3(-4.75f, 1.9f, 0f);
            flag.transform.localScale = new Vector3(0.6f, 0.4f, 0.05f);
            cp.SetFlag(flag.GetComponent<Renderer>());
        }

        static void MakeCrystal(string name, Vector3 center, Transform parent)
        {
            var crystal = Zone<Crystal>(name, center - Vector3.up * 0.4f, new Vector3(0.8f, 0.8f, 0.8f), parent);
            var gem = Primitive(PrimitiveType.Cube, "Gema", crystal.transform, Neon("Cristal", NeonPalette.Ciano, 3f));
            gem.transform.localPosition = new Vector3(0f, 0.4f, 0f);
            gem.transform.localRotation = Quaternion.Euler(45f, 0f, 45f);
            gem.transform.localScale = Vector3.one * 0.32f;
            gem.AddComponent<Spinner>();
        }

        static void MakeBlock(string name, Vector3 center, PuzzleColor color, Transform parent)
        {
            var block = GameObject.CreatePrimitive(PrimitiveType.Cube);
            block.name = name;
            block.transform.SetParent(parent, false);
            block.transform.position = center;
            block.GetComponent<Renderer>().sharedMaterial = Mat("Metal", MetalColor, smoothness: 0.6f);

            Color c = color.ToColor();
            var neon = Neon(color.ToString(), c);
            var band = Primitive(PrimitiveType.Cube, "Faixa", block.transform, neon);
            band.transform.localPosition = new Vector3(0f, 0.1f, 0f);
            band.transform.localScale = new Vector3(1.02f, 0.07f, 1.02f);
            var emblem = Primitive(PrimitiveType.Cube, "Emblema", block.transform, neon);
            emblem.transform.localPosition = new Vector3(0f, 0.5f, 0f);
            emblem.transform.localRotation = Quaternion.Euler(0f, 45f, 0f);
            emblem.transform.localScale = new Vector3(0.45f, 0.04f, 0.45f);
            var light = PointLight("Luz", block.transform, new Vector3(0f, 0.9f, 0f), c, 3f, 1.5f);
            block.AddComponent<NeonGlow>().Configure(
                new[] { band.GetComponent<Renderer>(), emblem.GetComponent<Renderer>() }, c, true, light, 1f, 2.5f);

            block.AddComponent<PushableBlock>().Color = color;
        }

        static PressurePlate MakePlate(string name, Vector3 position, PuzzleColor color, Transform parent)
        {
            Color c = color.ToColor();
            var neon = Neon(color.ToString(), c);

            var root = new GameObject(name);
            root.transform.SetParent(parent, false);
            root.transform.position = position;

            var top = new GameObject("Tampa").transform;
            top.SetParent(root.transform, false);

            var plate = Primitive(PrimitiveType.Cube, "Base", top, Mat("Metal", MetalColor, smoothness: 0.6f));
            plate.transform.localPosition = new Vector3(0f, 0.025f, 0f);
            plate.transform.localScale = new Vector3(0.94f, 0.05f, 0.94f);

            var glowRenderers = new List<Renderer>();
            void Bar(string n, Vector3 pos, Vector3 scale)
            {
                var bar = Primitive(PrimitiveType.Cube, n, top, neon);
                bar.transform.localPosition = pos;
                bar.transform.localScale = scale;
                glowRenderers.Add(bar.GetComponent<Renderer>());
            }
            Bar("Moldura_N", new Vector3(0f, 0.06f, 0.43f), new Vector3(0.94f, 0.04f, 0.08f));
            Bar("Moldura_S", new Vector3(0f, 0.06f, -0.43f), new Vector3(0.94f, 0.04f, 0.08f));
            Bar("Moldura_L", new Vector3(0.43f, 0.06f, 0f), new Vector3(0.08f, 0.04f, 0.94f));
            Bar("Moldura_O", new Vector3(-0.43f, 0.06f, 0f), new Vector3(0.08f, 0.04f, 0.94f));
            var emblem = Primitive(PrimitiveType.Cube, "Emblema", top, neon);
            emblem.transform.localPosition = new Vector3(0f, 0.055f, 0f);
            emblem.transform.localRotation = Quaternion.Euler(0f, 45f, 0f);
            emblem.transform.localScale = new Vector3(0.3f, 0.02f, 0.3f);
            glowRenderers.Add(emblem.GetComponent<Renderer>());

            var light = PointLight("Luz", root.transform, new Vector3(0f, 0.6f, 0f), c, 3f, 0.5f);
            var glow = root.AddComponent<NeonGlow>();
            glow.Configure(glowRenderers.ToArray(), c, false, light, 0.7f, 4f);

            var pressure = root.AddComponent<PressurePlate>();
            pressure.Configure(color, byPlayer: color == PuzzleColor.Qualquer);
            var so = new SerializedObject(pressure);
            so.FindProperty("pressedPart").objectReferenceValue = top;
            so.FindProperty("glow").objectReferenceValue = glow;
            so.ApplyModifiedPropertiesWithoutUndo();
            return pressure;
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
            baseGo.GetComponent<Renderer>().sharedMaterial = Mat("Metal", MetalColor, smoothness: 0.6f);

            var pivot = new GameObject("Alavanca").transform;
            pivot.SetParent(root.transform, false);
            pivot.localPosition = new Vector3(0f, 0.3f, 0f);

            var stick = Primitive(PrimitiveType.Cube, "Haste", pivot, Mat("Metal", MetalColor, smoothness: 0.6f));
            stick.transform.localPosition = new Vector3(0f, 0.4f, 0f);
            stick.transform.localScale = new Vector3(0.1f, 0.8f, 0.1f);

            var knob = Primitive(PrimitiveType.Sphere, "Pomo", pivot, Neon("Branco", NeonPalette.Branco, 0.5f));
            knob.transform.localPosition = new Vector3(0f, 0.85f, 0f);
            knob.transform.localScale = Vector3.one * 0.25f;

            var lever = root.AddComponent<Lever>();
            var so = new SerializedObject(lever);
            so.FindProperty("handle").objectReferenceValue = pivot;
            so.FindProperty("indicator").objectReferenceValue = knob.GetComponent<Renderer>();
            so.ApplyModifiedPropertiesWithoutUndo();
            return lever;
        }

        // ================================================================== Construção

        static Transform Group(string name, Transform parent)
        {
            var t = new GameObject(name).transform;
            t.SetParent(parent, false);
            return t;
        }

        /// <summary>
        /// Bloco sólido estático feito de tiles 1x1 (com frestas escuras entre eles, como uma grade).
        /// A colisão é um único BoxCollider, para o personagem não "tropeçar" nas emendas.
        /// </summary>
        static GameObject Solid(string name, Vector3 min, Vector3 max, Transform parent, bool wall = false)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = (min + max) * 0.5f;
            var collider = go.AddComponent<BoxCollider>();
            Vector3 size = max - min;
            collider.size = size;

            int nx = Mathf.Max(1, Mathf.RoundToInt(size.x));
            int nz = Mathf.Max(1, Mathf.RoundToInt(size.z));
            float cx = size.x / nx, cz = size.z / nz;
            const float gap = 0.05f;

            var matA = Mat(wall ? "ParedeA" : "TileA", wall ? WallA : TileA);
            var matB = Mat(wall ? "ParedeB" : "TileB", wall ? WallB : TileB);

            for (int ix = 0; ix < nx; ix++)
            {
                for (int iz = 0; iz < nz; iz++)
                {
                    var tile = GameObject.CreatePrimitive(PrimitiveType.Cube);
                    Object.DestroyImmediate(tile.GetComponent<Collider>());
                    tile.name = $"Tile_{ix}_{iz}";
                    tile.transform.SetParent(go.transform, false);
                    tile.transform.localPosition = new Vector3(-size.x * 0.5f + cx * (ix + 0.5f), 0f, -size.z * 0.5f + cz * (iz + 0.5f));
                    tile.transform.localScale = new Vector3(cx - gap, size.y, cz - gap);
                    tile.GetComponent<Renderer>().sharedMaterial = (ix + iz) % 2 == 0 ? matA : matB;
                    tile.isStatic = true;
                }
            }
            go.isStatic = true;
            return go;
        }

        /// <summary>Cubo simples (com colisor) definido pelos cantos mínimo e máximo no mundo.</summary>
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

        /// <summary>Faixa neon (sem colisor) entre dois pontos alinhados a um eixo.</summary>
        static GameObject Strip(string name, Vector3 a, Vector3 b, Material material, Transform parent, float thickness = 0.09f)
        {
            var go = Primitive(PrimitiveType.Cube, name, parent, material);
            Vector3 d = b - a;
            go.transform.position = (a + b) * 0.5f;
            go.transform.localScale = new Vector3(
                Mathf.Max(Mathf.Abs(d.x), thickness),
                Mathf.Max(Mathf.Abs(d.y), thickness),
                Mathf.Max(Mathf.Abs(d.z), thickness));
            return go;
        }

        /// <summary>Faixa neon em coordenadas locais de um objeto escalado (ex.: borda de plataforma).</summary>
        static void LocalStrip(string name, Transform parent, Vector3 a, Vector3 b, Material material, float thickness = 0.08f)
        {
            var go = Primitive(PrimitiveType.Cube, name, parent, material);
            Vector3 s = parent.lossyScale;
            Vector3 d = b - a;
            go.transform.localPosition = (a + b) * 0.5f;
            go.transform.localScale = new Vector3(
                Mathf.Max(Mathf.Abs(d.x), thickness / s.x),
                Mathf.Max(Mathf.Abs(d.y), thickness / s.y),
                Mathf.Max(Mathf.Abs(d.z), thickness / s.z));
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

        static Light PointLight(string name, Transform parent, Vector3 localPos, Color color, float range, float intensity)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            var light = go.AddComponent<Light>();
            light.type = LightType.Point;
            light.color = color;
            light.range = range;
            light.intensity = intensity;
            light.shadows = LightShadows.None;
            return light;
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

        // ================================================================== Materiais

        /// <summary>Material neon: cor base + emissão HDR (o bloom faz brilhar).</summary>
        static Material Neon(string key, Color color, float intensity = 2.5f) =>
            Mat("Neon_" + key, color * 0.6f, color * intensity, 0.5f);

        static Material Mat(string name, Color color, Color emission = default, float smoothness = 0.15f)
        {
            if (materials.TryGetValue(name, out var cached)) return cached;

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
            if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
            if (mat.HasProperty("_Glossiness")) mat.SetFloat("_Glossiness", smoothness);

            if (emission.maxColorComponent > 0f)
            {
                mat.EnableKeyword("_EMISSION");
                mat.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
                mat.SetColor("_EmissionColor", emission);
            }
            else
            {
                mat.DisableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", Color.black);
            }

            EditorUtility.SetDirty(mat);
            materials[name] = mat;
            return mat;
        }

        static Material ParticleMaterial()
        {
            const string path = MaterialFolder + "/Particula.mat";
            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(Shader.Find("Sprites/Default"));
                AssetDatabase.CreateAsset(mat, path);
            }
            mat.mainTexture = SoftCircleTexture();
            EditorUtility.SetDirty(mat);
            return mat;
        }

        /// <summary>Gera (uma vez) uma textura de círculo suave para as partículas.</summary>
        static Texture2D SoftCircleTexture()
        {
            const string path = TextureFolder + "/CirculoSuave.png";
            var existing = AssetDatabase.LoadAssetAtPath<Texture2D>(path);
            if (existing != null) return existing;

            const int size = 64;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false);
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float dx = (x + 0.5f) / size * 2f - 1f;
                    float dy = (y + 0.5f) / size * 2f - 1f;
                    float a = Mathf.Clamp01(1f - Mathf.Sqrt(dx * dx + dy * dy));
                    a = a * a * (3f - 2f * a);
                    tex.SetPixel(x, y, new Color(1f, 1f, 1f, a));
                }
            }
            File.WriteAllBytes(path, tex.EncodeToPNG());
            Object.DestroyImmediate(tex);

            AssetDatabase.ImportAsset(path);
            if (AssetImporter.GetAtPath(path) is TextureImporter importer)
            {
                importer.alphaIsTransparency = true;
                importer.wrapMode = TextureWrapMode.Clamp;
                importer.SaveAndReimport();
            }
            return AssetDatabase.LoadAssetAtPath<Texture2D>(path);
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

        // ================================================================== Utilitários

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = Path.GetDirectoryName(path)?.Replace('\\', '/');
            if (!string.IsNullOrEmpty(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, Path.GetFileName(path));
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
