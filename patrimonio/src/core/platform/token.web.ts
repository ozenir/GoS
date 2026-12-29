// No navegador a sessão fica em um cookie HttpOnly, que nenhum script lê: aqui não há chave para guardar.
try { localStorage.removeItem('patrimonio:servidor'); } catch { /* sem armazenamento */ }
export const token = {
  read: async (): Promise<string | null> => 'cookie',
  write: async (_v: string): Promise<void> => {},
  clear: async (): Promise<void> => {},
};
