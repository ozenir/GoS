let counter = 0;
/** Identificador local: ordenável no tempo e único mesmo em lotes criados no mesmo milissegundo. */
export function newId(): string {
  counter = (counter + 1) % 1_679_616;
  return `${Date.now().toString(36)}${counter.toString(36).padStart(4, '0')}${Math.floor(Math.random() * 2_176_782_336).toString(36).padStart(6, '0')}`;
}
