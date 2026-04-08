// Solana: ~400ms per slot → 150 slots ≈ 60 seconds per round
export const ROUND_DURATION_SLOTS = 150;
export const CLOSING_WINDOW_SLOTS = 10; // last ~4 seconds show "closing"
export const SLOT_MS = 400; // approximate ms per slot

export const HOUSE_FEE_BPS = 200; // 2%
export const MIN_BET_SOL = 0.01;
export const MAX_BET_SOL = 100;

// Placeholder: replace after `anchor deploy`
export const PROGRAM_ID = "YB1bFGo3eMuCr5d5K8v1YV58EQPJvEuqZtqtHfNeRJ7";

export const RPC_DEVNET = "https://api.devnet.solana.com";
export const RPC_MAINNET = "https://api.mainnet-beta.solana.com";

// Deterministic colors for players (cycle through these)
export const PLAYER_COLORS = [
  "#00ff87", // neon green
  "#ffe600", // yellow
  "#ff2d78", // pink
  "#00d4ff", // cyan
  "#bf5fff", // purple
  "#ff6b00", // orange
  "#ff4757", // red
  "#2ed573", // emerald
  "#eccc68", // gold
  "#a29bfe", // lavender
  "#fd79a8", // soft pink
  "#74b9ff", // sky blue
];

// Demo mode bot names
export const BOT_NAMES = [
  "degen.sol",
  "0xshark",
  "moonboi",
  "rugpuller.eth",
  "cryptoape",
  "hodlgang",
  "yolo_king",
  "lambo_soon",
  "paperhands",
  "diamond_paws",
  "solana_chad",
  "gm_gn",
  "anon_whale",
  "lfg_ser",
  "ngmi_fr",
];
