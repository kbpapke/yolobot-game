"use client";
import { useEffect, useRef, useState } from "react";
import { WheelSegment, WheelPhase, SpinResult } from "@/types";
import { buildWheelSegments } from "@/lib/wheel/geometry";
import { PlayerBet } from "@/types";

const CX = 250;
const CY = 250;
const R = 210;
const INNER_R = 60; // donut hole
const LABEL_R = 155;

interface Props {
  bets: PlayerBet[];
  wheelPhase: WheelPhase;
  spinResult: SpinResult | null;
  targetRotation: number;
  totalPot: number;
}

export function SpinningWheel({ bets, wheelPhase, spinResult, targetRotation, totalPot }: Props) {
  const [displayRotation, setDisplayRotation] = useState(0);
  const prevPhaseRef = useRef<WheelPhase>("idle");

  const segments = buildWheelSegments(bets, CX, CY, R, LABEL_R);

  useEffect(() => {
    if (wheelPhase === "spinning" && prevPhaseRef.current !== "spinning") {
      setDisplayRotation(targetRotation);
    }
    prevPhaseRef.current = wheelPhase;
  }, [wheelPhase, targetRotation]);

  const isSpinning = wheelPhase === "spinning";

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer glow ring */}
      <div
        className={`absolute rounded-full transition-all duration-1000 ${
          isSpinning
            ? "opacity-100 scale-110"
            : "opacity-40 scale-100"
        }`}
        style={{
          width: 520,
          height: 520,
          background: "radial-gradient(circle, transparent 40%, #00ff8720 70%, transparent 100%)",
          filter: isSpinning ? "blur(8px)" : "blur(4px)",
        }}
      />

      {/* Pointer / needle at top */}
      <div className="absolute z-20 flex flex-col items-center" style={{ top: 6, left: "50%", transform: "translateX(-50%)" }}>
        <div
          className="w-0 h-0"
          style={{
            borderLeft: "10px solid transparent",
            borderRight: "10px solid transparent",
            borderTop: "24px solid #00ff87",
            filter: "drop-shadow(0 0 8px #00ff87)",
          }}
        />
      </div>

      {/* SVG Wheel */}
      <svg
        width={500}
        height={500}
        viewBox="0 0 500 500"
        className="relative z-10"
        style={{
          transform: `rotate(${displayRotation}deg)`,
          transition: isSpinning
            ? "transform 5.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
            : "none",
        }}
      >
        {/* Outer border ring */}
        <circle
          cx={CX}
          cy={CY}
          r={R + 4}
          fill="none"
          stroke="#1a1a2e"
          strokeWidth={8}
        />

        {/* Segments */}
        {segments.length === 0 ? (
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="#0e0e1a"
            stroke="#1a1a2e"
            strokeWidth={2}
          />
        ) : (
          segments.map((seg, i) => (
            <WheelSlice key={seg.player} segment={seg} totalSegments={segments.length} />
          ))
        )}

        {/* Inner donut hole */}
        <circle cx={CX} cy={CY} r={INNER_R} fill="#080810" />
        <circle cx={CX} cy={CY} r={INNER_R} fill="none" stroke="#1a1a2e" strokeWidth={2} />

        {/* Tick marks on outer ring */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => {
          const inner = polarToCartesian(CX, CY, R - 8, angle);
          const outer = polarToCartesian(CX, CY, R + 2, angle);
          return (
            <line
              key={angle}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#1a1a2e"
              strokeWidth={2}
            />
          );
        })}
      </svg>

      {/* Center overlay: pot or winner */}
      <div className="absolute z-20 flex flex-col items-center justify-center" style={{ width: INNER_R * 2 - 8, height: INNER_R * 2 - 8 }}>
        {wheelPhase === "landed" && spinResult ? (
          <div className="flex flex-col items-center animate-winner-pop">
            <span className="text-[10px] text-neon-green font-mono uppercase tracking-widest">winner</span>
            <span className="text-xs font-mono text-white truncate max-w-[90px] text-center" style={{ color: spinResult.winnerSegment.colorHex }}>
              {spinResult.winnerSegment.displayName}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">pot</span>
            <span className="text-sm font-mono font-bold text-white">
              {totalPot > 0 ? `${totalPot.toFixed(2)}` : "—"}
            </span>
            {totalPot > 0 && <span className="text-[10px] text-gray-500 font-mono">SOL</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function WheelSlice({ segment, totalSegments }: { segment: WheelSegment; totalSegments: number }) {
  const showLabel = segment.percentage > (totalSegments > 6 ? 8 : 5);
  const { labelX, labelY } = segment;

  return (
    <g>
      <path
        d={segment.arcPath}
        fill={segment.colorHex}
        fillOpacity={segment.isMe ? 1 : 0.85}
        stroke="#080810"
        strokeWidth={1.5}
        style={{
          filter: segment.isMe ? `drop-shadow(0 0 6px ${segment.colorHex})` : "none",
        }}
      />
      {/* Bright border for "me" */}
      {segment.isMe && (
        <path
          d={segment.arcPath}
          fill="none"
          stroke={segment.colorHex}
          strokeWidth={3}
          opacity={0.8}
        />
      )}
      {/* Label */}
      {showLabel && (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#000"
          fontSize={segment.percentage > 20 ? 12 : 10}
          fontFamily="monospace"
          fontWeight="bold"
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          {segment.percentage.toFixed(0)}%
        </text>
      )}
    </g>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}
