"use client";
import { create } from "zustand";
import { HistoryEntry, PlayerBet, RoundPhase, RoundState, SpinResult, WheelPhase } from "@/types";

interface GameStore {
  mode: "demo" | "live";
  setMode: (m: "demo" | "live") => void;

  currentRound: RoundState | null;
  setCurrentRound: (r: RoundState | null) => void;
  updateRoundPhase: (phase: RoundPhase) => void;
  addBet: (bet: PlayerBet) => void;
  resolveRound: (winner: string, payout: number) => void;

  history: HistoryEntry[];
  pushHistory: (entry: HistoryEntry) => void;

  wheelPhase: WheelPhase;
  setWheelPhase: (p: WheelPhase) => void;
  spinResult: SpinResult | null;
  setSpinResult: (r: SpinResult | null) => void;
  wheelRotation: number;
  setWheelRotation: (deg: number) => void;

  // Current connected player's bets this round
  myBets: PlayerBet[];
  addMyBet: (bet: PlayerBet) => void;
  clearMyBets: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  mode: "demo",
  setMode: (mode) => set({ mode }),

  currentRound: null,
  setCurrentRound: (currentRound) => set({ currentRound }),
  updateRoundPhase: (phase) =>
    set((s) => ({
      currentRound: s.currentRound ? { ...s.currentRound, phase } : null,
    })),
  addBet: (bet) =>
    set((s) => {
      if (!s.currentRound) return {};
      const existing = s.currentRound.bets.findIndex((b) => b.player === bet.player);
      let bets: PlayerBet[];
      if (existing >= 0) {
        // Accumulate bets from same player
        bets = s.currentRound.bets.map((b, i) =>
          i === existing ? { ...b, amount: b.amount + bet.amount } : b
        );
      } else {
        bets = [...s.currentRound.bets, bet];
      }
      const totalPot = bets.reduce((s, b) => s + b.amount, 0);
      return { currentRound: { ...s.currentRound, bets, totalPot } };
    }),
  resolveRound: (winner, winnerPayout) =>
    set((s) => ({
      currentRound: s.currentRound
        ? { ...s.currentRound, winner, winnerPayout, phase: "complete" }
        : null,
    })),

  history: [],
  pushHistory: (entry) =>
    set((s) => ({ history: [entry, ...s.history].slice(0, 50) })),

  wheelPhase: "idle",
  setWheelPhase: (wheelPhase) => set({ wheelPhase }),
  spinResult: null,
  setSpinResult: (spinResult) => set({ spinResult }),
  wheelRotation: 0,
  setWheelRotation: (wheelRotation) => set({ wheelRotation }),

  myBets: [],
  addMyBet: (bet) => set((s) => ({ myBets: [...s.myBets, bet] })),
  clearMyBets: () => set({ myBets: [] }),
}));
