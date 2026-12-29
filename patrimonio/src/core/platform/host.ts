/** Como este app conversa com o servidor. No celular: pelo endereço que a pessoa informa, com a chave no cofre do sistema. */
export const host = {
  kind: 'app' as 'app' | 'web',
  /** O app foi aberto no endereço do próprio servidor: a conta é a porta de entrada. */
  hosted: false as boolean,
  origin: '',
};
export type EmailLink = { kind: 'redefinir' | 'confirmar-email'; code: string };
export const emailLink = (): EmailLink | null => null;
/** O roteador repõe o endereço original ao abrir: limpa de novo depois dele. */
export const hideLink = (): void => {};
export const leaveLink = (): void => {};
/** O navegador foi fechado desde a última vez? Só interessa a quem não marcou "Manter conectado". */
export const sameVisit = (): boolean => true;
export const markVisit = (): void => {};
