"use client";
import { SpinResult } from "@/types";

interface Props {
  spinResult: SpinResult | null;
  show: boolean;
  pot: number;
}

export function WinnerOverlay({ spinResult, show, pot }: Props) {
  if (!show || !spinResult) return null;

  const { winnerSegment } = spinResult;

  return (
    <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
      <div
        className="flex flex-col items-center gap-3 px-8 py-6 rounded-2xl animate-winner-pop"
        style={{
          background: `${winnerSegment.colorHex}15`,
          border: `2px solid ${winnerSegment.colorHex}`,
          boxShadow: `0 0 40px ${winnerSegment.colorHex}60, inset 0 0 40px ${winnerSegment.colorHex}10`,
          backdropFilter: "blur(8px)",
        }}
      >
        <div className="text-4xl">🏆</div>
        <div className="text-xs font-mono text-gray-400 uppercase tracking-widest">
          Round Winner
        </div>
        <div
          className="text-xl font-mono font-black"
          style={{ color: winnerSegment.colorHex, textShadow: `0 0 20px ${winnerSegment.colorHex}` }}
        >
          {winnerSegment.displayName}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-mono font-bold text-white">
            +{(pot * (1 - 0.02)).toFixed(2)} SOL
          </span>
        </div>
        <div
          className="text-xs font-mono px-3 py-1 rounded-full"
          style={{ background: `${winnerSegment.colorHex}25`, color: winnerSegment.colorHex }}
        >
          Had {winnerSegment.percentage.toFixed(1)}% odds
        </div>
      </div>
    </div>
  );
}
