// A mesma regra que o servidor aplica: aqui ela só adianta o aviso, lá ela decide.
export { PASSWORD_MAX, PASSWORD_MIN, passwordProblem } from '../../../servidor/src/password';

export const userProblem = (v: string): string | null => (/^[a-z0-9][a-z0-9._-]{2,29}$/i.test(v.trim()) ? null : 'De 3 a 30 letras sem acento, números, ponto ou hífen.');
export const emailProblem = (v: string): string | null => (/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(v.trim()) ? null : 'Confira o e-mail.');
