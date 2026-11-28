// Isotipo de 21 FEET UNDER (32x32): un A♠ y una carta oscura de Tarot superpuestas,
// partidas por una grieta con una calavera color hueso en el centro.
// Módulo JS plano: lo usan tanto el componente Logo.tsx como scripts/make-icons.mjs.

export const LOGO_PALETTE = {
  k: '#1d1c21', // tinta / contorno
  p: '#e8e0d5', // papel / hueso
  q: '#b8afa2', // sombra del papel
  r: '#a62c2b', // rojo óxido
  R: '#6e2223', // óxido oscuro
  g: '#c48b3f', // dorado
  d: '#8f6328', // dorado oscuro
  n: '#2b2e33', // carta oscura
  v: '#121417', // grieta (vacío)
};

const N = 32;

function build() {
  const g = Array.from({ length: N }, () => Array(N).fill('.'));
  const set = (x, y, c) => {
    if (x >= 0 && x < N && y >= 0 && y < N) g[y][x] = c;
  };
  const rect = (x0, y0, x1, y1, c) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const stamp = (rows, x0, y0) =>
    rows.forEach((row, dy) => [...row].forEach((c, dx) => c !== '.' && set(x0 + dx, y0 + dy, c)));

  // Carta trasera: Tarot oscuro con marco dorado
  rect(14, 1, 29, 24, 'k');
  rect(15, 2, 28, 23, 'n');
  rect(16, 3, 27, 3, 'g');
  rect(16, 22, 27, 22, 'g');
  rect(16, 3, 16, 22, 'g');
  rect(27, 3, 27, 22, 'g');
  stamp(['..g..', '.ggg.', 'ggdgg', '.ggg.', '..g..'], 22, 5);

  // Carta delantera: A de picas
  rect(2, 6, 17, 30, 'k');
  rect(3, 7, 16, 29, 'p');
  rect(3, 29, 16, 29, 'q');
  rect(16, 7, 16, 29, 'q');
  stamp(['.k.', 'k.k', 'kkk', 'k.k', 'k.k'], 4, 8); // A
  stamp(['..k..', '.kkk.', 'kkkkk', '..k..', '.kkk.'], 4, 14); // pica chica
  stamp(['.k.', 'k.k', 'kkk', 'k.k', 'k.k'], 12, 24); // A invertida abajo

  // Grieta en zigzag que parte ambas cartas
  const crack = [15, 16, 17, 16, 15, 14, 15, 16, 17, 18, 17, 16, 15, 14, 15, 16, 17, 16, 15, 14, 15, 16, 17, 16, 15, 14, 15, 16, 17, 16, 15, 16];
  crack.forEach((x, y) => {
    if (g[y][x] === '.' && g[y][x + 1] === '.') return;
    set(x, y, 'v');
    set(x + 1, y, 'v');
    if (g[y][x - 1] !== '.' && g[y][x - 1] !== 'v') set(x - 1, y, y % 3 === 0 ? 'r' : 'k');
    if (g[y][x + 2] !== '.' && g[y][x + 2] !== 'v') set(x + 2, y, y % 4 === 1 ? 'R' : 'k');
  });

  // Calavera hueso en el centro, con contorno
  const skull = [
    '...pppppp...',
    '..pppppppp..',
    '.pppppppppp.',
    '.pppppppppq.',
    '.pkkkppkkkq.',
    '.pkkrppkrkq.',
    '.pkkkppkkkq.',
    '.ppppkkppqq.',
    '..ppppppqq..',
    '...pkpkpk...',
    '...pqpqpq...',
  ];
  const sx = 10;
  const sy = 11;
  skull.forEach((row, dy) =>
    [...row].forEach((c, dx) => {
      if (c === '.') return;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = dx + ox;
        const ny = dy + oy;
        if (!skull[ny] || skull[ny][nx] === undefined || skull[ny][nx] === '.') set(sx + nx, sy + ny, 'k');
      }
    }),
  );
  stamp(skull, sx, sy);

  // Gotas de óxido y una ficha dorada
  set(16, 26, 'r');
  set(16, 27, 'R');
  stamp(['.gg.', 'gddg', 'gddg', '.gg.'], 24, 26);
  return g.map((r) => r.join(''));
}

export const LOGO_ROWS = build();
