import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { select } from "d3-selection";
import "d3-transition";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { CAMPAIGN } from "../campaign";
import type { Faction, FactionId, Territory } from "../types";
import { controlState } from "../state/status";
import { regionSummary } from "../state/status";
import { BRIDGES, IS_BOARD, IS_DANCE, LAKES, MOUNTAINS, PORTS, REGION_PATHS, RIVERS, ROADS, SCENERY, SCENERY_LABELS, SEA_BORDERS, SEA_LINKS, SHIP_BESIDE, TERRITORY_PATHS, TREES, VIEWBOX } from "./geo";
import { BoardIcon, CastleIcon } from "./CastleIcon";
import { IceWall } from "./IceWall";
import { holderFill } from "./colors";
import { placeLabels } from "./labels";

const { regions: REGIONS, territories: TERRITORIES } = CAMPAIGN;
const LAND = TERRITORIES.filter((t) => !t.sea);
const SEAS = TERRITORIES.filter((t) => t.sea);
const WATER = "#6a9cbd"; // board game map: every sea keeps this blue, so it never looks like land
const CLEAN = IS_BOARD || IS_DANCE; // the newer maps share one plain look
const SIDE_WORD = CAMPAIGN.teams ? "Side" : "Held by";
const isWide = (r: { size: number }) => r.size >= 3; // a river that blocks the way, drawn over the borders

/** "Winterfell, House Stark, The North", or "Bay of Ice, sea". */
const describePlace = (t: Territory) => [t.name, t.seatHouse, t.sea ? "sea" : REGIONS.find((r) => r.id === t.region)?.name].filter(Boolean).join(", ");

export interface Layers {
  regionBorders: boolean;
  regionNames: boolean;
  regionCaptions: boolean;
  castleLabels: boolean;
}

export interface MapHandle {
  fit(): void;
  zoomTo(id: string): void;
}

interface Props {
  holders: Record<string, FactionId>;
  factions: Faction[];
  selectedId: string | null;
  onSelect(id: string | null): void;
  layers: Layers;
  /** GM paint mode is on: clicking a territory assigns it, so show a crosshair. */
  paintMode?: boolean;
}

interface ShapeProps {
  id: string;
  d: string;
  fill: string;
  label: string;
  sea?: boolean;
  selected: boolean;
  hovered: boolean;
  onSelect(id: string): void;
  onHover(id: string | null, e?: React.MouseEvent): void;
}

const TerritoryShape = memo(function TerritoryShape({ id, d, fill, label, sea, selected, hovered, onSelect, onHover }: ShapeProps) {
  return (
    <path
      d={d}
      fill={fill}
      className={"terr" + (sea ? " sea" : "") + (hovered ? " hovered" : "") + (selected ? " selected" : "")}
      vectorEffect="non-scaling-stroke"
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(id);
        }
      }}
      onMouseEnter={(e) => onHover(id, e)}
      onMouseMove={(e) => onHover(id, e)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
    />
  );
});

/** [fill, edge] for the castle and names of an area: the holder's second color, or dark on light. */
const inkOf = (f?: Faction): [string, string] => (f?.accent ? [f.accent, "#120e10"] : ["#1d160d", "#f7efdc"]);

const FONTS = { stronghold: '600 100px "Cinzel"', castle: '100px "IM Fell English"', place: 'italic 100px "IM Fell English"' };
const measured = new Map<string, number>();
/** Width of a text at letter height 1, measured once per text. */
function textWidth(text: string, kind: keyof typeof FONTS): number {
  const key = kind + text;
  let w = measured.get(key);
  if (w === undefined) {
    const context = document.createElement("canvas").getContext("2d");
    if (context) context.font = FONTS[kind] + ", Georgia, serif";
    measured.set(key, (w = context ? context.measureText(text).width / 100 : text.length * 0.6));
  }
  return w;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const MapView = forwardRef<MapHandle, Props>(function MapView({ holders, factions, selectedId, onSelect, layers, paintMode }, ref) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [k, setK] = useState(1);
  const [u, setU] = useState(0.4); // screen pixels per map unit at k = 1
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [, setFontsReady] = useState(false);
  useEffect(() => {
    if (!IS_DANCE) return;
    // Names measured before the fonts arrived have the wrong width.
    document.fonts.ready.then(() => {
      measured.clear();
      setFontsReady(true);
    });
  }, []);
  const [tip, setTip] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const svg = svgRef.current!;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .translateExtent([[-250, -150], [VIEWBOX[2] + 250, VIEWBOX[3] + 150]])
      .clickDistance(4)
      .on("zoom", (e) => {
        gRef.current?.setAttribute("transform", e.transform.toString());
        setK(Math.round(e.transform.k * 100) / 100);
      });
    zoomRef.current = z;
    select(svg).call(z).on("dblclick.zoom", null);
    const ro = new ResizeObserver(() => {
      const r = svg.getBoundingClientRect();
      if (r.width > 0) setU(Math.min(r.width / VIEWBOX[2], r.height / VIEWBOX[3]));
    });
    ro.observe(svg);
    return () => {
      ro.disconnect();
      select(svg).on(".zoom", null);
    };
  }, []);

  useImperativeHandle(ref, () => ({
    fit() {
      if (svgRef.current && zoomRef.current) select(svgRef.current).transition().duration(450).call(zoomRef.current.transform, zoomIdentity);
    },
    zoomTo(id: string) {
      const t = TERRITORIES.find((x) => x.id === id);
      if (!t || !svgRef.current || !zoomRef.current) return;
      const scale = 4;
      select(svgRef.current)
        .transition()
        .duration(450)
        .call(zoomRef.current.transform, zoomIdentity.translate(VIEWBOX[2] / 2 - scale * t.seat[0], VIEWBOX[3] / 2 - scale * t.seat[1]).scale(scale));
    },
  }));

  const factionById = useMemo(() => Object.fromEntries(factions.map((f) => [f.id, f])), [factions]);

  const onHover = useCallback((id: string | null, e?: React.MouseEvent) => {
    setHoverId(id);
    if (e && wrapRef.current) {
      const r = wrapRef.current.getBoundingClientRect();
      setTip({ x: e.clientX - r.left, y: e.clientY - r.top });
    }
  }, []);
  const onSelectCb = useCallback((id: string) => onSelect(id), [onSelect]);

  // Fill = holder's colour over parchment; unclaimed land gets the grey hatch.
  const fills = useMemo(() => {
    const out: Record<string, string> = {};
    for (const t of TERRITORIES) {
      if (t.sea) {
        out[t.id] = WATER;
        continue;
      }
      const holder = holders[t.id];
      const f = factionById[holder];
      if (IS_DANCE && f) out[t.id] = f.color;
      else out[t.id] = holder === "neutral" || !f ? "url(#hatch)" : holderFill(f.color);
    }
    return out;
  }, [holders, factionById]);

  // Occupied: held by someone other than the home faction (and not unclaimed). Ring uses the home colour.
  const occupied = useMemo(
    () =>
      (IS_DANCE ? [] : LAND).filter((t) => controlState(holders[t.id], t.homeFaction) === "occupied" && factionById[t.homeFaction]).map((t) => ({
        id: t.id,
        color: factionById[t.homeFaction].color,
      })),
    [holders, factionById],
  );

  const iconScale = 1 / Math.pow(k, 0.55);
  const labelPx = 12.5; // castle label size in screen pixels
  const labelSize = labelPx / (u * k);
  const regionFade = clamp01((3.4 - k) / 1.4);
  const captionFade = clamp01((5 - k) / 1.5);
  const hovered = hoverId ? TERRITORIES.find((t) => t.id === hoverId) : undefined;
  const hoveredHolder = hovered ? factionById[holders[hovered.id]] : undefined;

  const danceLabels = IS_DANCE
    ? placeLabels(layers.castleLabels ? LAND : LAND.filter((t) => t.id === selectedId || t.id === hoverId), { size: labelSize, iconScale, first: [selectedId, hoverId], places: u * k > 0.35, width: textWidth })
    : [];

  const showLabel = (t: Territory) => {
    if (t.id === selectedId || t.id === hoverId) return true;
    if (!layers.castleLabels) return false;
    // The board game map shows no region names when zoomed out, so its strongholds are named from the start.
    if (IS_BOARD) return t.tier === "fortress" || k >= 1.5;
    return t.tier === "city" || t.tier === "fortress" ? k >= 1.6 : k >= 2.4;
  };

  const shape = (t: Territory) => (
    <TerritoryShape
      key={t.id}
      id={t.id}
      d={TERRITORY_PATHS[t.id]}
      fill={fills[t.id]}
      label={`${describePlace(t)}. ${SIDE_WORD} ${factionById[holders[t.id]]?.name ?? holders[t.id]}`}
      sea={t.sea}
      selected={t.id === selectedId}
      hovered={t.id === hoverId}
      onSelect={onSelectCb}
      onHover={onHover}
    />
  );
  const shallows = CLEAN ? { fill: "#b9d3e2", stroke: "#b9d3e2", strokeWidth: 7 } : { fill: "#c3d2d8", stroke: "#c3d2d8", strokeWidth: 22 };

  return (
    <div className={"map-wrap" + (paintMode ? " painting" : "")} ref={wrapRef}>
      <svg ref={svgRef} className={"map-svg" + (CLEAN ? " board" : "") + (IS_DANCE ? " dance" : "")} viewBox={`0 0 ${VIEWBOX[2]} ${VIEWBOX[3]}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label={`Map: ${CAMPAIGN.name}`} onClick={(e) => e.target === e.currentTarget && onSelect(null)}>
        <defs>
          <radialGradient id="ocean" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#b9c9d0" />
            <stop offset="100%" stopColor="#9fb2bb" />
          </radialGradient>
          <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="#efe4c8" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#8f8a7c" strokeWidth="1.6" />
          </pattern>
          {occupied.map((o) => (
            <clipPath key={o.id} id={`clip-${o.id}`}>
              <path d={TERRITORY_PATHS[o.id]} />
            </clipPath>
          ))}
        </defs>
        <rect x={-2000} y={-2000} width={5000} height={6000} fill={CLEAN ? WATER : "url(#ocean)"} onClick={() => onSelect(null)} />
        <g ref={gRef}>
          {/* sea areas and the borders between them (board game map) */}
          {SEAS.map(shape)}
          <g pointerEvents="none">
            {SEA_BORDERS.map((d, i) => (
              <path key={i} d={d} className="sea-border" vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          {/* coastal shallows, drawn under the land */}
          <g className="shallows" pointerEvents="none">
            {Object.values(REGION_PATHS).map((d, i) => (
              <path key={i} d={d} {...shallows} strokeLinejoin="round" />
            ))}
            <path d={SCENERY} {...shallows} strokeLinejoin="round" />
          </g>

          {/* sea links for islands */}
          <g pointerEvents="none">
            {SEA_LINKS.map(([a, b]) => {
              const ta = TERRITORIES.find((t) => t.id === a)!;
              const tb = TERRITORIES.find((t) => t.id === b)!;
              return <line key={a + b} x1={ta.seat[0]} y1={ta.seat[1]} x2={tb.seat[0]} y2={tb.seat[1]} className="sea-link" vectorEffect="non-scaling-stroke" />;
            })}
          </g>

          {/* unselectable scenery (Skagos) */}
          <path d={SCENERY} className="scenery" vectorEffect="non-scaling-stroke" pointerEvents="none" />

          {/* territories */}
          <g>
            {LAND.map(shape)}
          </g>

          {/* occupied rings: a band in the home faction's colour just inside the border */}
          <g pointerEvents="none">
            {occupied.map((o) => (
              <path key={o.id} d={TERRITORY_PATHS[o.id]} clipPath={`url(#clip-${o.id})`} fill="none" stroke={o.color} strokeWidth={7} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            ))}
          </g>

          <g pointerEvents="none" className="decor">
            {LAKES.map((d, i) => (
              <path key={"l" + i} d={d} className="lake" vectorEffect="non-scaling-stroke" />
            ))}
            {RIVERS.filter((r) => !isWide(r)).map((r, i) => (
              <path key={"r" + i} d={r.d} className={r.size >= 2 ? "river big" : "river"} vectorEffect="non-scaling-stroke" />
            ))}
            {ROADS.map((r, i) => (
              <path key={"d" + i} d={r.d} className="road" vectorEffect="non-scaling-stroke" />
            ))}
            {TREES.map(([x, y], i) => (
              <path key={"t" + i} d={`M${x} ${y + 5}V${y + 1}M${x - 3.6} ${y + 2}L${x} ${y - 6}L${x + 3.6} ${y + 2}Z`} className="tree" vectorEffect="non-scaling-stroke" />
            ))}
            {MOUNTAINS.map(([x, y], i) => (
              <path key={"m" + i} d={IS_BOARD ? `M${x - 7} ${y + 5}L${x} ${y - 6}L${x + 7} ${y + 5}Z` : `M${x - 4.5} ${y + 3}L${x - 1} ${y - 3.5}L${x + 1} ${y - 1}L${x + 2.5} ${y - 3}L${x + 5} ${y + 3}Z`} className="mountain" vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          {/* region borders (thicker than territory borders) */}
          {layers.regionBorders && (
            <g pointerEvents="none">
              {Object.entries(REGION_PATHS).map(([id, d]) => (
                <path key={id} d={d} className="region-border" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          )}

          {/* wide rivers block the way, except at a bridge (board game map) */}
          <g pointerEvents="none">
            {RIVERS.filter(isWide).map((r, i) => (
              <path key={i} d={r.d} className="river wide" vectorEffect="non-scaling-stroke" />
            ))}
            {BRIDGES.map(([x, y], i) => (
              <path key={"b" + i} transform={`translate(${x} ${y})`} d="M-13 5Q0 -9 13 5L13 9Q0 -2 -13 9Z" className="bridge" vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          {/* selection / hover outline, on top of borders */}
          {(selectedId || hoverId) && (
            <g pointerEvents="none">
              {hoverId && hoverId !== selectedId && <path d={TERRITORY_PATHS[hoverId]} className="outline hover" vectorEffect="non-scaling-stroke" />}
              {selectedId && <path d={TERRITORY_PATHS[selectedId]} className="outline select" vectorEffect="non-scaling-stroke" />}
            </g>
          )}

          {/* region names and captions */}
          <g pointerEvents="none" className="region-labels">
            {layers.regionNames &&
              regionFade > 0 &&
              !IS_DANCE &&
              SCENERY_LABELS.map((l) => (
                <text key={l.name} x={l.pos[0]} y={l.pos[1]} textAnchor="middle" className="region-name" fontSize={l.size} letterSpacing={l.size * 0.22} opacity={regionFade * 0.45}>
                  {l.name}
                </text>
              ))}
            {REGIONS.map((r) => {
              const size = r.labelSize ?? 32;
              const [x, y] = r.labelPos;
              const rot = r.labelRotate ? `rotate(${r.labelRotate} ${x} ${y})` : undefined;
              const name = r.name.replace(/^The /, "").toUpperCase();
              return (
                <g key={r.id} transform={rot}>
                  {layers.regionNames && regionFade > 0 && (
                    <text x={x} y={y} textAnchor="middle" className="region-name" fontSize={size} letterSpacing={size * 0.22} opacity={regionFade * 0.7}>
                      {name}
                    </text>
                  )}
                  {layers.regionCaptions && captionFade > 0 && (
                    <text x={x} y={y + Math.max(14, size * 0.55)} textAnchor="middle" className="region-caption" fontSize={Math.max(11, size * 0.4)} opacity={captionFade}>
                      {regionSummary(r, TERRITORIES, holders, factions)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          <IceWall />
          {IS_DANCE && (
            <g pointerEvents="none">
              {SCENERY_LABELS.map((l) => (
                <text key={l.name} x={l.pos[0]} y={l.pos[1]} textAnchor="middle" className="scenery-label" fontSize={Math.min(17, labelSize)}>
                  {l.name}
                </text>
              ))}
            </g>
          )}

          {/* castles */}
          <g pointerEvents="none">
            {LAND.map((t) => (
              <g key={t.id} transform={`translate(${t.seat[0]} ${t.seat[1]}) scale(${iconScale})`}>
                {CLEAN ? <BoardIcon tier={t.tier} ink={IS_DANCE ? inkOf(factionById[holders[t.id]]) : undefined} /> : <CastleIcon tier={t.tier} />}
                {/* the side's first letter, so nobody has to rely on color */}
                {IS_DANCE && holders[t.id] !== "neutral" && (
                  <g className="side-badge" transform={`translate(${t.tier === "fortress" ? 20 : 18} -3)`} style={{ fill: inkOf(factionById[holders[t.id]])[0] }}>
                    <circle r={5.5} />
                    <text y={3} textAnchor="middle">
                      {factionById[holders[t.id]]?.name[0]}
                    </text>
                  </g>
                )}
              </g>
            ))}
            {Object.entries(PORTS).map(([id, [x, y]]) => (
              <g key={"port-" + id} transform={`translate(${x} ${y}) scale(${iconScale})`} className="port">
                <circle r={9} />
                <path d="M0 -3V5.5M-3 -1H3M-5 1.5Q-4 5.5 0 5.5Q4 5.5 5 1.5" />
                <circle cy={-4.6} r={1.6} className="ring" />
              </g>
            ))}
            {/* a held sea shows a ship in its holder's color */}
            {SEAS.map((t) => {
              const f = factionById[holders[t.id]];
              if (!f || f.id === "neutral") return null;
              const beside = SHIP_BESIDE.includes(t.id);
              const dx = beside && showLabel(t) ? t.name.length * labelSize * 0.27 + 14 * iconScale : 0;
              const dy = beside ? -labelSize * 0.3 : 15 * iconScale;
              return (
                <g key={"ship-" + t.id} transform={`translate(${t.seat[0] + dx} ${t.seat[1] + dy}) scale(${iconScale})`} className="ship">
                  <circle r={11} fill={f.color} />
                  <path d="M-6.5 3H6.5L4.5 6.5H-4.5ZM-.6 -7V2H-5.5ZM1 -5V2H5Z" />
                </g>
              );
            })}
          </g>

          {/* castle names */}
          <g pointerEvents="none" className="castle-labels">
            {danceLabels.map(({ area, name, size, x, anchor, nameY, place }) => {
              const [fill, stroke] = inkOf(factionById[holders[area.id]]);
              const common = { x, textAnchor: anchor, strokeWidth: size * 0.28, style: { fill, stroke } };
              return (
                <g key={area.id} data-area={area.id}>
                  <text {...common} y={nameY} fontSize={size} className={area.tier === "fortress" ? "castle-label stronghold" : "castle-label"}>
                    {name}
                  </text>
                  {place && (
                    <text {...common} y={place.y} fontSize={place.size} className="castle-label place">
                      {area.name}
                    </text>
                  )}
                </g>
              );
            })}
            {(IS_DANCE ? [] : TERRITORIES.filter(showLabel)).map((t) => (
              <text
                key={t.id}
                x={t.seat[0]}
                y={t.sea ? t.seat[1] : t.seat[1] + (t.tier === "city" ? 16 : t.tier === "none" ? 3 : 13 - (IS_BOARD ? 4 : 0)) * iconScale + labelSize * 0.9}
                textAnchor="middle"
                fontSize={labelSize}
                strokeWidth={labelSize * 0.28}
                className={t.sea ? "sea-label" : "castle-label"}
              >
                {t.name}
              </text>
            ))}
          </g>
        </g>
      </svg>

      {hovered && (
        <div className="tooltip" style={{
            left: tip.x + 14 + 240 > (wrapRef.current?.clientWidth ?? Infinity) ? Math.max(0, tip.x - 254) : tip.x + 14,
            top: tip.y + 14 + 120 > (wrapRef.current?.clientHeight ?? Infinity) ? Math.max(0, tip.y - 134) : tip.y + 14,
          }} role="tooltip">
          <strong>{hovered.name}</strong>
          {hovered.seatHouse && <div>{hovered.seatHouse}</div>}
          <div>{hovered.sea ? "Sea" : REGIONS.find((r) => r.id === hovered.region)?.name}</div>
          <div>
            {SIDE_WORD} <b>{hoveredHolder?.name ?? holders[hovered.id]}</b>
          </div>
          {!hovered.sea && !CAMPAIGN.teams && <div className="muted">{controlState(holders[hovered.id], hovered.homeFaction)}</div>}
        </div>
      )}
    </div>
  );
});
