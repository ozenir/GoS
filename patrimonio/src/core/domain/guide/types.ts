/** Uma dúvida que o Patrick sabe explicar. */
export interface Topic {
  id: string;
  /** Pergunta como aparece nas sugestões. */
  q: string;
  /** Outros jeitos de perguntar a mesma coisa. Acento, plural e conjugação não importam. */
  also: string[];
  /** **Negrito** é permitido. */
  text: string;
  /** Passo a passo. Em negrito, o nome exato do botão ou da tela. */
  steps?: string[];
  href?: string;
  /** Dúvidas que costumam vir em seguida. */
  see?: string[];
  /** Depende de lei ou de norma, que muda com o tempo. */
  law?: boolean;
}
