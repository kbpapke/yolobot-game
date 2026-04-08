"use client";
import { useEffect, useRef, useCallback } from "react";
import { useGameStore } from "@/store/gameStore";
import { buildWheelSegments, calcSpinTarget } from "@/lib/wheel/geometry";
import { generateBotBet, makeEmptyRound, selectWinner } from "@/lib/demo/simulateRound";
import { colorFromKey } from "@/lib/utils/address";
import { ROUND_DURATION_SLOTS, SLOT_MS, HOUSE_FEE_BPS } from "@/constants";
import { PlayerBet } from "@/types";

const WHEEL_CX = 250;
const WHEEL_CY = 250;
const WHEEL_R = 220;

export function useGame() {
  const store = useGameStore();
  const roundTimerRef = useRef<NodeJS.Timeout | null>(null);
  const botTimerRef = useRef<NodeJS.Timeout | null>(null);
  const roundIdRef = useRef(1);
  const isRunningRef = useRef(false);

  // ── SLOT-BASED TIMER ──────────────────────────────────────────────────────
  const slotsRemaining = (() => {
    if (!store.currentRound) return 0;
    if (store.currentRound.phase !== "open" && store.currentRound.phase !== "closing") return 0;
    const elapsed = (Date.now() - store.currentRound.startSlot * SLOT_MS) / SLOT_MS;
    return Math.max(0, ROUND_DURATION_SLOTS - elapsed);
  })();

  const secondsRemaining = Math.ceil(slotsRemaining * (SLOT_MS / 1000));

  // ── SPIN LOGIC ────────────────────────────────────────────────────────────
  const triggerSpin = useCallback((bets: PlayerBet[]) => {
    if (bets.length === 0) {
      // No bets: skip straight to next round
      setTimeout(() => startNewRound(), 2000);
      return;
    }

    const winner = selectWinner(bets);
    if (!winner) return;

    const segments = buildWheelSegments(bets, WHEEL_CX, WHEEL_CY, WHEEL_R);
    const winnerSegment = segments.find((s) => s.player === winner);
    if (!winnerSegment) return;

    const currentRotation = useGameStore.getState().wheelRotation;
    const targetRotation = calcSpinTarget(winnerSegment, currentRotation);

    store.setSpinResult({ winner, targetRotation, winnerSegment });
    store.setWheelPhase("spinning");
    store.setWheelRotation(targetRotation);

    // After spin animation completes (5.5s)
    setTimeout(() => {
      const betsState = useGameStore.getState().currentRound?.bets ?? [];
      const total = betsState.reduce((s, b) => s + b.amount, 0);
      const fee = total * (HOUSE_FEE_BPS / 10000);
      const payout = total - fee;

      store.resolveRound(winner, Math.round(payout * 1000) / 1000);
      store.setWheelPhase("landed");

      const winnerBet = betsState.find((b) => b.player === winner);
      const winnerOdds = winnerBet ? winnerBet.amount / total : 0;

      store.pushHistory({
        roundId: roundIdRef.current,
        pot: total,
        winner,
        winnerDisplay: winnerBet?.displayName ?? winner,
        winnerColor: winnerBet?.colorHex ?? "#00ff87",
        winnerBet: winnerBet?.amount ?? 0,
        winnerOdds,
        timestamp: Date.now(),
      });

      // Start next round after showing result
      setTimeout(() => startNewRound(), 4000);
    }, 5500);
  }, [store]);

  // ── ROUND LIFECYCLE ───────────────────────────────────────────────────────
  const startNewRound = useCallback(() => {
    if (!isRunningRef.current) return;

    roundIdRef.current += 1;
    const round = makeEmptyRound(roundIdRef.current);
    store.setCurrentRound(round);
    store.clearMyBets();
    store.setSpinResult(null);
    store.setWheelPhase("idle");
    store.updateRoundPhase("open");

    // Schedule closing phase
    const closeDelay = (ROUND_DURATION_SLOTS - 10) * SLOT_MS;
    roundTimerRef.current = setTimeout(() => {
      store.updateRoundPhase("closing");
    }, closeDelay);

    // Schedule spin
    const spinDelay = ROUND_DURATION_SLOTS * SLOT_MS;
    setTimeout(() => {
      if (!isRunningRef.current) return;
      store.updateRoundPhase("spinning");
      const bets = useGameStore.getState().currentRound?.bets ?? [];
      triggerSpin(bets);
    }, spinDelay);

    // Schedule bots
    scheduleBots();
  }, [store, triggerSpin]);

  // ── BOT SCHEDULER ─────────────────────────────────────────────────────────
  const scheduleBots = useCallback(() => {
    const botCount = 3 + Math.floor(Math.random() * 8); // 3-10 bots
    let placed = 0;

    const placeBotBet = () => {
      if (!isRunningRef.current) return;
      const state = useGameStore.getState();
      if (!state.currentRound || state.currentRound.phase !== "open") return;
      if (placed >= botCount) return;

      const bet = generateBotBet(
        state.currentRound.roundId,
        state.currentRound.bets,
        state.currentRound.totalPot
      );
      store.addBet(bet);
      placed++;

      if (placed < botCount) {
        const delay = 2000 + Math.random() * 12000; // 2-14s between bots
        botTimerRef.current = setTimeout(placeBotBet, delay);
      }
    };

    // First bot after 1-3 seconds
    botTimerRef.current = setTimeout(placeBotBet, 1000 + Math.random() * 2000);
  }, [store]);

  // ── START / STOP ENGINE ───────────────────────────────────────────────────
  useEffect(() => {
    if (store.mode !== "demo") return;

    isRunningRef.current = true;
    startNewRound();

    return () => {
      isRunningRef.current = false;
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
    };
  }, [store.mode]);

  // ── PLAYER BET PLACEMENT (demo) ───────────────────────────────────────────
  const placeBet = useCallback(
    (amount: number, playerKey: string, displayName: string) => {
      const state = useGameStore.getState();
      if (!state.currentRound || state.currentRound.phase !== "open") return false;

      const bet: PlayerBet = {
        player: playerKey,
        displayName,
        amount,
        colorHex: colorFromKey(playerKey),
        placedAt: Date.now(),
        isMe: true,
      };
      store.addBet(bet);
      store.addMyBet(bet);
      return true;
    },
    [store]
  );

  return {
    round: store.currentRound,
    history: store.history,
    wheelPhase: store.wheelPhase,
    spinResult: store.spinResult,
    wheelRotation: store.wheelRotation,
    secondsRemaining,
    placeBet,
    myBets: store.myBets,
    mode: store.mode,
  };
}
