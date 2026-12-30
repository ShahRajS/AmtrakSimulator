"use client";

import { useMemo, useState } from "react";
import {
  CITIES,
  CITY_MAP,
  MAP_HEIGHT,
  MAP_WIDTH,
  PLAYER_COLOR_META,
  ROUTE_POINTS,
  ROUTES,
  TRAIN_CARD_META,
} from "@/lib/game/data";
import {
  RAIL_ART_BASE_MAP,
  RAIL_ART_DEFS_INNER,
  RAIL_ART_FRAME,
  RAIL_ART_ORNAMENTS,
} from "@/lib/game/railArtLayers";
import type {
  DestinationTicket,
  PlayerColor,
  RouteColor,
  RouteDef,
  SanitizedPlayer,
} from "@/lib/game/types";

interface UsaMapBoardProps {
  claimedRoutes: Record<string, string>;
  players: SanitizedPlayer[];
  claimableRouteIds: Set<string>;
  closedRouteIds: Set<string>;
  isMyTurnIdle: boolean;
  highlightedTicket: DestinationTicket | null;
  onSelectRoute: (route: RouteDef) => void;
}

interface CarSlot {
  x: number;
  y: number;
  angleDeg: number;
  width: number;
}

/** Exact Freight & Fare hex fills from RailGameArt.html */
const ROUTE_HEX: Record<
  RouteColor,
  { fill: string; label: string; symbol: string }
> = {
  pink: {
    fill: TRAIN_CARD_META.pink.hex,
    label: "Amethyst (Pink)",
    symbol: TRAIN_CARD_META.pink.symbol,
  },
  white: {
    fill: TRAIN_CARD_META.white.hex,
    label: "Ivory (White)",
    symbol: TRAIN_CARD_META.white.symbol,
  },
  blue: {
    fill: TRAIN_CARD_META.blue.hex,
    label: "Harbor (Blue)",
    symbol: TRAIN_CARD_META.blue.symbol,
  },
  yellow: {
    fill: TRAIN_CARD_META.yellow.hex,
    label: "Brass (Yellow)",
    symbol: TRAIN_CARD_META.yellow.symbol,
  },
  orange: {
    fill: TRAIN_CARD_META.orange.hex,
    label: "Copper (Orange)",
    symbol: TRAIN_CARD_META.orange.symbol,
  },
  black: {
    fill: TRAIN_CARD_META.black.hex,
    label: "Soot (Black)",
    symbol: TRAIN_CARD_META.black.symbol,
  },
  red: {
    fill: TRAIN_CARD_META.red.hex,
    label: "Oxblood (Red)",
    symbol: TRAIN_CARD_META.red.symbol,
  },
  green: {
    fill: TRAIN_CARD_META.green.hex,
    label: "Moss (Green)",
    symbol: TRAIN_CARD_META.green.symbol,
  },
  gray: {
    fill: "#9c8f78",
    label: "Any color",
    symbol: "·",
  },
};

function computeRouteGeometry(route: RouteDef): {
  pathD: string;
  slots: CarSlot[];
} {
  const from = CITY_MAP[route.from];
  const to = CITY_MAP[route.to];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;

  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;

  // Offset double routes cleanly apart on the 1800x1240 canvas
  const parallelShift = (route.doubleOffset ?? 0) * 10.5;
  const curveAmt = route.curve ?? 0;

  const pad = Math.min(24, dist * 0.22);
  const sx = from.x + ux * pad + nx * parallelShift;
  const sy = from.y + uy * pad + ny * parallelShift;
  const ex = to.x - ux * pad + nx * parallelShift;
  const ey = to.y - uy * pad + ny * parallelShift;

  const mx = (sx + ex) / 2 + nx * curveAmt;
  const my = (sy + ey) / 2 + ny * curveAmt;

  const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

  const approxLen =
    Math.hypot(mx - sx, my - sy) + Math.hypot(ex - mx, ey - my);
  const usableLen = Math.max(34, approxLen);
  const gap = 6.5;
  const slotWidth = Math.max(
    18,
    Math.min(44, (usableLen - gap * (route.length - 1)) / route.length)
  );

  const slots: CarSlot[] = [];
  for (let i = 0; i < route.length; i++) {
    const t = (i + 0.5) / route.length;
    const inv = 1 - t;
    const x = inv * inv * sx + 2 * inv * t * mx + t * t * ex;
    const y = inv * inv * sy + 2 * inv * t * my + t * t * ey;
    const tx = 2 * inv * (mx - sx) + 2 * t * (ex - mx);
    const ty = 2 * inv * (my - sy) + 2 * t * (ey - my);
    const angleDeg = (Math.atan2(ty, tx) * 180) / Math.PI;
    slots.push({ x, y, angleDeg, width: slotWidth });
  }

  return { pathD, slots };
}

const FULL_DEFS_HTML =
  RAIL_ART_DEFS_INNER +
  `<filter id="claimBrassGlow" x="-35%" y="-35%" width="170%" height="170%">
    <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#d49e2a" flood-opacity="0.95" />
  </filter>
  <filter id="trainDrop" x="-25%" y="-25%" width="150%" height="150%">
    <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#1a1109" flood-opacity="0.58" />
  </filter>`;

export function UsaMapBoard({
  claimedRoutes,
  players,
  claimableRouteIds,
  closedRouteIds,
  isMyTurnIdle,
  highlightedTicket,
  onSelectRoute,
}: UsaMapBoardProps) {
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);

  const playerById = useMemo(() => {
    const map: Record<string, SanitizedPlayer> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const routeGeometries = useMemo(() => {
    const map: Record<string, { pathD: string; slots: CarSlot[] }> = {};
    for (const route of ROUTES) {
      map[route.id] = computeRouteGeometry(route);
    }
    return map;
  }, []);

  const hoveredRoute = hoveredRouteId
    ? ROUTES.find((r) => r.id === hoveredRouteId) ?? null
    : null;

  const highlightedCityIds = useMemo(() => {
    if (!highlightedTicket) return new Set<string>();
    return new Set([highlightedTicket.from, highlightedTicket.to]);
  }, [highlightedTicket]);

  const ticketArcD = useMemo(() => {
    if (!highlightedTicket) return null;
    const a = CITY_MAP[highlightedTicket.from];
    const b = CITY_MAP[highlightedTicket.to];
    if (!a || !b) return null;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - 75;
    return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
  }, [highlightedTicket]);

  return (
    <div className="overflow-hidden rounded-xl border-[2.5px] border-[#2a1d10] bg-[#d3b981] shadow-[0_18px_48px_rgba(10,6,2,0.65)]">
      {/* Top Antique Brass Map Inspector Bar */}
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b-2 border-[#2a1d10] bg-gradient-to-r from-[#2c2015] via-[#3a2a1b] to-[#2c2015] px-4 py-1.5 text-xs">
        <div className="flex items-center gap-2 text-[#d6c398]">
          <span className="font-display text-base tracking-wide text-[#efe1bd]">
            The Iron Frontier
          </span>
          <span className="hidden sm:inline italic text-[#c9a352]">
            —{" "}
            {isMyTurnIdle
              ? "Select a highlighted route to lay your rails"
              : "Hover any route to inspect its fare"}
          </span>
        </div>

        <div className="min-h-5 text-right font-medium text-[#f1e4c2]">
          {hoveredRoute ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <strong className="font-display text-sm text-[#efe1bd]">
                {CITY_MAP[hoveredRoute.from].name} –{" "}
                {CITY_MAP[hoveredRoute.to].name}
              </strong>
              <span className="text-[#e7bc65] tabular-nums">
                ({hoveredRoute.length} car{hoveredRoute.length === 1 ? "" : "s"}{" "}
                · +{ROUTE_POINTS[hoveredRoute.length]} pts)
              </span>
              <span className="text-[#d6c398]">
                · {ROUTE_HEX[hoveredRoute.color].label}
              </span>
              {claimedRoutes[hoveredRoute.id] ? (
                <span className="rounded border border-[#8a6424] bg-[#1e150e] px-1.5 py-0.5 text-[11px] text-[#f1e4c2]">
                  Claimed by {playerById[claimedRoutes[hoveredRoute.id]]?.name}
                </span>
              ) : closedRouteIds.has(hoveredRoute.id) ? (
                <span className="rounded bg-[#7a2a1e] px-1.5 py-0.5 text-[11px] text-[#f7eed7]">
                  Closed double track
                </span>
              ) : claimableRouteIds.has(hoveredRoute.id) ? (
                <span className="rounded bg-[#4d6138] px-1.5 py-0.5 text-[11px] text-[#f7eed7]">
                  Click to claim
                </span>
              ) : null}
            </span>
          ) : highlightedTicket ? (
            <span className="font-display text-sm text-[#f2c86b]">
              Ticket: {CITY_MAP[highlightedTicket.from].name} →{" "}
              {CITY_MAP[highlightedTicket.to].name} (+{highlightedTicket.points}{" "}
              pts)
            </span>
          ) : (
            <span className="text-[#d6c398]">
              36 Stations · 100 Routes · USA Edition
            </span>
          )}
        </div>
      </div>

      {/* Authentic 1800x1240 RailGameArt.html Master Board */}
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label="The Iron Frontier antique railway map of North America with 36 cities and 100 routes"
        className="block h-auto w-full select-none"
        style={{ fontFamily: "var(--font-display), 'IM Fell English', serif" }}
      >
        {/* RailGameArt.html <defs> + Interactive Glow Filters */}
        <defs dangerouslySetInnerHTML={{ __html: FULL_DEFS_HTML }} />

        {/* Layer 1: Authentic Parchment, Ocean Waves, Coastlines, Mountains, Forests, Rivers, Lakes & Region Labels */}
        <g dangerouslySetInnerHTML={{ __html: RAIL_ART_BASE_MAP }} />

        {/* Layer 2: Interactive 100 Ticket to Ride USA Routes in Authentic Woodblock Sleeve Style */}
        <g>
          {ROUTES.map((route) => {
            const geom = routeGeometries[route.id];
            const ownerId = claimedRoutes[route.id];
            const owner = ownerId ? playerById[ownerId] : null;
            const ownerColor: PlayerColor | null = owner?.color ?? null;
            const isClaimable = isMyTurnIdle && claimableRouteIds.has(route.id);
            const isClosed = closedRouteIds.has(route.id);
            const isHovered = hoveredRouteId === route.id;
            const style = ROUTE_HEX[route.color];

            return (
              <g
                key={route.id}
                role={isClaimable ? "button" : undefined}
                tabIndex={isClaimable ? 0 : undefined}
                aria-label={`${CITY_MAP[route.from].name} to ${
                  CITY_MAP[route.to].name
                }, length ${route.length}, ${style.label}${
                  owner
                    ? `, claimed by ${owner.name}`
                    : isClaimable
                    ? ", claimable"
                    : ""
                }`}
                className={isClaimable ? "cursor-pointer" : "cursor-default"}
                onMouseEnter={() => setHoveredRouteId(route.id)}
                onMouseLeave={() =>
                  setHoveredRouteId((cur) => (cur === route.id ? null : cur))
                }
                onClick={() => {
                  if (isClaimable) onSelectRoute(route);
                }}
                onKeyDown={(e) => {
                  if (isClaimable && e.key === "Enter") {
                    e.preventDefault();
                    onSelectRoute(route);
                  }
                  if (isClaimable && e.key === " ") {
                    e.preventDefault();
                  }
                }}
                onKeyUp={(e) => {
                  if (isClaimable && e.key === " ") {
                    e.preventDefault();
                    onSelectRoute(route);
                  }
                }}
                opacity={isClosed && !owner ? 0.34 : 1}
                filter={
                  owner
                    ? "url(#trainDrop)"
                    : isClaimable && isHovered
                    ? "url(#claimBrassGlow)"
                    : undefined
                }
              >
                {/* Wide invisible hit target for effortless clicking/tapping */}
                <path
                  d={geom.pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="24"
                />

                {/* Dashed sepia track bed (exact RailGameArt.html motif) */}
                <path
                  d={geom.pathD}
                  fill="none"
                  stroke={isClaimable && isHovered ? "#7a2a1e" : "#2a1d10"}
                  strokeWidth={isClaimable && isHovered ? "3.2" : "1.8"}
                  strokeDasharray="3 4"
                  opacity={owner ? 0.85 : 0.72}
                />

                {/* Claimable brass under-glow indicator */}
                {isClaimable && !owner && (
                  <path
                    d={geom.pathD}
                    fill="none"
                    stroke="#d9a432"
                    strokeOpacity={isHovered ? 0.85 : 0.42}
                    strokeWidth={isHovered ? "20" : "15"}
                    strokeLinecap="round"
                  />
                )}

                {/* Discrete Train Car Slots (1 to 6) */}
                {geom.slots.map((slot, idx) => {
                  const outerH = owner ? 18 : isHovered && isClaimable ? 17.5 : 15;
                  const innerH = outerH - 5.5;

                  if (ownerColor) {
                    const pMeta = PLAYER_COLOR_META[ownerColor];
                    return (
                      <g
                        key={idx}
                        transform={`translate(${slot.x.toFixed(1)}, ${slot.y.toFixed(
                          1
                        )}) rotate(${slot.angleDeg.toFixed(1)})`}
                      >
                        {/* Claimed Heritage Train Car Body */}
                        <rect
                          x={-slot.width / 2}
                          y={-outerH / 2}
                          width={slot.width}
                          height={outerH}
                          rx="3.5"
                          fill={pMeta.hex}
                          stroke="#2a1d10"
                          strokeWidth="2"
                        />
                        {/* Inner brass trim frame */}
                        <rect
                          x={-slot.width / 2 + 2.5}
                          y={-outerH / 2 + 2.5}
                          width={Math.max(4, slot.width - 5)}
                          height={outerH - 5}
                          rx="1.5"
                          fill="none"
                          stroke="#f1e4c2"
                          strokeOpacity="0.6"
                          strokeWidth="1.1"
                        />
                        {/* Center Brass Roof Rivet */}
                        <circle
                          cx="0"
                          cy="0"
                          r="2.4"
                          fill="#f1e4c2"
                          stroke="#2a1d10"
                          strokeWidth="0.9"
                        />
                      </g>
                    );
                  }

                  // Unclaimed Route Slot: exact RailGameArt.html double-rect parchment sleeve + heritage dye core!
                  return (
                    <g
                      key={idx}
                      transform={`translate(${slot.x.toFixed(1)}, ${slot.y.toFixed(
                        1
                      )}) rotate(${slot.angleDeg.toFixed(1)})`}
                    >
                      <rect
                        x={-slot.width / 2}
                        y={-outerH / 2}
                        width={slot.width}
                        height={outerH}
                        rx="2.5"
                        fill={isClaimable && isHovered ? "#fbf1d6" : "#f1e4c2"}
                        stroke={isClaimable ? "#7a2a1e" : "#2a1d10"}
                        strokeWidth={isClaimable ? "1.9" : "1.4"}
                      />
                      <rect
                        x={-slot.width / 2 + 3}
                        y={-innerH / 2}
                        width={Math.max(4, slot.width - 6)}
                        height={innerH}
                        fill={style.fill}
                        stroke="#8a6424"
                        strokeWidth="0.9"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Highlighted Destination Ticket Sightline Arc */}
        {ticketArcD && (
          <path
            d={ticketArcD}
            fill="none"
            stroke="#7a2a1e"
            strokeWidth="5"
            strokeDasharray="11 8"
            strokeLinecap="round"
            opacity="0.92"
            pointerEvents="none"
          />
        )}

        {/* Layer 3: All 36 Cities in Authentic RailGameArt.html Brass-Ring Station Medallions */}
        <g pointerEvents="none">
          {CITIES.map((city) => {
            const isHighlighted = highlightedCityIds.has(city.id);
            const dx = city.labelDx ?? 0;
            const dy = city.labelDy ?? -22;
            const anchor = city.labelAnchor ?? "middle";

            return (
              <g key={city.id} transform={`translate(${city.x}, ${city.y})`}>
                {isHighlighted && (
                  <>
                    <circle
                      r="27"
                      fill="#7a2a1e"
                      fillOpacity="0.22"
                      stroke="#7a2a1e"
                      strokeWidth="3.5"
                    />
                    <circle
                      r="19"
                      fill="none"
                      stroke="#c9a352"
                      strokeWidth="3"
                    />
                  </>
                )}

                {/* Exact RailGameArt.html 3-ring brass station medallion */}
                <circle
                  r={isHighlighted ? 14 : 11.5}
                  fill="#e9d7a6"
                  stroke="#2a1d10"
                  strokeWidth="2"
                />
                <circle
                  r={isHighlighted ? 10 : 8}
                  fill="none"
                  stroke="#8a6424"
                  strokeWidth="2.8"
                  strokeDasharray="3 2"
                />
                <circle
                  r={isHighlighted ? 5.5 : 4.5}
                  fill="#7a2a1e"
                  stroke="#2a1d10"
                  strokeWidth="1"
                />

                {/* Authentic IM Fell English City Label with Parchment Halo */}
                <text
                  x={dx}
                  y={dy}
                  textAnchor={anchor}
                  fontSize={isHighlighted ? "22" : "18.5"}
                  fill={isHighlighted ? "#7a2a1e" : "#2a1d10"}
                  stroke="#e6d4a8"
                  strokeWidth="4.5"
                  paintOrder="stroke"
                  strokeLinejoin="round"
                >
                  {city.name}
                </text>
              </g>
            );
          })}
        </g>

        {/* Layer 4: Compass Rose, Clipper Ship, Sea Serpent, Freight & Fare Legend, Title Scroll */}
        <g
          pointerEvents="none"
          dangerouslySetInnerHTML={{ __html: RAIL_ART_ORNAMENTS }}
        />

        {/* Layer 5: Parchment Noise/Grain & Laurel Brass-Riveted Master Frame */}
        <g
          pointerEvents="none"
          dangerouslySetInnerHTML={{ __html: RAIL_ART_FRAME }}
        />
      </svg>
    </div>
  );
}
