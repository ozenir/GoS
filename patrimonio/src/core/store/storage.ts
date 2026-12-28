import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

/** O SQLite do Android não lê linhas acima de ~2 MB: o JSON é gravado em pedaços. */
const CHUNK = 400_000;
const DELAY = 500;

interface Manifest { gen: number; parts: number }
const part = (name: string, gen: number, i: number) => `${name}/${gen}/${i}`;
// No pré-render web não existe armazenamento.
const available = () => typeof window !== 'undefined';

async function readManifest(name: string): Promise<Manifest | null> {
  const raw = await AsyncStorage.getItem(name);
  if (!raw) return null;
  const m = JSON.parse(raw) as Manifest;
  return typeof m?.gen === 'number' && typeof m?.parts === 'number' ? m : null;
}

const partKeys = (name: string, m: Manifest) => Array.from({ length: m.parts }, (_, i) => part(name, m.gen, i));

async function write(name: string, json: string): Promise<void> {
  const old = await readManifest(name).catch(() => null);
  // Relógio em vez de contador: nunca reaproveita os pedaços guardados de uma leitura que falhou.
  const gen = Math.max((old?.gen ?? 0) + 1, Date.now());
  const entries: [string, string][] = [];
  for (let i = 0; i * CHUNK < json.length || i === 0; i++) entries.push([part(name, gen, i), json.slice(i * CHUNK, (i + 1) * CHUNK)]);
  // O manifesto só muda depois que todos os pedaços existem: uma queda no meio preserva a versão anterior.
  for (const [k, v] of entries) await AsyncStorage.setItem(k, v);
  await AsyncStorage.setItem(name, JSON.stringify({ gen, parts: entries.length }));
  if (old) await AsyncStorage.multiRemove(partKeys(name, old));
}

export interface ChunkedStorage<S> extends PersistStorage<S> {
  flush(): Promise<void>;
  /** Remove cópias de recuperação e pedaços órfãos de gravações interrompidas. */
  purge(name: string): Promise<void>;
}

/** Gravação adiada (no máximo uma a cada 500 ms) e imediata quando o app sai do primeiro plano. */
export function createChunkedStorage<S>(onError: (e: unknown) => void = () => {}): ChunkedStorage<S> {
  let pending: { name: string; value: StorageValue<S> } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let queue: Promise<void> = Promise.resolve();

  const flush = (): Promise<void> => {
    if (timer) { clearTimeout(timer); timer = null; }
    const job = pending;
    pending = null;
    if (job) {
      queue = queue.then(() => write(job.name, JSON.stringify(job.value))).catch((e) => {
        pending ??= job; // tenta de novo na próxima mudança ou ao sair do app
        onError(e);
      });
    }
    return queue;
  };
  if (available()) AppState.addEventListener('change', (s) => { if (s !== 'active') void flush(); });

  return {
    flush,
    async purge(name) {
      if (!available()) return;
      await flush();
      queue = queue.then(async () => {
        const m = await readManifest(name);
        const keep = new Set(m ? [name, ...partKeys(name, m)] : [name]);
        const junk = (await AsyncStorage.getAllKeys()).filter((k) => (k.startsWith(`${name}/`) || k.startsWith(`${name}:`)) && !keep.has(k));
        if (junk.length) await AsyncStorage.multiRemove(junk);
      }).catch(onError);
      return queue;
    },
    async getItem(name) {
      if (!available()) return null;
      try {
        const m = await readManifest(name);
        if (!m) return null;
        const chunks = await Promise.all(partKeys(name, m).map((k) => AsyncStorage.getItem(k)));
        if (chunks.some((c) => c === null)) throw new Error('Dados locais incompletos.');
        return JSON.parse(chunks.join('')) as StorageValue<S>;
      } catch (e) {
        // Guarda o que existe para recuperação e abre o app vazio, em vez de travar na abertura.
        onError(e);
        const raw = await AsyncStorage.getItem(name).catch(() => null);
        if (raw) {
          await AsyncStorage.setItem(`${name}:recuperacao`, raw).catch(() => {});
          await AsyncStorage.removeItem(name).catch(() => {});
        }
        return null;
      }
    },
    setItem(name, value) {
      if (!available()) return;
      pending = { name, value };
      timer ??= setTimeout(() => { void flush(); }, DELAY);
    },
    async removeItem(name) {
      if (!available()) return;
      pending = null;
      await flush();
      const m = await readManifest(name);
      await AsyncStorage.multiRemove([name, ...(m ? partKeys(name, m) : [])]);
    },
  };
}
