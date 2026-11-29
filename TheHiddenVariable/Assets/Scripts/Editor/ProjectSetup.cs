using System.Collections.Generic;
using System.IO;
using System.Linq;
using HiddenVariable.Gameplay;
using HiddenVariable.Runtime;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;
using UnityEngine.UIElements;
#if HV_URP
using UnityEngine.Rendering.Universal;
#endif

namespace HiddenVariable.EditorTools
{
    /// <summary>
    /// Configuração automática do projeto — rode UMA vez depois de abrir o projeto na Unity:
    /// Tools ▸ The Hidden Variable ▸ Configurar Projeto.
    /// Cria (sem sobrescrever o que já existe): pipeline URP, materiais base, UI Toolkit,
    /// VisualTheme, catálogo de fases a partir dos JSON, GameConfig, cenas e Build Settings.
    /// Seguro rodar de novo a qualquer momento (idempotente).
    /// </summary>
    public static class ProjectSetup
    {
        public const string Menu = "Tools/The Hidden Variable/";

        private const string MaterialsDir = "Assets/Art/Materials";
        private const string SettingsDir = "Assets/Settings";
        private const string UiDir = "Assets/Settings/UI";
        private const string ConfigDir = "Assets/Settings/Resources/HiddenVariable";
        private const string LevelsDir = "Assets/Data/Levels";
        private const string LevelAssetsDir = "Assets/Data/Levels/Definitions";
        private const string WorldsDir = "Assets/Data/Worlds";
        private const string ScenesDir = "Assets/Scenes";

        private static readonly Dictionary<string, string> WorldNames = new Dictionary<string, string>
        {
            { "world01", "The Beginning" }, { "world02", "The Assembly" }, { "world03", "The Balance" },
            { "world04", "The Machine" }, { "world05", "The Hidden Variable" },
        };

        [MenuItem(Menu + "Configurar Projeto (Setup)", priority = 0)]
        public static void Run()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            var log = new List<string>();
            try
            {
                AssetDatabase.StartAssetEditing();
                foreach (var d in new[] { MaterialsDir, UiDir, ConfigDir, LevelAssetsDir, WorldsDir, ScenesDir, "Assets/Audio" }) EnsureFolder(d);
            }
            finally { AssetDatabase.StopAssetEditing(); }

            SetupRenderPipeline(log);
            var lit = CreateMaterial(MaterialsDir + "/M_Lit.mat", emissive: false, log);
            var emissive = CreateMaterial(MaterialsDir + "/M_Emissive.mat", emissive: true, log);
            var panel = SetupPanelSettings(log);
            var theme = LoadOrCreate<VisualTheme>(SettingsDir + "/VisualTheme.asset", log);
            theme.litMaterial = lit;
            theme.emissiveMaterial = emissive;
            EditorUtility.SetDirty(theme);
            var audio = LoadOrCreate<AudioLibrary>("Assets/Audio/AudioLibrary.asset", log);
            var catalog = ImportLevels(log);

            var config = LoadOrCreate<GameConfig>(ConfigDir + "/GameConfig.asset", log);
            config.theme = theme;
            config.catalog = catalog;
            config.panelSettings = panel;
            config.styleSheet = AssetDatabase.LoadAssetAtPath<StyleSheet>(UiDir + "/HiddenVariable.uss");
            config.audio = audio;
            EditorUtility.SetDirty(config);
            AssetDatabase.SaveAssets();

            CreateScenes(force: false, log);
            PlayerSettings.productName = "The Hidden Variable";
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            string summary = "The Hidden Variable — Setup concluído:\n• " + string.Join("\n• ", log);
            Debug.Log(summary);
            EditorUtility.DisplayDialog("The Hidden Variable", "Setup concluído!\n\nAbra Assets/Scenes/MainMenu e aperte Play.\n(Detalhes no Console.)", "OK");
            if (File.Exists(ScenesDir + "/MainMenu.unity")) EditorSceneManager.OpenScene(ScenesDir + "/MainMenu.unity");
        }

        [MenuItem(Menu + "Reimportar Fases (JSON → Catálogo)", priority = 20)]
        public static void ReimportLevelsMenu()
        {
            var log = new List<string>();
            var catalog = ImportLevels(log);
            var config = AssetDatabase.LoadAssetAtPath<GameConfig>(ConfigDir + "/GameConfig.asset");
            if (config != null) { config.catalog = catalog; EditorUtility.SetDirty(config); }
            AssetDatabase.SaveAssets();
            Debug.Log("Fases importadas:\n• " + string.Join("\n• ", log));
        }

        [MenuItem(Menu + "Validar Todas as Fases", priority = 21)]
        public static void ValidateAll()
        {
            int ok = 0, bad = 0;
            foreach (var path in Directory.GetFiles(LevelsDir, "*.json"))
            {
                try
                {
                    var data = LevelJson.FromJson(File.ReadAllText(path));
                    var report = LevelValidator.Validate(data);
                    if (report.IsValid) { ok++; if (report.Warnings.Count > 0) Debug.LogWarning(Path.GetFileName(path) + "\n" + report); }
                    else { bad++; Debug.LogError(Path.GetFileName(path) + "\n" + report); }

                    // Verifica também a solução de referência.
                    if (report.IsValid && data.solution != null && data.solution.Length > 0)
                    {
                        var session = new GameSession(data);
                        var failures = SolutionScript.Run(session, data.solution);
                        if (failures.Count > 0 || !session.IsCompleted)
                        {
                            bad++;
                            Debug.LogError(Path.GetFileName(path) + ": a solução de referência não conclui a fase.\n" + string.Join("\n", failures) + "\n" + session.World.Dump());
                        }
                    }
                }
                catch (System.Exception ex) { bad++; Debug.LogError(Path.GetFileName(path) + ": " + ex.Message); }
            }
            Debug.Log("Validação de fases: " + ok + " válidas, " + bad + " com problemas.");
        }

        [MenuItem(Menu + "Recriar Cenas", priority = 40)]
        public static void RecreateScenes()
        {
            if (!EditorUtility.DisplayDialog("Recriar cenas", "Isso sobrescreve MainMenu, LevelSelect e Gameplay em Assets/Scenes. Continuar?", "Recriar", "Cancelar")) return;
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            var log = new List<string>();
            CreateScenes(force: true, log);
            Debug.Log(string.Join("\n", log));
        }

        [MenuItem(Menu + "Apagar Progresso Salvo", priority = 60)]
        public static void DeleteProgress()
        {
            var storage = new JsonFileProgressStorage();
            if (!EditorUtility.DisplayDialog("Apagar progresso", "Apagar " + storage.FilePath + "?", "Apagar", "Cancelar")) return;
            storage.Delete();
            Debug.Log("Progresso apagado.");
        }

        // ---------------- Etapas ----------------

        private static void SetupRenderPipeline(List<string> log)
        {
#if HV_URP
            if (GraphicsSettings.defaultRenderPipeline != null) { log.Add("URP já configurado (" + GraphicsSettings.defaultRenderPipeline.name + ")."); return; }
            string rendererPath = SettingsDir + "/URP_Renderer.asset";
            string pipelinePath = SettingsDir + "/URP_PipelineAsset.asset";
            var rendererData = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(rendererPath);
            if (rendererData == null)
            {
                rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(rendererData, rendererPath);
            }
            var pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(pipelinePath);
            if (pipeline == null)
            {
                pipeline = UniversalRenderPipelineAsset.Create(rendererData);
                AssetDatabase.CreateAsset(pipeline, pipelinePath);
            }
            GraphicsSettings.defaultRenderPipeline = pipeline;
            int current = QualitySettings.GetQualityLevel();
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = pipeline;
            }
            QualitySettings.SetQualityLevel(current, false);
            log.Add("URP criado e atribuído (Graphics + Quality).");
#else
            log.Add("AVISO: pacote URP não encontrado — usando o pipeline padrão. Instale 'Universal RP' no Package Manager e rode o Setup de novo.");
#endif
        }

        private static Material CreateMaterial(string path, bool emissive, List<string> log)
        {
            var m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m != null) return m;
            var shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null) shader = Shader.Find("Standard");
            m = new Material(shader);
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.35f);
            if (emissive)
            {
                m.EnableKeyword("_EMISSION");
                m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
                if (m.HasProperty("_EmissionColor")) m.SetColor("_EmissionColor", Color.white);
            }
            AssetDatabase.CreateAsset(m, path);
            log.Add("Material criado: " + path);
            return m;
        }

        private static PanelSettings SetupPanelSettings(List<string> log)
        {
            string path = UiDir + "/PanelSettings.asset";
            var ps = AssetDatabase.LoadAssetAtPath<PanelSettings>(path);
            if (ps == null)
            {
                ps = ScriptableObject.CreateInstance<PanelSettings>();
                AssetDatabase.CreateAsset(ps, path);
                log.Add("PanelSettings criado.");
            }
            var theme = AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>(UiDir + "/HiddenVariableTheme.tss");
            if (theme == null) log.Add("AVISO: tema TSS não encontrado em " + UiDir);
            ps.themeStyleSheet = theme;
            ps.scaleMode = PanelScaleMode.ScaleWithScreenSize;
            ps.referenceResolution = new Vector2Int(1920, 1080);
            ps.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight;
            ps.match = 0.5f;
            EditorUtility.SetDirty(ps);
            return ps;
        }

        /// <summary>Cria/atualiza um LevelDefinition para cada JSON e monta o catálogo por mundo.</summary>
        public static LevelCatalog ImportLevels(List<string> log)
        {
            EnsureFolder(LevelAssetsDir);
            AssetDatabase.Refresh();
            var defs = new List<(LevelDefinition def, LevelData data)>();
            foreach (var path in Directory.GetFiles(LevelsDir, "*.json").Select(p => p.Replace('\\', '/')).OrderBy(p => p))
            {
                var text = AssetDatabase.LoadAssetAtPath<TextAsset>(path);
                if (text == null) { log.Add("AVISO: não foi possível carregar " + path); continue; }
                LevelData data;
                try { data = LevelJson.FromJson(text.text); }
                catch (System.Exception ex) { log.Add("ERRO em " + path + ": " + ex.Message); continue; }

                var report = LevelValidator.Validate(data);
                if (!report.IsValid) log.Add("ERRO: " + path + " é inválida:\n" + report);

                string assetPath = LevelAssetsDir + "/" + data.levelId + ".asset";
                var def = LoadOrCreate<LevelDefinition>(assetPath, null);
                def.json = text;
                def.data = data;
                EditorUtility.SetDirty(def);
                defs.Add((def, data));
            }

            var catalog = LoadOrCreate<LevelCatalog>(WorldsDir + "/LevelCatalog.asset", log);
            catalog.worlds = defs
                .GroupBy(d => d.data.worldId)
                .OrderBy(g => g.Key)
                .Select(g => new LevelCatalog.WorldEntry
                {
                    worldId = g.Key,
                    displayName = WorldNames.TryGetValue(g.Key, out var n) ? n : g.Key,
                    levels = g.OrderBy(d => d.data.order).Select(d => d.def).ToList(),
                })
                .ToList();
            EditorUtility.SetDirty(catalog);
            log.Add("Catálogo: " + defs.Count + " fase(s) em " + catalog.worlds.Count + " mundo(s).");
            return catalog;
        }

        private static void CreateScenes(bool force, List<string> log)
        {
            CreateScene(SceneFlow.MainMenu, force, log, root => root.AddComponent<MainMenuScreen>());
            CreateScene(SceneFlow.LevelSelect, force, log, root => root.AddComponent<LevelSelectScreen>());
            CreateScene(SceneFlow.Gameplay, force, log, root =>
            {
                root.AddComponent<GameplayController>();
                SetupGameplayLighting();
            });

            EditorBuildSettings.scenes = new[] { SceneFlow.MainMenu, SceneFlow.LevelSelect, SceneFlow.Gameplay }
                .Select(n => new EditorBuildSettingsScene(ScenesDir + "/" + n + ".unity", true)).ToArray();
            log.Add("Build Settings: MainMenu, LevelSelect, Gameplay.");
        }

        private static void CreateScene(string name, bool force, List<string> log, System.Action<GameObject> populate)
        {
            string path = ScenesDir + "/" + name + ".unity";
            if (File.Exists(path) && !force) { log.Add("Cena já existe (mantida): " + path); return; }
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
            var root = new GameObject(name);
            populate(root);
            EditorSceneManager.SaveScene(scene, path);
            log.Add("Cena criada: " + path);
        }

        private static void SetupGameplayLighting()
        {
            foreach (var go in SceneManager.GetActiveScene().GetRootGameObjects())
            {
                var light = go.GetComponent<Light>();
                if (light != null && light.type == LightType.Directional)
                {
                    light.intensity = 1.1f;
                    light.color = new Color(0.86f, 0.9f, 1f);
                    light.shadows = LightShadows.Soft;
                    go.transform.rotation = Quaternion.Euler(55f, -35f, 0f);
                }
            }
            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.22f, 0.24f, 0.36f);

#if HV_URP
            // Pós-processamento: bloom suave para o brilho dos objetos ativos (GDD 2.2: "brilho localizado").
            string profilePath = SettingsDir + "/GameplayVolumeProfile.asset";
            var profile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(profilePath);
            if (profile == null)
            {
                profile = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(profile, profilePath);
                var bloom = profile.Add<Bloom>(true);
                bloom.intensity.Override(0.9f);
                bloom.threshold.Override(0.95f);
                bloom.scatter.Override(0.6f);
                AssetDatabase.AddObjectToAsset(bloom, profile);
                var tone = profile.Add<Tonemapping>(true);
                tone.mode.Override(TonemappingMode.ACES);
                AssetDatabase.AddObjectToAsset(tone, profile);
                var vignette = profile.Add<Vignette>(true);
                vignette.intensity.Override(0.25f);
                AssetDatabase.AddObjectToAsset(vignette, profile);
                EditorUtility.SetDirty(profile);
                AssetDatabase.SaveAssets();
            }
            var volumeGo = new GameObject("Global Volume");
            var volume = volumeGo.AddComponent<Volume>();
            volume.isGlobal = true;
            volume.sharedProfile = profile;

            var cam = Camera.main;
            if (cam != null)
            {
                var data = cam.GetComponent<UniversalAdditionalCameraData>();
                if (data == null) data = cam.gameObject.AddComponent<UniversalAdditionalCameraData>();
                data.renderPostProcessing = true;
            }
#endif
        }

        // ---------------- Utilitários ----------------

        public static void EnsureFolder(string path)
        {
            path = path.Replace('\\', '/').TrimEnd('/');
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = Path.GetDirectoryName(path)?.Replace('\\', '/');
            if (!string.IsNullOrEmpty(parent) && !AssetDatabase.IsValidFolder(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, Path.GetFileName(path));
        }

        public static T LoadOrCreate<T>(string path, List<string> log) where T : ScriptableObject
        {
            var asset = AssetDatabase.LoadAssetAtPath<T>(path);
            if (asset != null) return asset;
            EnsureFolder(Path.GetDirectoryName(path));
            asset = ScriptableObject.CreateInstance<T>();
            AssetDatabase.CreateAsset(asset, path);
            log?.Add(typeof(T).Name + " criado: " + path);
            return asset;
        }
    }
}
