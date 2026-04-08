"use client";
import { PlayerBet } from "@/types";

interface Props {
  bets: PlayerBet[];
  totalPot: number;
  winner: string | null;
}

export function PlayerBets({ bets, totalPot, winner }: Props) {
  const sorted = [...bets].sort((a, b) => b.amount - a.amount);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest">
          Players
        </h3>
        <span className="text-xs font-mono text-gray-500">
          {bets.length} / {totalPot.toFixed(2)} SOL
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 min-h-0 pr-1 custom-scrollbar">
        {sorted.length === 0 ? (
          <div className="text-center text-gray-600 text-xs font-mono py-8">
            waiting for bets...
          </div>
        ) : (
          sorted.map((bet) => {
            const percentage = totalPot > 0 ? (bet.amount / totalPot) * 100 : 0;
            const isWinner = winner === bet.player;

            return (
              <div
                key={bet.player}
                className={`relative rounded-lg overflow-hidden transition-all duration-300 ${
                  isWinner ? "scale-[1.02]" : ""
                }`}
                style={{
                  background: isWinner ? `${bet.colorHex}22` : "#0e0e1a",
                  border: `1px solid ${isWinner ? bet.colorHex : "#1a1a2e"}`,
                  boxShadow: isWinner ? `0 0 12px ${bet.colorHex}60` : "none",
                }}
              >
                {/* Progress bar background */}
                <div
                  className="absolute inset-0 opacity-10 transition-all duration-1000"
                  style={{
                    width: `${percentage}%`,
                    background: bet.colorHex,
                  }}
                />

                <div className="relative flex items-center gap-2 px-3 py-2">
                  {/* Color dot */}
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      background: bet.colorHex,
                      boxShadow: `0 0 6px ${bet.colorHex}`,
                    }}
                  />

                  {/* Name */}
                  <span
                    className={`text-xs font-mono flex-1 truncate ${
                      bet.isMe ? "font-bold" : "text-gray-300"
                    }`}
                    style={{ color: bet.isMe ? bet.colorHex : undefined }}
                  >
                    {bet.displayName}
                    {bet.isMe && (
                      <span className="ml-1 text-[10px] text-gray-500">(you)</span>
                    )}
                  </span>

                  {/* Amount */}
                  <span className="text-xs font-mono font-bold text-white">
                    {bet.amount.toFixed(2)}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500">SOL</span>

                  {/* Odds */}
                  <span
                    className="text-[10px] font-mono ml-1"
                    style={{ color: bet.colorHex }}
                  >
                    {percentage.toFixed(1)}%
                  </span>

                  {/* Winner crown */}
                  {isWinner && (
                    <span className="ml-1 animate-winner-pop">👑</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
