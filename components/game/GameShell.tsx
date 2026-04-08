"use client";
import { useGame } from "@/hooks/useGame";
import { SpinningWheel } from "./SpinningWheel";
import { BetPanel } from "./BetPanel";
import { RoundTimer } from "./RoundTimer";
import { PlayerBets } from "./PlayerBets";
import { GameHistory } from "./GameHistory";
import { WinnerOverlay } from "./WinnerOverlay";
import { useState, useCallback } from "react";

// Stable "me" key for demo mode
const DEMO_PLAYER_KEY = "you.demo";
const DEMO_PLAYER_NAME = "you.sol";

export function GameShell() {
  const {
    round,
    history,
    wheelPhase,
    spinResult,
    wheelRotation,
    secondsRemaining,
    placeBet,
    myBets,
  } = useGame();

  const myTotalBet = myBets.reduce((s, b) => s + b.amount, 0);

  const handleBet = useCallback(
    (amount: number) => {
      return placeBet(amount, DEMO_PLAYER_KEY, DEMO_PLAYER_NAME);
    },
    [placeBet]
  );

  if (!round) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-neon-green font-mono text-sm animate-pulse">
          Initializing game...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full min-h-0 p-4 max-w-[1400px] mx-auto w-full">
      {/* LEFT PANEL: Wheel + Timer */}
      <div className="flex flex-col items-center gap-4 flex-shrink-0">
        {/* Round info bar */}
        <div className="flex items-center justify-between w-full px-2">
          <div className="text-xs font-mono text-gray-500">
            Round <span className="text-neon-green font-bold">#{round.roundId}</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                round.phase === "open"
                  ? "bg-neon-green animate-pulse"
                  : round.phase === "closing"
                  ? "bg-neon-yellow animate-pulse"
                  : round.phase === "spinning"
                  ? "bg-neon-pink animate-pulse"
                  : "bg-gray-600"
              }`}
            />
            <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">
              {round.phase}
            </span>
          </div>
          <div className="text-xs font-mono text-gray-500">
            Pot:{" "}
            <span className="text-white font-bold">{round.totalPot.toFixed(2)} SOL</span>
          </div>
        </div>

        {/* Wheel */}
        <div className="relative">
          <SpinningWheel
            bets={round.bets}
            wheelPhase={wheelPhase}
            spinResult={spinResult}
            targetRotation={wheelRotation}
            totalPot={round.totalPot}
          />
          <WinnerOverlay
            spinResult={spinResult}
            show={wheelPhase === "landed"}
            pot={round.totalPot}
          />
        </div>

        {/* Timer */}
        <RoundTimer
          phase={round.phase}
          startSlot={round.startSlot}
          endSlot={round.endSlot}
        />
      </div>

      {/* RIGHT PANEL: Bet + Players + History */}
      <div className="flex flex-col flex-1 gap-4 min-h-0 min-w-0">
        {/* Bet Panel */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-4">
          <BetPanel
            phase={round.phase}
            totalPot={round.totalPot}
            onBet={handleBet}
            myTotalBet={myTotalBet}
          />
        </div>

        {/* Players + History in a split */}
        <div className="flex flex-col sm:flex-row gap-4 flex-1 min-h-0">
          <div className="flex-1 bg-dark-card border border-dark-border rounded-xl p-4 min-h-0 overflow-hidden flex flex-col">
            <PlayerBets
              bets={round.bets}
              totalPot={round.totalPot}
              winner={round.winner}
            />
          </div>
          <div className="flex-1 bg-dark-card border border-dark-border rounded-xl p-4 min-h-0 overflow-hidden flex flex-col">
            <GameHistory history={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
