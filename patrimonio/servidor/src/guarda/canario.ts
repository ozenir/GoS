import { randomBytes } from 'node:crypto';

/**
 * DECEPTION, o código secreto. O código deste projeto é público, e uma isca escrita aqui seria reconhecida: por isso ela é sorteada a cada
 * abertura do servidor. Fica nas instruções da IA e não abre nada. Se aparecer em uma resposta, as instruções vazaram, e a resposta não sai.
 */
export const CANARY = `PTR-${randomBytes(8).toString('hex').toUpperCase()}`;
