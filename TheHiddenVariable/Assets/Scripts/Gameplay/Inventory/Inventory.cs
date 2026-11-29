using System.Collections.Generic;
using System.Linq;
using HiddenVariable.Algebra;

namespace HiddenVariable.Gameplay
{
    /// <summary>
    /// Inventário com número limitado de espaços (padrão do GDD: 8).
    /// Cada espaço guarda UMA entidade (uma estrutura agrupada ocupa só um espaço — incentivo a agrupar).
    /// As peças guardadas mantêm identidade, valor e relação com a variável.
    /// </summary>
    public sealed class Inventory
    {
        private readonly Entity[] _slots;

        public Inventory(int capacity) { _slots = new Entity[capacity < 1 ? 1 : capacity]; }

        public int Capacity => _slots.Length;
        public Entity this[int slot] => slot >= 0 && slot < _slots.Length ? _slots[slot] : null;
        public int UsedSlots => _slots.Count(s => s != null);
        public bool IsFull => UsedSlots >= Capacity;
        public IEnumerable<Entity> Items => _slots.Where(s => s != null);

        public int FirstFreeSlot()
        {
            for (int i = 0; i < _slots.Length; i++) if (_slots[i] == null) return i;
            return -1;
        }

        public bool TryAdd(Entity e, out int slot)
        {
            slot = FirstFreeSlot();
            if (slot < 0) return false;
            _slots[slot] = e;
            return true;
        }

        public Entity Take(int slot)
        {
            var e = this[slot];
            if (e != null) _slots[slot] = null;
            return e;
        }

        public void Put(int slot, Entity e) { if (slot >= 0 && slot < _slots.Length) _slots[slot] = e; }

        public int FindSlot(System.Func<Entity, bool> predicate)
        {
            for (int i = 0; i < _slots.Length; i++) if (_slots[i] != null && predicate(_slots[i])) return i;
            return -1;
        }

        /// <summary>
        /// Prévia de combinações possíveis (o inventário "reconhece" termos semelhantes),
        /// mas NÃO executa nada sozinho: o jogador decide (GDD 6.1).
        /// </summary>
        public List<CombinationPreview> GetCombinationPreviews()
        {
            var result = new List<CombinationPreview>();
            for (int a = 0; a < _slots.Length; a++)
            for (int b = a + 1; b < _slots.Length; b++)
            {
                var ea = _slots[a]; var eb = _slots[b];
                if (ea?.Value == null || eb?.Value == null) continue;
                if (TermRules.CanGroup(new[] { ea.Value, eb.Value }, out var grouped))
                    result.Add(new CombinationPreview(a, b, grouped));
            }
            return result;
        }

        public Inventory Clone()
        {
            var inv = new Inventory(_slots.Length);
            for (int i = 0; i < _slots.Length; i++) inv._slots[i] = _slots[i]?.Clone();
            return inv;
        }
    }

    public readonly struct CombinationPreview
    {
        public readonly int SlotA;
        public readonly int SlotB;
        public readonly Polynomial Result;
        public CombinationPreview(int a, int b, Polynomial result) { SlotA = a; SlotB = b; Result = result; }
    }
}
