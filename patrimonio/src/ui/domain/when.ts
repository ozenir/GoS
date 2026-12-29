export const when = (t: number) => {
  const d = new Date(t);
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `hoje às ${time}` : `${d.toLocaleDateString('pt-BR')} às ${time}`;
};
export const day = (t: number) => new Date(t).toLocaleDateString('pt-BR');
