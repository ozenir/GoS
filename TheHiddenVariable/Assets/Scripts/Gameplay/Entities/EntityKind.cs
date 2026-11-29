using System;
using System.Collections.Generic;

namespace HiddenVariable.Gameplay
{
    /// <summary>Tipos de entidade. O id em texto é o usado no JSON das fases.</summary>
    public enum EntityKind
    {
        Player,
        // Peças (quantidades)
        UnknownCore,   // Núcleo desconhecido — incógnita (azul)
        Unit,          // Unidade — quantidade conhecida ± (laranja)
        Group,         // Estrutura formada por agrupamento (vários segmentos)
        Block,         // Bloco neutro empurrável (sem valor)
        // Itens de inventário
        Fragment,
        Key,
        Artifact,
        // Mecanismos
        Balance,       // Equilibrador (balança)
        Grouper,       // Agrupador (violeta)
        Portal,        // Portal de transformação (verde)
        Multiplier,    // Multiplicador (engrenagem dourada)
        Divider,       // Divisor
        Gate,          // Porta
        ValueLock,     // Mecanismo final: recebe o valor descoberto
        PressurePlate, // Placa de pressão
    }

    public enum InventoryCategory { None, Cores, Units, Fragments, Keys, Artifacts }

    public static class EntityKinds
    {
        private static readonly Dictionary<string, EntityKind> ById = new Dictionary<string, EntityKind>(StringComparer.OrdinalIgnoreCase)
        {
            { "player", EntityKind.Player },
            { "unknown_core", EntityKind.UnknownCore },
            { "unit", EntityKind.Unit },
            { "group", EntityKind.Group },
            { "block", EntityKind.Block },
            { "fragment", EntityKind.Fragment },
            { "key", EntityKind.Key },
            { "artifact", EntityKind.Artifact },
            { "balance", EntityKind.Balance },
            { "grouper", EntityKind.Grouper },
            { "portal", EntityKind.Portal },
            { "multiplier", EntityKind.Multiplier },
            { "divider", EntityKind.Divider },
            { "gate", EntityKind.Gate },
            { "value_lock", EntityKind.ValueLock },
            { "plate", EntityKind.PressurePlate },
        };

        public static bool TryParse(string id, out EntityKind kind) => ById.TryGetValue(id ?? string.Empty, out kind);

        public static string ToId(EntityKind kind)
        {
            foreach (var kv in ById) if (kv.Value == kind) return kv.Key;
            return kind.ToString();
        }

        public static IEnumerable<string> AllIds => ById.Keys;

        public static bool IsPiece(EntityKind k) =>
            k == EntityKind.UnknownCore || k == EntityKind.Unit || k == EntityKind.Group || k == EntityKind.Block;

        public static bool IsAlgebraic(EntityKind k) => k == EntityKind.UnknownCore || k == EntityKind.Unit || k == EntityKind.Group;

        public static bool IsItem(EntityKind k) => k == EntityKind.Fragment || k == EntityKind.Key || k == EntityKind.Artifact;

        public static bool IsMechanism(EntityKind k) =>
            k == EntityKind.Balance || k == EntityKind.Grouper || k == EntityKind.Portal || k == EntityKind.Multiplier ||
            k == EntityKind.Divider || k == EntityKind.Gate || k == EntityKind.ValueLock || k == EntityKind.PressurePlate;

        /// <summary>Padrões físicos de cada tipo (podem ser sobrescritos por entidade).</summary>
        public static EntityFlags DefaultFlags(EntityKind k)
        {
            switch (k)
            {
                case EntityKind.Player: return EntityFlags.Solid;
                case EntityKind.UnknownCore:
                case EntityKind.Unit:
                case EntityKind.Group:
                    return EntityFlags.Solid | EntityFlags.Pushable | EntityFlags.Pickable | EntityFlags.Draggable;
                case EntityKind.Block: return EntityFlags.Solid | EntityFlags.Pushable;
                case EntityKind.Fragment:
                case EntityKind.Key:
                case EntityKind.Artifact:
                    return EntityFlags.Pickable | EntityFlags.AutoPickup;
                case EntityKind.Portal:
                case EntityKind.PressurePlate:
                    return EntityFlags.None; // atravessáveis
                default: return EntityFlags.Solid; // mecanismos: consoles sólidos
            }
        }

        public static InventoryCategory CategoryOf(EntityKind k)
        {
            switch (k)
            {
                case EntityKind.UnknownCore: return InventoryCategory.Cores;
                case EntityKind.Group: return InventoryCategory.Cores;
                case EntityKind.Unit: return InventoryCategory.Units;
                case EntityKind.Fragment: return InventoryCategory.Fragments;
                case EntityKind.Key: return InventoryCategory.Keys;
                case EntityKind.Artifact: return InventoryCategory.Artifacts;
                default: return InventoryCategory.None;
            }
        }
    }

    [Flags]
    public enum EntityFlags
    {
        None = 0,
        Solid = 1 << 0,      // ocupa a célula (bloqueia movimento)
        Pushable = 1 << 1,   // pode ser empurrada pelo jogador
        Pickable = 1 << 2,   // pode ir para o inventário
        Draggable = 1 << 3,  // pode ser arrastada com o mouse
        AutoPickup = 1 << 4, // coletada ao passar por cima
        Locked = 1 << 5,     // presa a um mecanismo (ex.: balança selada)
    }
}
