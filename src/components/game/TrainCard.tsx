"use client";

import { TRAIN_CARD_META } from "@/lib/game/data";
import type { TrainColor } from "@/lib/game/types";

interface TrainCardProps {
  color: TrainColor;
  count?: number;
  disabled?: boolean;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Vintage Brass & Soot Freight Slip card inspired by RailGameArt.html's
 * Freight and Fare swatches: parchment sleeve (#f1e4c2), sepia ink border (#2a1d10),
 * brass inner rule (#8a6424), and muted heritage color band.
 */
export function TrainCard({
  color,
  count,
  disabled = false,
  selected = false,
  compact = false,
  onClick,
  ariaLabel,
}: TrainCardProps) {
  const meta = TRAIN_CARD_META[color];
  const isLoco = color === "locomotive";

  const swatchStyle: React.CSSProperties = isLoco
    ? {
        background:
          "linear-gradient(135deg, #8e2f25 0%, #c39a2f 28%, #4d6138 55%, #35566b 78%, #6b4266 100%)",
      }
    : {
        backgroundColor: meta.hex,
      };

  const inner = (
    <div
      className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg border-[1.5px] bg-[#f1e4c2] transition ${
        compact ? "px-2.5 py-2" : "px-3 py-2.5"
      } ${
        selected
          ? "border-[#7a2a1e] ring-2 ring-[#7a2a1e]/70"
          : "border-[#2a1d10]"
      } ${disabled ? "opacity-45" : "shadow-[0_2px_6px_rgba(42,29,16,0.22)]"}`}
      style={{
        boxShadow: selected
          ? undefined
          : "inset 0 0 0 2px #f1e4c2, inset 0 0 0 3px rgba(138, 100, 36, 0.55)",
      }}
    >
      <div className="relative z-10 flex min-w-0 items-center gap-2.5">
        {/* Heritage Freight Color Swatch (matches Freight & Fare legend blocks) */}
        <span
          style={swatchStyle}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#2a1d10] text-sm font-bold shadow-inner"
          aria-hidden="true"
        >
          <span
            style={{ color: meta.text }}
            className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
          >
            {meta.symbol}
          </span>
        </span>

        <div className="min-w-0 text-left leading-tight">
          <div className="truncate font-display text-[15px] leading-snug text-[#2a1d10]">
            {meta.label}
          </div>
          <div className="truncate text-[11px] font-medium text-[#59442b]">
            {meta.carName}
          </div>
        </div>
      </div>

      {typeof count === "number" && (
        <span className="relative z-10 ml-2 inline-flex min-w-7 shrink-0 items-center justify-center rounded-md border border-[#8a6424] bg-[#2a1d10] px-2 py-0.5 font-mono text-xs font-bold text-[#f1e4c2] tabular-nums">
          ×{count}
        </span>
      )}
    </div>
  );

  if (!onClick) {
    return inner;
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel ?? `${meta.label} (${meta.carName}) card`}
      className="block w-full text-left transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:hover:translate-y-0 cursor-pointer"
    >
      {inner}
    </button>
  );
}
