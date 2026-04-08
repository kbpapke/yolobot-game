"use client";
import { useState, useCallback } from "react";
import { RoundPhase } from "@/types";
import { MIN_BET_SOL, MAX_BET_SOL } from "@/constants";

const QUICK_BETS = [0.1, 0.25, 0.5, 1];

interface Props {
  phase: RoundPhase;
  totalPot: number;
  onBet: (amount: number) => boolean;
  myTotalBet: number;
}

export function BetPanel({ phase, totalPot, onBet, myTotalBet }: Props) {
  const [amount, setAmount] = useState("0.1");
  const [lastResult, setLastResult] = useState<"success" | "error" | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const parsedAmount = parseFloat(amount) || 0;
  const canBet = phase === "open" && parsedAmount >= MIN_BET_SOL && parsedAmount <= MAX_BET_SOL;

  const potAfterBet = totalPot + parsedAmount;
  const myOdds = potAfterBet > 0 ? (parsedAmount / potAfterBet) * 100 : 0;
  const multiplier = parsedAmount > 0 ? potAfterBet / parsedAmount : 0;

  const handleBet = useCallback(() => {
    if (!canBet) return;
    const success = onBet(parsedAmount);
    setLastResult(success ? "success" : "error");
    setIsAnimating(true);
    setTimeout(() => {
      setLastResult(null);
      setIsAnimating(false);
    }, 1200);
  }, [canBet, parsedAmount, onBet]);

  const betDisabledReason =
    phase === "closing"
      ? "Round closing"
      : phase === "spinning"
      ? "Spinning..."
      : phase === "complete"
      ? "Round ended"
      : parsedAmount < MIN_BET_SOL
      ? `Min ${MIN_BET_SOL} SOL`
      : parsedAmount > MAX_BET_SOL
      ? `Max ${MAX_BET_SOL} SOL`
      : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest">
          Place Bet
        </h3>
        {myTotalBet > 0 && (
          <span className="text-xs font-mono text-neon-green">
            You in: {myTotalBet.toFixed(2)} SOL
          </span>
        )}
      </div>

      {/* Amount input */}
      <div className="relative">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min={MIN_BET_SOL}
          max={MAX_BET_SOL}
          step={0.01}
          className="w-full bg-dark-surface border border-dark-border rounded-lg px-4 py-3 text-white font-mono text-lg focus:outline-none focus:border-neon-green transition-colors pr-16"
          style={{ caretColor: "#00ff87" }}
        />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-mono text-sm">
          SOL
        </span>
      </div>

      {/* Quick bet buttons */}
      <div className="grid grid-cols-4 gap-2">
        {QUICK_BETS.map((q) => (
          <button
            key={q}
            onClick={() => setAmount(q.toString())}
            className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-all duration-150 hover:scale-105 active:scale-95 ${
              parsedAmount === q
                ? "border-neon-green text-neon-green bg-neon-green/10"
                : "border-dark-border text-gray-400 hover:border-gray-500"
            }`}
          >
            {q} SOL
          </button>
        ))}
      </div>

      {/* Odds preview */}
      {parsedAmount > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-dark-surface rounded-lg p-2.5 border border-dark-border">
            <div className="text-[10px] text-gray-500 font-mono uppercase tracking-wider mb-0.5">
              Win Chance
            </div>
            <div className="text-sm font-mono font-bold text-neon-yellow">
              {myOdds.toFixed(1)}%
            </div>
          </div>
          <div className="bg-dark-surface rounded-lg p-2.5 border border-dark-border">
            <div className="text-[10px] text-gray-500 font-mono uppercase tracking-wider mb-0.5">
              Payout (×)
            </div>
            <div className="text-sm font-mono font-bold text-neon-cyan">
              {multiplier > 0 ? `${multiplier.toFixed(1)}x` : "—"}
            </div>
          </div>
        </div>
      )}

      {/* BET button */}
      <button
        onClick={handleBet}
        disabled={!canBet}
        className={`relative w-full py-4 rounded-xl font-mono font-black text-lg uppercase tracking-widest transition-all duration-200 overflow-hidden
          ${
            canBet
              ? "text-black hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              : "cursor-not-allowed opacity-40 text-gray-600"
          }
          ${isAnimating && lastResult === "success" ? "animate-pulse" : ""}
        `}
        style={
          canBet
            ? {
                background: "linear-gradient(135deg, #00ff87, #00d4ff)",
                boxShadow: "0 0 20px #00ff8760, 0 4px 20px rgba(0,0,0,0.4)",
              }
            : { background: "#1a1a2e" }
        }
      >
        {lastResult === "success" ? (
          <span className="text-black">BET PLACED!</span>
        ) : betDisabledReason ? (
          <span>{betDisabledReason}</span>
        ) : (
          `BET ${parsedAmount > 0 ? parsedAmount.toFixed(2) + " SOL" : ""}`
        )}
      </button>

      {/* Strategy hint */}
      <div className="text-[10px] text-gray-600 font-mono text-center leading-relaxed">
        Bet big for high odds · Snipe small for massive ROI
      </div>
    </div>
  );
}
