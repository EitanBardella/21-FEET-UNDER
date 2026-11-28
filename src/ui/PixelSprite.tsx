import { useMemo, type CSSProperties } from 'react';

interface Props {
  rows: readonly string[];
  palette: Record<string, string>;
  /** Tamaño en px de cada píxel lógico. */
  pixel?: number;
  className?: string;
  style?: CSSProperties;
}

/** Renderiza un bitmap de caracteres como SVG nítido (un rect por tramo horizontal). */
export function PixelSprite({ rows, palette, pixel = 4, className, style }: Props) {
  const width = Math.max(...rows.map((r) => r.length));
  const height = rows.length;
  const rects = useMemo(() => {
    const out: { x: number; y: number; w: number; fill: string }[] = [];
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        const fill = palette[ch];
        if (!fill) {
          x++;
          continue;
        }
        let end = x;
        while (end + 1 < row.length && row[end + 1] === ch) end++;
        out.push({ x, y, w: end - x + 1, fill });
        x = end + 1;
      }
    });
    return out;
  }, [rows, palette]);

  return (
    <svg
      width={width * pixel}
      height={height * pixel}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={className}
      style={{ display: 'block', ...style }}
      aria-hidden
    >
      {rects.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
