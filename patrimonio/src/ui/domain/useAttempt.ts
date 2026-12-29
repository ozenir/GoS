import { useRef, useState } from 'react';

import { errorMessage } from '../components/Feedback';

/** Uma ação por vez: toques repetidos durante o envio não viram pedidos repetidos. */
export function useAttempt() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = async (f: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setError(null);
    setBusy(true);
    try { await f(); } catch (e) { setError(errorMessage(e)); }
    running.current = false;
    setBusy(false);
  };
  return { busy, error, attempt, setError };
}
