const KEY = 'patrimonio:servidor';
/** O navegador não tem cofre: a chave fica junto dos dados, que ela não protege mais do que já estão. Dá para revogar em outro aparelho. */
export const token = {
  read: async (): Promise<string | null> => { try { return localStorage.getItem(KEY); } catch { return null; } },
  write: async (v: string): Promise<void> => { localStorage.setItem(KEY, v); },
  clear: async (): Promise<void> => { try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } },
};
