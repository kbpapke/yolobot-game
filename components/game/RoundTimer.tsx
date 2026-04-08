"use client";
import { useEffect, useRef, useState } from "react";
import { RoundPhase } from "@/types";
import { ROUND_DURATION_SLOTS, SLOT_MS } from "@/constants";

interface Props {
  phase: RoundPhase;
  startSlot: number;
  endSlot: number;
}

export function RoundTimer({ phase, startSlot, endSlot }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const totalMs = ROUND_DURATION_SLOTS * SLOT_MS;
      const startMs = startSlot * SLOT_MS;
      const elapsed = Date.now() - startMs;
      const remaining = Math.max(0, totalMs - elapsed);
      setSecondsLeft(Math.ceil(remaining / 1000));
      rafRef.current = requestAnimationFrame(tick);
    };

    if (phase === "open" || phase === "closing") {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      setSecondsLeft(0);
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, startSlot]);

  const progress = Math.min(1, secondsLeft / 60);
  const circumference = 2 * Math.PI * 40;
  const strokeDash = circumference * progress;

  const colorClass =
    secondsLeft > 30
      ? "#00ff87"
      : secondsLeft > 10
      ? "#ffe600"
      : "#ff2d78";

  const phaseLabel =
    phase === "spinning"
      ? "SPINNING"
      : phase === "complete"
      ? "COMPLETE"
      : phase === "closing"
      ? "CLOSING"
      : phase === "idle"
      ? "WAITING"
      : "OPEN";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center">
        {/* Circular progress */}
        <svg width={100} height={100} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle cx={50} cy={50} r={40} fill="none" stroke="#1a1a2e" strokeWidth={6} />
          {/* Progress */}
          <circle
            cx={50}
            cy={50}
            r={40}
            fill="none"
            stroke={colorClass}
            strokeWidth={6}
            strokeDasharray={`${strokeDash} ${circumference}`}
            strokeLinecap="round"
            style={{
              transition: "stroke-dasharray 1s linear, stroke 0.5s ease",
              filter: `drop-shadow(0 0 4px ${colorClass})`,
            }}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {phase === "spinning" || phase === "complete" || phase === "idle" ? (
            <span
              className="text-[11px] font-mono font-bold tracking-widest uppercase"
              style={{ color: colorClass }}
            >
              {phaseLabel}
            </span>
          ) : (
            <>
              <span
                className="text-2xl font-mono font-bold leading-none"
                style={{ color: colorClass, textShadow: `0 0 8px ${colorClass}` }}
              >
                {secondsLeft}
              </span>
              <span className="text-[10px] text-gray-500 font-mono">sec</span>
            </>
          )}
        </div>
      </div>

      {/* Phase badge */}
      <div
        className="px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-widest uppercase border"
        style={{
          borderColor: colorClass,
          color: colorClass,
          boxShadow: `0 0 8px ${colorClass}40`,
          background: `${colorClass}15`,
        }}
      >
        {phaseLabel}
      </div>
    </div>
  );
}
