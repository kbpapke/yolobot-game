import { BOT_NAMES, PLAYER_COLORS } from "@/constants";
import { PlayerBet, RoundState } from "@/types";
import { colorFromKey } from "@/lib/utils/address";

let botColorIndex = 0;

function nextBotColor(key: string): string {
  return colorFromKey(key);
}

function pickBot(exclude: string[]): { key: string; name: string; color: string } {
  const available = BOT_NAMES.filter((n) => !exclude.includes(n));
  const name = available.length > 0
    ? available[Math.floor(Math.random() * available.length)]
    : `bot_${Math.floor(Math.random() * 9999)}`;
  return { key: name, name, color: nextBotColor(name) };
}

// Proportional random winner selection (same math as on-chain)
export function selectWinner(bets: PlayerBet[]): string | null {
  const total = bets.reduce((s, b) => s + b.amount, 0);
  if (total === 0 || bets.length === 0) return null;
  let target = Math.random() * total;
  for (const bet of bets) {
    target -= bet.amount;
    if (target <= 0) return bet.player;
  }
  return bets[bets.length - 1].player;
}

// Generate a random bot bet for a round
export function generateBotBet(
  roundId: number,
  existingBets: PlayerBet[],
  totalPot: number
): PlayerBet {
  const existingPlayers = existingBets.map((b) => b.player);
  const bot = pickBot(existingPlayers);

  // Bets range from 0.01 to ~2 SOL, with occasional big bets (whale)
  const roll = Math.random();
  let amount: number;
  if (roll < 0.05) {
    amount = 2 + Math.random() * 8; // whale: 2-10 SOL
  } else if (roll < 0.3) {
    amount = 0.5 + Math.random() * 1.5; // medium: 0.5-2 SOL
  } else {
    amount = 0.01 + Math.random() * 0.49; // small: 0.01-0.5 SOL
  }

  return {
    player: bot.key,
    displayName: bot.name,
    amount: Math.round(amount * 100) / 100,
    colorHex: bot.color,
    placedAt: Date.now(),
  };
}

export function makeEmptyRound(roundId: number): RoundState {
  const now = Date.now();
  // Fake slot numbers based on timestamp (1 slot ≈ 400ms)
  const startSlot = Math.floor(now / 400);
  return {
    roundId,
    startSlot,
    endSlot: startSlot + 150,
    totalPot: 0,
    phase: "open",
    bets: [],
    winner: null,
    winnerPayout: null,
  };
}
