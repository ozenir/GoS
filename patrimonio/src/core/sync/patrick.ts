import type { AssistantAnswer, DateISO, FinanceData } from '../types';
import { answerLocally } from '../domain/assistant';
import type { Exchange } from '../domain/patrick/context';
import { converse, isOrder, orderAnswer, type Remote, wantsConversation } from '../domain/patrick/converse';
import { useFinance } from '../store/finance';
import { ServerError } from './api';
import { authed } from './client';
import { refreshTreasury } from './market';

/** Uma resposta da IA leva alguns segundos; a primeira ainda espera o modelo abrir. */
const PATIENCE = 90_000;

let ready = false;
/** Pergunta se o servidor tem IA e já a acorda. Sem conta, sem internet ou em um servidor antigo, o Patrick segue com as respostas prontas. */
export async function wakePatrick(): Promise<boolean> {
  ready = false;
  void refreshTreasury();
  if (useFinance.getState().link) {
    try { ready = (await authed<{ ia?: boolean }>('/v1/patrick/acordar', {})).ia === true; } catch { /* fica sem */ }
  }
  return ready;
}

const remote: Remote = {
  plan: (b) => authed('/v1/patrick/plano', b, PATIENCE),
  reply: (b) => authed('/v1/patrick/resposta', b, PATIENCE),
};

/** `tapped`: a pergunta veio de uma sugestão, que tem resposta pronta. */
export async function askPatrick(question: string, data: FinanceData, today: DateISO, history: readonly Exchange[] = [], tapped = false): Promise<AssistantAnswer> {
  if (isOrder(question)) return orderAnswer(data, today);
  const local = answerLocally(question, data, today, history.map((h) => h.question));
  if (!ready || !useFinance.getState().link || (tapped && !local.unsure) || !wantsConversation(question, local, history)) return local;
  try {
    const answer = await converse(question, data, today, history, remote);
    if (answer) return answer;
  } catch (e) { /* desligou, está ocupada ou o PC caiu */
    if (e instanceof ServerError && e.code === 'ia-pausada') return { ...local, note: [e.message, local.note].filter(Boolean).join(' ') };
  }
  return local.unsure ? local : { ...local, note: ['A IA não conseguiu responder agora. Esta é a resposta pronta mais próxima.', local.note].filter(Boolean).join(' ') };
}
