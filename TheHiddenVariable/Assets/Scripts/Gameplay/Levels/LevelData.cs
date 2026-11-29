using System;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Formato de dados de uma fase (GDD 13.1). É o MESMO objeto usado:
    ///  - no JSON (intercâmbio/versionamento — Assets/Data/Levels/*.json);
    ///  - dentro do ScriptableObject LevelDefinition (autoria no Inspector);
    ///  - pelo Editor de Fases.
    /// Somente campos públicos simples e arrays, para ser compatível com o JsonUtility da Unity.
    /// Coordenadas: x → direita, y → para BAIXO (linha 0 do layout é o topo).
    /// </summary>
    [Serializable]
    public class LevelData
    {
        public int schemaVersion = 1;
        public string levelId = "world01_level01";
        public string name = "Nova fase";
        public string worldId = "world01";
        public int order = 1;
        /// <summary>Texto curto exibido na área A da interface (objetivo atual).</summary>
        public string objective = "";

        public BoardData board = new BoardData();
        public int inventorySlots = 8;

        /// <summary>Relação algébrica interna (documentação + validação de consistência). Ex.: "2x + 4 = 12".</summary>
        public string relation = "";
        public VariableValue[] hiddenValues = new VariableValue[0];

        /// <summary>Símbolos extras do layout → entidades (ex.: 'X' = núcleo x).</summary>
        public LegendEntry[] legend = new LegendEntry[0];
        /// <summary>Entidades com posição explícita (mecanismos multi-célula, peças com propriedades especiais).</summary>
        public EntityData[] entities = new EntityData[0];

        public GoalData[] goals = new GoalData[0];
        public RulesData rules = new RulesData();
        public HintData hints = new HintData();

        /// <summary>Movimentos-alvo para o fragmento de eficiência (0 = sem objetivo de eficiência).</summary>
        public int efficiencyMoves;
        /// <summary>Habilidades treinadas (ids de <see cref="SkillIds"/>), para o perfil de domínio.</summary>
        public string[] skills = new string[0];
        /// <summary>Solução de referência em passos de script (ver <see cref="SolutionScript"/>). Usada nos testes automáticos.</summary>
        public string[] solution = new string[0];
    }

    [Serializable]
    public class BoardData
    {
        public int width = 7;
        public int height = 7;
        /// <summary>
        /// Uma string por linha, de cima para baixo. '#' parede, '.' piso, ' ' ou '_' vazio,
        /// qualquer outro símbolo = piso + entidade definida na legenda (ou apenas um marcador visual
        /// quando há uma entidade explícita em "entities" naquela célula).
        /// </summary>
        public string[] rows = new string[0];
    }

    [Serializable]
    public class VariableValue
    {
        public string variable = "x";
        public string value = "0";
    }

    [Serializable]
    public class LegendEntry
    {
        public string symbol = "X";
        public EntityData entity = new EntityData();
    }

    [Serializable]
    public class CellRef
    {
        public int x;
        public int y;
        public CellRef() { }
        public CellRef(int x, int y) { this.x = x; this.y = y; }
        public GridPos ToGrid() => new GridPos(x, y);
    }

    /// <summary>Uma entidade. Os campos usados dependem do <see cref="type"/> (ver Documentation/LevelDesign.md).</summary>
    [Serializable]
    public class EntityData
    {
        public string type = "unit";
        public string tag = "";
        public int x;
        public int y;
        public string facing = "";

        // Peças
        public string variable = "";
        public string value = "";          // expressão: "1", "-1", "x", "2x+1"
        public CellRef[] cells = new CellRef[0]; // ocupação multi-célula (absoluta) — opcional

        // Mecanismos
        public CellRef[] leftPan = new CellRef[0];
        public CellRef[] rightPan = new CellRef[0];
        public string leftCounterweight = "";
        public string rightCounterweight = "";
        public CellRef[] zone = new CellRef[0];
        public CellRef[] inputs = new CellRef[0];
        public CellRef[] outputs = new CellRef[0];
        public int factor = 2;
        public string transform = "";
        public string condition = "";
        public bool startsOpen;

        public EntityData Clone() => (EntityData)MemberwiseClone();
    }

    [Serializable]
    public class GoalData
    {
        /// <summary>"open_gate" (target = tag), "reveal" (target = variável), "solve_lock" (target = tag), "reach" (x,y).</summary>
        public string type = "open_gate";
        public string target = "";
        public int x;
        public int y;
    }

    [Serializable]
    public class RulesData
    {
        /// <summary>Ids de <see cref="HiddenVariable.Algebra.OperationIds"/>. Vazio = tudo permitido.</summary>
        public string[] allowedOperations = new string[0];
        public bool allowDrag;
        public bool chainPush;
    }

    [Serializable]
    public class HintData
    {
        /// <summary>Até 4 níveis (GDD 9.1): observação, direcionamento, orientação, demonstração.</summary>
        public string[] steps = new string[0];
        /// <summary>Intervenção contextual do Sistema Eureka (3 erros seguidos na mesma situação).</summary>
        public string eureka = "";
        /// <summary>Id de uma animação de demonstração (nível 4), interpretada pela camada visual.</summary>
        public string demonstrationId = "";
    }
}
