/** Regra da senha. Sem dependências: o app usa este mesmo arquivo para avisar enquanto a pessoa digita. */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** O que mais aparece em senhas vazadas. Trechos daqui não contam para o tamanho. */
const COMMON = [
  'patrimonio', 'password', 'passw0rd', 'corinthians', 'palmeiras', 'flamengo', 'saopaulo', 'brasil', 'senha', 'mudar', 'admin', 'administrador', 'usuario', 'teste', 'login', 'acesso', 'segredo', 'welcome', 'letmein',
  'iloveyou', 'teamo', 'amor', 'deus', 'jesus', 'cristo', 'familia', 'princesa', 'dragon', 'monkey', 'football', 'baseball', 'superman', 'batman', 'qwerty', 'qwertyuiop', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm', '1q2w3e4r', 'q1w2e3', 'abc',
].sort((a, b) => b.length - a.length);
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
const LINES = ['01234567890', '09876543210', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** Quantos caracteres sobram depois de tirar palavras comuns, sequências, repetições e dados da própria conta. */
function substance(password: string, own: readonly string[]): number {
  const clean = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let s = clean(password);
  const words = [...own.map(clean).filter((w) => w.length >= 3), ...COMMON];
  for (const w of words) s = s.replaceAll(w, '~');
  const plain = s.replace(/[013457@$!]/g, (ch) => LEET[ch]);
  for (const w of words) for (let i = plain.indexOf(w); i >= 0; i = plain.indexOf(w, i + w.length)) s = s.slice(0, i) + '~'.repeat(w.length) + s.slice(i + w.length);
  s = s.replace(/(.)\1{2,}/gu, '$1');
  for (const line of LINES) for (let n = line.length; n >= 4; n--) for (let i = 0; i + n <= line.length; i++) s = s.replaceAll(line.slice(i, i + n), '~');
  // Blocos repetidos ("gatogatogato") contam uma vez.
  s = s.replace(/(.{2,}?)\1+/gu, '$1');
  return new Set(s.replaceAll('~', '')).size;
}

/** Mensagem do problema, ou null quando a senha serve. Tamanho vale mais que símbolos: não há exigência de maiúscula ou número. */
export function passwordProblem(password: string, own: readonly string[] = []): string | null {
  const n = [...password].length;
  if (n < PASSWORD_MIN) return `Use pelo menos ${PASSWORD_MIN} caracteres.`;
  if (n > PASSWORD_MAX) return `Use no máximo ${PASSWORD_MAX} caracteres.`;
  if (substance(password, own) < 6) return 'Esta senha é fácil de adivinhar. Tente juntar algumas palavras sem relação entre si.';
  return null;
}
