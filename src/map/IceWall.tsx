import { ICE_WALL } from "./geo";

/** Battlements every few units along the wall, as one path. `edge` makes them bigger, for the dark outline. */
function battlements(edge: number): string {
  let d = "";
  let left = 4;
  for (let i = 1; i < ICE_WALL.length; i++) {
    const [ax, ay] = ICE_WALL[i - 1], [bx, by] = ICE_WALL[i];
    const length = Math.hypot(bx - ax, by - ay);
    for (; left < length; left += 8.4) {
      const x = ax + ((bx - ax) * left) / length, y = ay + ((by - ay) * left) / length;
      d += `M${(x - 2.3 - edge).toFixed(1)} ${(y - 11.4 - edge).toFixed(1)}h${4.6 + 2 * edge}v${6 + 2 * edge}h${-4.6 - 2 * edge}Z`;
    }
    left -= length;
  }
  return d;
}
const line = (dy: number) => "M" + ICE_WALL.map(([x, y]) => `${x} ${(y + dy).toFixed(1)}`).join("L");
const SHAPES = ICE_WALL.length > 0 && { edge: battlements(1.5), teeth: battlements(0), base: line(0), top: line(-3.8) };

/** The Wall on the Dance of the Dragons map. It grows with the map, like the land. */
export function IceWall() {
  if (!SHAPES) return null;
  return (
    <g pointerEvents="none" fill="none">
      <path d={SHAPES.edge} fill="#2f4a5c" />
      <path d={SHAPES.base} stroke="#2f4a5c" strokeWidth={16.8} />
      <path d={SHAPES.base} stroke="#a9d3e6" strokeWidth={13.7} />
      <path d={SHAPES.teeth} fill="#f2fbff" />
      <path d={SHAPES.top} stroke="#f2fbff" strokeWidth={6} />
    </g>
  );
}
