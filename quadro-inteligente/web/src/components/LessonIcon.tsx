/**
 * Capas das aulas na biblioteca: pequenos desenhos, no estilo do quadro,
 * que representam o tema (MU, lançamento, polias...). As listas de questões
 * usam o caderno com lápis.
 */
import type { LessonIcon as IconName } from "@qi/shared";
import type { ReactNode } from "react";

const INK = "#2a2a2e";
const BLUE = "#2f6fdb";
const ORANGE = "#e08a1e";
const RED = "#d64545";
const GREEN = "#2e9a5a";
const GRAY = "#9a958a";
const WATER = "#cfe3f5";
const WOOD = "#f0d9a4";

/** Seta com ponta, de (x1, y1) a (x2, y2). */
function Arrow({ x1, y1, x2, y2, c = INK, w = 2 }: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 4.2;
  const p = (da: number) => `${x2 - h * Math.cos(a + da)},${y2 - h * Math.sin(a + da)}`;
  return (
    <g stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <line x1={x1} y1={y1} x2={x2 - 1.2 * Math.cos(a)} y2={y2 - 1.2 * Math.sin(a)} />
      <polygon points={`${x2},${y2} ${p(0.45)} ${p(-0.45)}`} fill={c} strokeWidth={1} />
    </g>
  );
}

/** Teto ou parede hachurada. */
function Hatch({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const ticks = [];
  for (let x = x1 + 2; x <= x2; x += 4) ticks.push(<line key={x} x1={x} y1={y} x2={x - 3} y2={y - 3} />);
  return (
    <g stroke={INK} strokeWidth={1.2} strokeLinecap="round">
      <line x1={x1} y1={y} x2={x2} y2={y} strokeWidth={2} />
      {ticks}
    </g>
  );
}

function Label({ x, y, children, c = INK, size = 7 }: { x: number; y: number; children: ReactNode; c?: string; size?: number }) {
  return (
    <text x={x} y={y} fill={c} fontSize={size} fontStyle="italic" fontFamily="Georgia, serif" textAnchor="middle">
      {children}
    </text>
  );
}

function gearPath(cx: number, cy: number, r: number, teeth: number, depth: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 < 2 ? r + depth : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

const DRAW: Record<IconName, ReactNode> = {
  grandezas: (
    <>
      <rect x={5} y={20} width={38} height={11} rx={1.5} fill={WOOD} stroke={INK} strokeWidth={1.8} />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={9 + i * 4} y1={20} x2={9 + i * 4} y2={i % 2 ? 24 : 27} stroke={INK} strokeWidth={1.2} />
      ))}
      <Label x={24} y={14} c={BLUE} size={10}>10ⁿ</Label>
      <Label x={24} y={42} c={GRAY} size={7}>m · s · kg</Label>
    </>
  ),
  "movimento-uniforme": (
    <>
      <line x1={3} y1={34} x2={45} y2={34} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {[8, 19, 30, 41].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={29} r={3.5} fill={BLUE} opacity={0.3 + i * 0.23} />
          <Arrow x1={x - 4} y1={19} x2={x + 4} y2={19} c={BLUE} w={1.6} />
        </g>
      ))}
      <Label x={24} y={44} c={GRAY}>v constante</Label>
    </>
  ),
  muv: (
    <>
      <line x1={3} y1={34} x2={45} y2={34} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {[
        [6, 2],
        [11, 4],
        [20, 7],
        [34, 10],
      ].map(([x, l], i) => (
        <g key={x}>
          <circle cx={x} cy={29} r={3.5} fill={ORANGE} opacity={0.3 + i * 0.23} />
          <Arrow x1={x - 1} y1={20 - i * 2} x2={x - 1 + l} y2={20 - i * 2} c={ORANGE} w={1.6} />
        </g>
      ))}
      <Label x={24} y={44} c={GRAY}>v aumenta</Label>
    </>
  ),
  "queda-livre": (
    <>
      {[7, 11, 18, 28].map((y, i) => (
        <circle key={y} cx={20} cy={y} r={3.5} fill={ORANGE} opacity={0.2 + i * 0.18} />
      ))}
      <circle cx={20} cy={38} r={4} fill={ORANGE} />
      <Arrow x1={36} y1={10} x2={36} y2={30} c={RED} />
      <Label x={41} y={22} c={RED} size={9}>g</Label>
      <line x1={6} y1={44} x2={42} y2={44} stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  vetores: (
    <>
      <Arrow x1={7} y1={39} x2={20} y2={14} c={BLUE} />
      <Arrow x1={20} y1={14} x2={41} y2={24} c={ORANGE} />
      <Arrow x1={7} y1={39} x2={41} y2={24} c={RED} w={2.4} />
      <Label x={11} y={22} c={BLUE} size={8}>a</Label>
      <Label x={33} y={15} c={ORANGE} size={8}>b</Label>
      <Label x={27} y={40} c={RED} size={8}>a+b</Label>
    </>
  ),
  lancamento: (
    <>
      <line x1={3} y1={40} x2={45} y2={40} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <path d="M6 40 Q24 -20 42 40" fill="none" stroke={GRAY} strokeWidth={1.6} strokeDasharray="3 2.5" />
      <circle cx={16.8} cy={14.8} r={3.5} fill={ORANGE} />
      <Arrow x1={16.8} y1={14.8} x2={22.2} y2={7.6} c={BLUE} />
      <path d="M13 40 A7 7 0 0 0 10.2 34.4" fill="none" stroke={INK} strokeWidth={1.2} />
      <Label x={17} y={37} size={6}>θ</Label>
    </>
  ),
  mcu: (
    <>
      <circle cx={22} cy={26} r={15} fill="none" stroke={GRAY} strokeWidth={1.6} strokeDasharray="3 2.5" />
      <circle cx={22} cy={26} r={1.6} fill={INK} />
      <circle cx={22} cy={11} r={3.5} fill={BLUE} />
      <Arrow x1={22} y1={11} x2={38} y2={11} c={BLUE} />
      <Arrow x1={22} y1={11} x2={22} y2={22} c={RED} />
      <Label x={40} y={18} c={BLUE} size={8}>v</Label>
    </>
  ),
  newton: (
    <>
      <line x1={3} y1={36} x2={45} y2={36} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <rect x={18} y={20} width={15} height={16} rx={1} fill={WOOD} stroke={INK} strokeWidth={1.8} />
      <Arrow x1={4} y1={28} x2={18} y2={28} c={BLUE} />
      <Arrow x1={20} y1={12} x2={34} y2={12} c={RED} w={1.6} />
      <Label x={9} y={24} c={BLUE} size={8}>F</Label>
      <Label x={40} y={15} c={RED} size={8}>a</Label>
      <Label x={25} y={45} c={GRAY}>F = m·a</Label>
    </>
  ),
  "plano-inclinado": (
    <>
      <polygon points="4,40 44,40 44,14" fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <g transform="rotate(-33 27 28.8)">
        <rect x={21} y={20.8} width={12} height={8} rx={1} fill={WOOD} stroke={INK} strokeWidth={1.6} />
        <Arrow x1={21} y1={31.5} x2={13} y2={31.5} c={ORANGE} w={1.6} />
      </g>
      <Arrow x1={27} y1={25} x2={27} y2={37} c={RED} w={1.6} />
      <path d="M12 40 A8 8 0 0 0 10.7 35.6" fill="none" stroke={INK} strokeWidth={1.2} />
    </>
  ),
  polias: (
    <>
      <Hatch x1={10} x2={38} y={6} />
      <line x1={24} y1={6} x2={24} y2={16} stroke={INK} strokeWidth={1.8} />
      <circle cx={24} cy={16} r={7} fill="#fff" stroke={INK} strokeWidth={2} />
      <circle cx={24} cy={16} r={1.5} fill={INK} />
      <line x1={17} y1={16} x2={17} y2={32} stroke={ORANGE} strokeWidth={1.8} />
      <line x1={31} y1={16} x2={31} y2={30} stroke={ORANGE} strokeWidth={1.8} />
      <path d="M17 16 A7 7 0 0 1 31 16" fill="none" stroke={ORANGE} strokeWidth={1.8} />
      <Arrow x1={17} y1={32} x2={17} y2={43} c={BLUE} />
      <rect x={26} y={30} width={10} height={11} rx={1} fill={GRAY} stroke={INK} strokeWidth={1.6} />
    </>
  ),
  centripeta: (
    <>
      <line x1={3} y1={38} x2={45} y2={38} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <circle cx={24} cy={23} r={15} fill="none" stroke={INK} strokeWidth={2} />
      <rect x={19.5} y={4} width={9} height={5} rx={1.5} fill={BLUE} />
      <Arrow x1={24} y1={10} x2={24} y2={21} c={RED} />
      <circle cx={24} cy={23} r={1.4} fill={INK} />
      <Label x={33} y={19} c={RED} size={8}>F<tspan fontSize={5.5} dy={1.8}>c</tspan></Label>
    </>
  ),
  trabalho: (
    <>
      <line x1={3} y1={32} x2={45} y2={32} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <rect x={14} y={20} width={13} height={12} rx={1} fill={WOOD} stroke={INK} strokeWidth={1.8} />
      <Arrow x1={27} y1={26} x2={41} y2={16} c={BLUE} />
      <Label x={40} y={26} c={BLUE} size={8}>F</Label>
      <Arrow x1={8} y1={40} x2={38} y2={40} c={GRAY} w={1.6} />
      <Label x={23} y={47} c={GRAY} size={7}>d</Label>
    </>
  ),
  energia: (
    <>
      <path d="M4 8 Q4 40 24 40 Q44 40 44 8" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={7.5} cy={20} r={3.5} fill={ORANGE} />
      <circle cx={40.5} cy={20} r={3.5} fill={ORANGE} opacity={0.3} />
      <circle cx={24} cy={36.5} r={3.5} fill={ORANGE} opacity={0.55} />
      <line x1={10} y1={20} x2={38} y2={20} stroke={GRAY} strokeWidth={1.2} strokeDasharray="2.5 2" />
    </>
  ),
  mola: (
    <>
      <line x1={6} y1={10} x2={6} y2={40} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {[14, 20, 26, 32, 38].map((y) => (
        <line key={y} x1={6} y1={y} x2={3} y2={y + 3} stroke={INK} strokeWidth={1.2} />
      ))}
      <polyline points="6,27 9,27 11,21 14,33 17,21 20,33 23,21 26,33 28,27 30,27" fill="none" stroke={GREEN} strokeWidth={1.8} strokeLinejoin="round" />
      <rect x={30} y={19} width={13} height={16} rx={1} fill={BLUE} opacity={0.85} stroke={INK} strokeWidth={1.6} />
      <line x1={3} y1={40} x2={45} y2={40} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <Label x={24} y={13} c={GREEN} size={8}>F = kx</Label>
    </>
  ),
  colisao: (
    <>
      <circle cx={14} cy={28} r={7} fill={BLUE} />
      <circle cx={33} cy={28} r={5.5} fill={ORANGE} />
      <Arrow x1={6} y1={14} x2={20} y2={14} c={BLUE} />
      <Arrow x1={42} y1={14} x2={30} y2={14} c={ORANGE} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => (
        <line key={`${dx}${dy}`} x1={23.5 + dx * 1.5} y1={28 + dy * 3} x2={23.5 + dx * 3} y2={28 + dy * 6} stroke={RED} strokeWidth={1.4} strokeLinecap="round" />
      ))}
      <line x1={3} y1={37} x2={45} y2={37} stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  orbita: (
    <>
      <ellipse cx={24} cy={24} rx={19} ry={12} fill="none" stroke={GRAY} strokeWidth={1.6} strokeDasharray="3 2.5" />
      <circle cx={15} cy={24} r={5.5} fill={ORANGE} />
      <circle cx={43} cy={24} r={3} fill={BLUE} />
      <Arrow x1={43} y1={24} x2={41} y2={13} c={BLUE} w={1.6} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i * Math.PI) / 4;
        return <line key={i} x1={15 + 7 * Math.cos(a)} y1={24 + 7 * Math.sin(a)} x2={15 + 9 * Math.cos(a)} y2={24 + 9 * Math.sin(a)} stroke={ORANGE} strokeWidth={1.2} strokeLinecap="round" />;
      })}
    </>
  ),
  kepler: (
    <>
      <path d="M14 24 L41.5 21 A19 12 0 0 1 41.5 27 Z" fill={GREEN} fillOpacity={0.3} stroke={GREEN} strokeWidth={1.2} />
      <path d="M14 24 L5.3 19.5 A19 12 0 0 0 5.3 28.5 Z" fill="#8a5cc7" fillOpacity={0.25} stroke="#8a5cc7" strokeWidth={1.2} />
      <ellipse cx={24} cy={24} rx={19} ry={12} fill="none" stroke={GRAY} strokeWidth={1.6} />
      <circle cx={14} cy={24} r={3.8} fill={ORANGE} />
      <Label x={36} y={33} c={GREEN} size={6}>A₁</Label>
      <Label x={9} y={14} c="#8a5cc7" size={6}>A₂</Label>
    </>
  ),
  cinematica: (
    <>
      <path d="M6 36 C 10 10, 26 6, 30 22 S 40 34, 43 12" fill="none" stroke={GRAY} strokeWidth={1.6} strokeDasharray="3 2.5" />
      <circle cx={6} cy={36} r={2.4} fill={BLUE} />
      <circle cx={43} cy={12} r={2.4} fill={BLUE} />
      <Arrow x1={7} y1={35} x2={41} y2={13.5} c={RED} w={2} />
      <Label x={28} y={34} c={RED} size={7}>Δs</Label>
    </>
  ),
  graficos: (
    <>
      <path d="M9 38 L9 30 L38 14 L38 38 Z" fill={GREEN} fillOpacity={0.25} />
      <Arrow x1={9} y1={39} x2={9} y2={5} c={INK} w={1.6} />
      <Arrow x1={8} y1={38} x2={45} y2={38} c={INK} w={1.6} />
      <line x1={9} y1={30} x2={40} y2={13} stroke={BLUE} strokeWidth={2.2} strokeLinecap="round" />
      <line x1={38} y1={14} x2={38} y2={38} stroke={GRAY} strokeWidth={1} strokeDasharray="2 2" />
      <Label x={4} y={9} size={6}>v</Label>
      <Label x={44} y={44} size={6}>t</Label>
    </>
  ),
  choque: (
    <>
      <line x1={3} y1={36} x2={45} y2={36} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <circle cx={16} cy={27} r={8} fill={BLUE} />
      <circle cx={31} cy={30} r={5.5} fill={ORANGE} />
      <Arrow x1={3} y1={13} x2={15} y2={13} c={BLUE} w={1.8} />
      <Arrow x1={44} y1={17} x2={34} y2={17} c={ORANGE} w={1.8} />
      {[[-1, -1], [0, -1.4], [1, -1]].map(([dx, dy], i) => (
        <line key={i} x1={25.5 + dx * 2} y1={20 + dy * 2} x2={25.5 + dx * 4.5} y2={20 + dy * 4.5} stroke={RED} strokeWidth={1.4} strokeLinecap="round" />
      ))}
    </>
  ),
  fluxo: (
    <>
      <path d="M3 13 H17 C 22 13, 24 19, 29 19 H45 V29 H29 C 24 29, 22 35, 17 35 H3 Z" fill={WATER} stroke={BLUE} strokeWidth={1.8} strokeLinejoin="round" />
      <Arrow x1={5} y1={24} x2={13} y2={24} c={BLUE} w={1.8} />
      <Arrow x1={30} y1={24} x2={44} y2={24} c={RED} w={1.8} />
      <Label x={9} y={10} c={BLUE} size={6}>A₁</Label>
      <Label x={37} y={16} c={RED} size={6}>A₂</Label>
    </>
  ),
  equilibrio: (
    <>
      <Hatch x1={4} x2={44} y={6} />
      <line x1={8} y1={6} x2={22} y2={22} stroke={BLUE} strokeWidth={1.8} />
      <line x1={40} y1={6} x2={22} y2={22} stroke={ORANGE} strokeWidth={1.8} />
      <line x1={22} y1={22} x2={22} y2={30} stroke={INK} strokeWidth={1.8} />
      <circle cx={22} cy={22} r={1.8} fill={INK} />
      <rect x={16} y={30} width={12} height={11} rx={1} fill={GRAY} stroke={INK} strokeWidth={1.6} />
      <Label x={10} y={20} c={BLUE} size={7}>T₁</Label>
      <Label x={36} y={20} c={ORANGE} size={7}>T₂</Label>
    </>
  ),
  alavanca: (
    <>
      <line x1={3} y1={42} x2={45} y2={42} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <polygon points="24,30 18,42 30,42" fill={GRAY} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <line x1={4} y1={29} x2={44} y2={29} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <rect x={5} y={22} width={7} height={7} rx={1} fill={ORANGE} stroke={INK} strokeWidth={1.4} />
      <rect x={30} y={15} width={13} height={14} rx={1} fill={BLUE} opacity={0.85} stroke={INK} strokeWidth={1.4} />
      <Arrow x1={8.5} y1={9} x2={8.5} y2={19} c={RED} w={1.4} />
      <Label x={24} y={12} c={GRAY} size={7}>F·d</Label>
    </>
  ),
  pressao: (
    <>
      <path d="M8 6 L8 42 L36 42 L36 6" fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <rect x={9} y={13} width={26} height={28} fill={WATER} />
      <line x1={9} y1={13} x2={35} y2={13} stroke={BLUE} strokeWidth={1.4} />
      <Arrow x1={36} y1={19} x2={39} y2={19} c={RED} w={1.6} />
      <Arrow x1={36} y1={27} x2={41.5} y2={27} c={RED} w={1.6} />
      <Arrow x1={36} y1={35} x2={45} y2={35} c={RED} w={1.6} />
      <Arrow x1={14} y1={15} x2={14} y2={39} c={GRAY} w={1.2} />
      <Label x={19} y={30} c={INK} size={8}>h</Label>
    </>
  ),
  empuxo: (
    <>
      <rect x={3} y={24} width={42} height={20} fill={WATER} />
      <line x1={3} y1={24} x2={45} y2={24} stroke={BLUE} strokeWidth={1.6} />
      <rect x={15} y={14} width={18} height={18} rx={1} fill={WOOD} stroke={INK} strokeWidth={1.8} />
      <Arrow x1={24} y1={43} x2={24} y2={33} c={GREEN} />
      <Label x={29} y={41} c={GREEN} size={8}>E</Label>
      <path d="M5 29 q3 -2 6 0 M36 29 q3 -2 6 0" fill="none" stroke={BLUE} strokeWidth={1} />
    </>
  ),
  questoes: (
    <>
      <rect x={9} y={5} width={27} height={38} rx={2} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <line x1={14} y1={5} x2={14} y2={43} stroke={RED} strokeWidth={1} opacity={0.6} />
      {[13, 19, 25, 31, 37].map((y) => (
        <line key={y} x1={16} y1={y} x2={32} y2={y} stroke={BLUE} strokeWidth={1} opacity={0.45} />
      ))}
      {[9, 15, 21, 27, 33, 39].map((y) => (
        <circle key={y} cx={9} cy={y} r={1.6} fill="none" stroke={INK} strokeWidth={1.2} />
      ))}
      <path d="M17 19 l3 3 l6 -7" fill="none" stroke={GREEN} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(27 41) rotate(-55)">
        <rect x={0} y={-2.8} width={19} height={5.6} fill="#f2c230" stroke={INK} strokeWidth={1.2} />
        <rect x={19} y={-2.8} width={4} height={5.6} fill="#f0a0a8" stroke={INK} strokeWidth={1.2} />
        <polygon points="0,-2.8 -6,0 0,2.8" fill={WOOD} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        <polygon points="-4,-0.9 -6,0 -4,0.9" fill={INK} />
      </g>
    </>
  ),
  parabola: (
    <>
      <Arrow x1={4} y1={40} x2={45} y2={40} c={GRAY} w={1.4} />
      <Arrow x1={10} y1={45} x2={10} y2={4} c={GRAY} w={1.4} />
      <path d="M14 8 Q27 64 40 8" fill="none" stroke={BLUE} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={27} cy={36} r={2} fill={RED} />
    </>
  ),
  setor: (
    // círculo com uma fatia (setor) destacada e o arco em vermelho: área, arco e setor
    <>
      <circle cx={23} cy={24} r={17} fill="none" stroke={INK} strokeWidth={1.8} />
      <path d="M23 24 L40 24 A17 17 0 0 0 31.5 9.3 Z" fill="#f2c230" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M40 24 A17 17 0 0 0 31.5 9.3" fill="none" stroke={RED} strokeWidth={2.6} strokeLinecap="round" />
      <line x1={23} y1={24} x2={11} y2={36} stroke={BLUE} strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={23} cy={24} r={1.8} fill={INK} />
    </>
  ),
  tijolos: (
    // muro de tijolos e um tijolo dourado chegando: a aula de pré-requisitos
    <>
      {[
        [6, 32, 12], [19, 32, 12], [32, 32, 10],
        [6, 24, 6], [13, 24, 12], [26, 24, 12],
        [6, 16, 12], [19, 16, 12],
      ].map(([x, y, w]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={7} rx={1} fill="#e7b9a4" stroke={INK} strokeWidth={1.3} />
      ))}
      <rect x={27} y={9} width={12} height={7} rx={1} fill="#f2c230" stroke={INK} strokeWidth={1.4} transform="rotate(-12 33 12.5)" />
      <Arrow x1={36} y1={5} x2={33} y2={10} c={GREEN} w={1.6} />
      <line x1={4} y1={40} x2={44} y2={40} stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  pendulo: (
    <>
      <Hatch x1={14} x2={34} y={6} />
      <line x1={24} y1={6} x2={33} y2={34} stroke={INK} strokeWidth={1.6} />
      <line x1={24} y1={6} x2={24} y2={37} stroke={GRAY} strokeWidth={1.2} strokeDasharray="2.5 2" />
      <path d="M13 34 Q24 41 35 34" fill="none" stroke={GRAY} strokeWidth={1.4} strokeDasharray="2.5 2" />
      <circle cx={33} cy={34} r={4.5} fill={ORANGE} />
    </>
  ),
  chama: (
    <>
      <path d="M24 4 C30 14 38 20 36 31 C35 39 29 44 24 44 C18 44 12 39 12 31 C12 24 17 20 19 13 C21 18 23 20 24 22 C25 16 25 10 24 4 Z" fill={ORANGE} stroke={RED} strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M24 26 C28 31 30 35 28 39 C27 41 25 42 24 42 C22 42 20 41 20 38 C20 34 22 31 24 26 Z" fill="#f7d56b" />
    </>
  ),
  folha: (
    <>
      <path d="M8 40 C8 18 22 6 42 6 C42 26 30 40 8 40 Z" fill="#8fd19e" stroke={GREEN} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M8 40 L36 12 M18 30 L18 22 M24 24 L24 16 M18 30 L26 30 M24 24 L32 24" fill="none" stroke={GREEN} strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={40} cy={36} r={4} fill="#f7d56b" />
    </>
  ),
  mapa: (
    <>
      <polygon points="4,10 16,6 30,10 44,6 44,38 30,42 16,38 4,42" fill="#e9efd8" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <line x1={16} y1={6} x2={16} y2={38} stroke={GRAY} strokeWidth={1} />
      <line x1={30} y1={10} x2={30} y2={42} stroke={GRAY} strokeWidth={1} />
      <path d="M8 30 Q16 22 24 28 T40 20" fill="none" stroke={BLUE} strokeWidth={1.6} strokeDasharray="3 2" />
      <circle cx={34} cy={17} r={3.5} fill={RED} />
      <line x1={8} y1={36} x2={20} y2={36} stroke={INK} strokeWidth={1.6} />
    </>
  ),
  engrenagem: (
    <>
      <path d={gearPath(20, 22, 11, 9, 3.5)} fill={GRAY} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <circle cx={20} cy={22} r={4} fill="#f7f3e8" stroke={INK} strokeWidth={1.4} />
      <path d={gearPath(36, 37, 6, 7, 2.5)} fill={ORANGE} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx={36} cy={37} r={2} fill="#f7f3e8" stroke={INK} strokeWidth={1} />
    </>
  ),
  crase: (
    <>
      <Label x={24} y={34} c={INK} size={30}>à</Label>
      <line x1={12} y1={41} x2={36} y2={41} stroke={RED} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  balao: (
    <>
      <path d="M6 8 H42 A3 3 0 0 1 45 11 V29 A3 3 0 0 1 42 32 H20 L11 41 L13 32 H6 A3 3 0 0 1 3 29 V11 A3 3 0 0 1 6 8 Z" fill="#fff" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <Label x={24} y={24} c={BLUE} size={11}>Hi!</Label>
    </>
  ),
};

export function LessonIcon({ name, className }: { name: string; className?: string }) {
  const art = DRAW[name as IconName];
  if (!art) return null;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {art}
    </svg>
  );
}
