export type RoundPhase = "open" | "closing" | "spinning" | "complete" | "idle";

export interface PlayerBet {
  player: string; // base58 pubkey or demo bot name key
  displayName: string;
  amount: number; // in SOL
  colorHex: string;
  placedAt: number; // slot number or timestamp
  isMe?: boolean;
}

export interface RoundState {
  roundId: number;
  startSlot: number;
  endSlot: number;
  totalPot: number; // in SOL
  phase: RoundPhase;
  bets: PlayerBet[];
  winner: string | null; // player key
  winnerPayout: number | null;
}

export interface HistoryEntry {
  roundId: number;
  pot: number;
  winner: string;
  winnerDisplay: string;
  winnerColor: string;
  winnerBet: number;
  winnerOdds: number; // 0-1
  myBet?: number;
  myProfit?: number;
  timestamp: number;
}

export interface WheelSegment {
  player: string;
  displayName: string;
  amount: number;
  percentage: number; // 0-100
  startAngle: number; // degrees 0=top clockwise
  endAngle: number;
  colorHex: string;
  arcPath: string;
  labelX: number;
  labelY: number;
  isMe?: boolean;
}

export type WheelPhase = "idle" | "spinning" | "landed";

export interface SpinResult {
  winner: string;
  targetRotation: number;
  winnerSegment: WheelSegment;
}
