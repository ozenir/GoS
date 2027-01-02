/** Movimento mínimo, em px, para decidir. O iPhone começa a rolar perto de 10: a decisão precisa vir antes. */
const DECIDE = 6;
/** A linha só responde a um arrasto até uns 32 graus da horizontal; o resto é da página. */
const FLAT = 1.6;

/** De quem é o arrasto: da linha, da página ou ainda cedo para dizer. Fechada, a linha só abre para a esquerda. */
export function swipeIntent(dx: number, dy: number, open: boolean): 'linha' | 'pagina' | null {
  if (Math.hypot(dx, dy) < DECIDE) return null;
  return Math.abs(dx) > Math.abs(dy) * FLAT && (dx < 0 || open) ? 'linha' : 'pagina';
}

/** Ao soltar: onde a linha estaria com o embalo do dedo decide se ela fica aberta. */
export function staysOpen(shift: number, speed: number, width: number, open: boolean): boolean {
  return -(shift + speed * 120) > width * (open ? 0.7 : 0.35);
}

/** O polegar faz um arco: começa de lado e sobe. Quando o vertical domina, o arrasto volta a ser da página. */
export const turnsAway = (dx: number, dy: number): boolean => Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx) * 1.3;
