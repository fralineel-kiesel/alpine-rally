// Tiere und Leute auf der Strasse (M16b, für js/hindernisse.js): kleine 3D-Figuren aus Klötzchen, je Art sofort zu erkennen, auch bei 320x180:
// Stier gross und schwarz mit hellen Hörnern, Esel grau mit langen Ohren, Schaf hell und rund mit dunklem Kopf, Ziege klein mit Hörnern und Bart.
// Jede Figur besteht aus zwei Netzen (Körper, Kopf), damit der Kopf sich bewegen kann. Augen blitzen nachts im Scheinwerfer.
// Rahmen: x + = links der Figur, y hoch, z + = vorne (Blickrichtung). Ergebnis: { koerper, kopf (Geometrien), hals [y, z], kreise [[längs, Radius]] }
import { baueKloetze } from './bauklotz.js';
import { zufall } from './util.js';

const FELL = { ziegen: [['#efe6d4', '#8a5a34'], ['#9a6a40', '#5c3a22'], ['#d8c4a0', '#d8c4a0'], ['#4a3a30', '#e8dcc4']], schafe: [['#f0e8d6', '#3a302a'], ['#e4d8c0', '#4a3c32'], ['#f6f0e2', '#2c2622']], esel: [['#8f8a86', '#e4ddd0'], ['#76706c', '#d8d0c2']], stiere: [['#1f1614', '#0f0b0a'], ['#2a1a14', '#140d0a']] };
const JACKEN = ['#d8262a', '#f4c21c', '#2f7ad0', '#3aa655', '#f07a1c', '#e85aa0', '#f4f0e4', '#7a4ac0'], HOSEN = ['#2a3a5c', '#4a3a2c', '#6a6a70', '#23262b'], HAUT = ['#d8a074', '#c48a5e', '#e8bc94'], HAARE = ['#241a16', '#5a3820', '#c8a050'];

export function figur(art, nr) {
  const K = baueKloetze(), H = baueKloetze(), P = (x, y, z) => [x, y, z], rnd = zufall(nr * 131 + 7), aus = (l) => l[nr % l.length];
  const q = (B, x0, x1, y0, y1, z0, z1, f, o) => B.quader(P, x0, x1, y0, y1, z0, z1, f, o), beine = (b, l, h, d, f, huf) => { for (const x of [-b, b]) for (const z of [-l, l]) { q(K, x - d, x + d, 0, h, z - d, z + d, f); if (huf) q(K, x - d * 1.15, x + d * 1.15, 0, h * 0.16, z - d * 1.15, z + d * 1.2, huf); } };
  const augen = (x, y, z, g) => { for (const s of [-1, 1]) { q(H, s * x - 0.012, s * x + 0.012, y - g, y + g, z - g, z + g, '#fff2b0', { k: 1 }); } };
  if (art === 'stiere') { const [f, d] = aus(FELL.stiere);
    beine(0.27, 0.72, 0.72, 0.11, f, '#4a4038'); q(K, -0.4, 0.4, 0.6, 1.42, -1.02, 0.35, f); q(K, -0.47, 0.47, 0.66, 1.72, 0.2, 0.98, f, { hell: 1.25 }); q(K, -0.33, 0.33, 1.42, 1.82, 0.25, 0.8, d, { hell: 1.6 }); q(K, -0.04, 0.04, 0.45, 1.3, -1.14, -1.02, d); q(K, -0.07, 0.07, 0.35, 0.5, -1.17, -1.02, '#3a2a20');
    q(H, -0.26, 0.26, -0.32, 0.26, 0, 0.5, f, { hell: 1.35 }); q(H, -0.19, 0.19, -0.36, -0.04, 0.45, 0.72, '#5a4438'); q(H, -0.05, 0.05, -0.2, -0.14, 0.72, 0.75, '#d8b040', { k: 0.6 }); for (const s of [-1, 1]) { q(H, Math.min(s * 0.24, s * 0.62), Math.max(s * 0.24, s * 0.62), 0.16, 0.29, 0.12, 0.25, '#f2ead2', { k: 0.35 }); q(H, Math.min(s * 0.55, s * 0.68), Math.max(s * 0.55, s * 0.68), 0.24, 0.6, 0.16, 0.28, '#fffbe8', { k: 0.35 }); q(H, Math.min(s * 0.26, s * 0.44), Math.max(s * 0.26, s * 0.44), 0, 0.12, 0.05, 0.15, d); } augen(0.27, 0.02, 0.32, 0.05);
    return { K, H, hals: [1.38, 0.95], kreise: [[-0.62, 0.42], [0, 0.45], [0.72, 0.47], [1.35, 0.3]] }; }
  if (art === 'esel') { const [f, d] = aus(FELL.esel);
    beine(0.17, 0.46, 0.7, 0.075, f, '#3a3430'); q(K, -0.27, 0.27, 0.62, 1.16, -0.68, 0.62, f); q(K, -0.28, 0.28, 0.6, 0.76, -0.5, 0.5, d); q(K, -0.05, 0.05, 1.16, 1.2, -0.68, 0.62, '#3a3430'); q(K, -0.29, 0.29, 0.95, 1.18, 0.3, 0.36, '#3a3430'); q(K, -0.03, 0.03, 0.55, 1.1, -0.76, -0.68, f); q(K, -0.06, 0.06, 0.4, 0.6, -0.78, -0.68, '#3a3430'); q(K, -0.3, 0.3, 0.98, 1.24, -0.32, 0.22, '#b8402c'); for (const s of [-1, 1]) q(K, Math.min(s * 0.28, s * 0.5), Math.max(s * 0.28, s * 0.5), 0.55, 1.02, -0.3, 0.2, '#caa05a');
    q(H, -0.13, 0.13, -0.18, 0.3, -0.16, 0.16, f); q(H, -0.04, 0.04, -0.05, 0.42, -0.2, -0.12, '#3a3430'); q(H, -0.15, 0.15, 0.14, 0.44, 0, 0.42, f, { hell: 1.08 }); q(H, -0.13, 0.13, 0.12, 0.36, 0.38, 0.6, d); for (const s of [-1, 1]) { q(H, s * 0.1 - 0.05, s * 0.1 + 0.05, 0.42, 0.95, 0, 0.09, f); q(H, s * 0.1 - 0.03, s * 0.1 + 0.03, 0.48, 0.88, 0.09, 0.1, '#e8b8a0'); } augen(0.155, 0.33, 0.24, 0.035);
    return { K, H, hals: [1.08, 0.62], kreise: [[-0.45, 0.34], [0.1, 0.34], [0.75, 0.28]] }; }
  if (art === 'schafe') { const [f, d] = aus(FELL.schafe);
    beine(0.15, 0.25, 0.36, 0.05, d); q(K, -0.27, 0.27, 0.3, 0.86, -0.44, 0.4, f); q(K, -0.33, 0.33, 0.38, 0.78, -0.36, 0.32, f, { hell: 1.06 }); q(K, -0.2, 0.2, 0.84, 0.93, -0.32, 0.26, f, { hell: 1.1 }); q(K, -0.07, 0.07, 0.5, 0.72, -0.52, -0.42, f);
    q(H, -0.13, 0.13, -0.16, 0.14, 0, 0.3, d); q(H, -0.15, 0.15, 0.08, 0.22, -0.08, 0.14, f, { hell: 1.08 }); for (const s of [-1, 1]) q(H, Math.min(s * 0.13, s * 0.3), Math.max(s * 0.13, s * 0.3), 0, 0.08, 0.02, 0.1, d); augen(0.135, 0.02, 0.18, 0.03);
    return { K, H, hals: [0.76, 0.36], kreise: [[-0.15, 0.32], [0.2, 0.32], [0.55, 0.2]] }; }
  if (art === 'ziegen') { const [f, d] = aus(FELL.ziegen);
    beine(0.12, 0.27, 0.42, 0.045, d, '#2a2420'); q(K, -0.17, 0.17, 0.38, 0.74, -0.4, 0.38, f); q(K, -0.175, 0.175, 0.38, 0.76, -0.42, -0.12, d); q(K, -0.04, 0.04, 0.68, 0.88, -0.48, -0.4, d);
    q(H, -0.08, 0.08, -0.16, 0.16, -0.06, 0.1, f); q(H, -0.1, 0.1, 0.06, 0.28, 0.02, 0.32, f, { hell: 1.06 }); q(H, -0.04, 0.04, -0.12, 0.08, 0.24, 0.3, d); for (const s of [-1, 1]) { q(H, s * 0.06 - 0.025, s * 0.06 + 0.025, 0.28, 0.46, 0.04, 0.1, '#4a4034'); q(H, s * 0.08 - 0.025, s * 0.08 + 0.025, 0.42, 0.56, -0.1, 0.06, '#5a4e40'); q(H, Math.min(s * 0.1, s * 0.24), Math.max(s * 0.1, s * 0.24), 0.16, 0.23, 0.02, 0.08, d); } augen(0.105, 0.2, 0.18, 0.026);
    return { K, H, hals: [0.68, 0.4], kreise: [[-0.18, 0.24], [0.2, 0.24], [0.52, 0.16]] }; }
  // Leute: Hose, Jacke, Arme (oben = jubelt), Kopf mit Haar oder Hut; Hirte mit Umhang und Stock
  const hirte = art === 'hirte', J = hirte ? '#7a5634' : aus(JACKEN), W = HOSEN[Math.floor(rnd() * 4)], h = HAUT[Math.floor(rnd() * 3)], arm = hirte ? 0 : nr % 3;
  for (const x of [-0.1, 0.1]) { q(K, x - 0.08, x + 0.08, 0.08, 0.84, -0.09, 0.09, W); q(K, x - 0.09, x + 0.09, 0, 0.1, -0.1, 0.17, '#2a2420'); } q(K, -0.23, 0.23, 0.8, 1.42, -0.13, 0.13, J); if (hirte) q(K, -0.28, 0.28, 0.62, 1.44, -0.17, 0.15, '#8a6238'); else q(K, -0.235, 0.235, 1.05, 1.15, -0.135, 0.135, '#fffbe0', { k: 0.8 });
  for (const s of [-1, 1]) { const hoch = arm === 2 || (arm === 1 && s > 0), x0 = Math.min(s * 0.23, s * 0.35), x1 = Math.max(s * 0.23, s * 0.35); q(K, x0, x1, hoch ? 1.3 : 0.85, hoch ? 1.85 : 1.4, -0.07, 0.07, J, { hell: 0.92 }); q(K, x0, x1, hoch ? 1.85 : 0.73, hoch ? 1.98 : 0.86, -0.07, 0.07, h); }
  if (hirte) { q(K, 0.38, 0.43, 0, 1.95, 0.08, 0.13, '#5c3a20'); q(K, 0.28, 0.43, 1.9, 1.96, 0.08, 0.13, '#5c3a20'); }
  q(H, -0.13, 0.13, 0, 0.28, -0.12, 0.14, h); if (hirte || nr % 4 === 1) { q(H, -0.3, 0.3, 0.25, 0.3, -0.28, 0.3, '#caa45a'); q(H, -0.15, 0.15, 0.3, 0.42, -0.14, 0.15, '#caa45a'); } else { q(H, -0.14, 0.14, 0.2, 0.33, -0.14, 0.13, aus(HAARE)); q(H, -0.14, 0.14, 0.05, 0.24, -0.15, -0.1, aus(HAARE)); } for (const s of [-1, 1]) q(H, s * 0.06 - 0.02, s * 0.06 + 0.02, 0.13, 0.17, 0.14, 0.145, '#1c1614');
  return { K, H, hals: [1.44, 0], kreise: [[0, 0.3]] };
}
