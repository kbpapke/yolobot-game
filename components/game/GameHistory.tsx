"use client";
import { HistoryEntry } from "@/types";
import { truncateAddress } from "@/lib/utils/address";

interface Props {
  history: HistoryEntry[];
}

export function GameHistory({ history }: Props) {
  return (
    <div className="flex flex-col h-full">
      <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-3">
        Round History
      </h3>

      <div className="flex-1 overflow-y-auto space-y-1 min-h-0 custom-scrollbar">
        {history.length === 0 ? (
          <div className="text-center text-gray-600 text-xs font-mono py-6">
            no rounds yet
          </div>
        ) : (
          history.map((entry) => (
            <div
              key={`${entry.roundId}-${entry.timestamp}`}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-dark-surface border border-dark-border animate-slide-up text-xs font-mono"
            >
              {/* Round ID */}
              <span className="text-gray-600 w-8 text-[10px]">#{entry.roundId}</span>

              {/* Winner dot + name */}
              <div
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ background: entry.winnerColor, boxShadow: `0 0 4px ${entry.winnerColor}` }}
              />
              <span className="text-gray-300 flex-1 truncate">{entry.winnerDisplay}</span>

              {/* Pot */}
              <span className="text-gray-500">{entry.pot.toFixed(2)}</span>
              <span className="text-gray-600 text-[10px]">SOL</span>

              {/* Odds */}
              <span
                className="text-[10px] w-10 text-right"
                style={{ color: entry.winnerColor }}
              >
                {(entry.winnerOdds * 100).toFixed(0)}%
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
