using System.Collections.Generic;

namespace HiddenVariable.Runtime
{
    /// <summary>
    /// Textos da interface (pt-BR). Centralizados para facilitar tradução futura
    /// (pode ser trocado pelo pacote Localization da Unity sem mudar quem chama).
    /// Regra do GDD: mensagens descrevem consequências, nunca parecem exercício escolar.
    /// </summary>
    public static class Strings
    {
        private static readonly Dictionary<string, string> PtBr = new Dictionary<string, string>
        {
            // Mensagens da simulação (FeedbackMessage.Key)
            { "inventory.full", "Não há mais espaço para carregar." },
            { "balance.needs_both_sides", "O equilibrador precisa receber os dois conjuntos." },
            { "balance.not_sealed", "Equilibre e ative o equilibrador primeiro." },
            { "grouper.empty", "A máquina não encontrou nada para unir." },
            { "grouper.nothing_to_split", "Esta peça já é a menor parte possível." },
            { "divider.empty", "A entrada está vazia." },
            { "multiplier.empty", "A entrada está vazia." },
            { "gate.locked", "A porta não reage." },
            { "value_lock.not_discovered", "O mecanismo não reconhece um valor que ainda não foi descoberto." },

            // Rejeições (RejectionReason)
            { "reject.BreaksEquivalence", "O mecanismo trava: a relação entre os lados deixaria de valer." },
            { "reject.NotDivisibleIntoWholeParts", "A máquina vibra, instável: não dá para repartir igualmente." },
            { "reject.IncompatibleTerms", "As peças não se encaixam: elas não representam a mesma coisa." },
            { "reject.InsufficientResources", "Não há recursos suficientes para isso." },
            { "reject.NotAllowedInThisLevel", "Este mecanismo não faz isso aqui." },
            { "reject.InvalidOperand", "O mecanismo não aceita essa quantidade." },
            { "reject.DivisionByZero", "O mecanismo não aceita essa quantidade." },
            { "reject.MultiplicationByZero", "O mecanismo não aceita essa quantidade." },
            { "reject.seal", "A plataforma inclina: os dois lados ainda não se equilibram." },

            // Interface
            { "ui.play", "Jogar" },
            { "ui.continue", "Continuar" },
            { "ui.levels", "Câmaras" },
            { "ui.quit", "Sair" },
            { "ui.back", "Voltar" },
            { "ui.undo", "Desfazer (Z)" },
            { "ui.restart", "Reiniciar (R)" },
            { "ui.hint", "Dica (H)" },
            { "ui.menu", "Menu (Esc)" },
            { "ui.resume", "Voltar ao jogo" },
            { "ui.main_menu", "Menu principal" },
            { "ui.next", "Próxima câmara" },
            { "ui.replay", "Jogar de novo" },
            { "ui.complete", "Câmara aberta" },
            { "ui.inventory", "Inventário" },
            { "ui.balance.title", "Equilibrador" },
            { "ui.balance.remove_both", "Retirar dos dois pratos" },
            { "ui.balance.divide_both", "Repartir os dois pratos" },
            { "ui.balance.remove_left", "Retirar só do prato esquerdo" },
            { "ui.balance.remove_right", "Retirar só do prato direito" },
            { "ui.balance.cores", "Núcleos" },
            { "ui.balance.units", "Unidades" },
            { "ui.balance.parts", "Partes" },
            { "ui.value.title", "Inserir energia" },
            { "ui.value.confirm", "Confirmar" },
            { "ui.close", "Fechar" },
            { "ui.combine", "Unir selecionado com…" },
            { "ui.locked", "Bloqueada" },
            { "ui.setup_missing", "Projeto ainda não configurado.\nNo menu da Unity: Tools ▸ The Hidden Variable ▸ Configurar Projeto." },
            { "eureka.title", "Eureka" },
        };

        public static string Get(string key, string fallback = null)
        {
            if (key != null && PtBr.TryGetValue(key, out var s)) return s;
            return string.IsNullOrEmpty(fallback) ? key : fallback;
        }
    }
}
