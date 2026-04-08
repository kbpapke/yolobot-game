import { PublicKey } from "@solana/web3.js";

export function findGameStatePda(programId: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from("game_state")], programId);
}

export function findRoundPda(roundId: bigint, programId: PublicKey): [PublicKey, number] {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(roundId);
  return PublicKey.findProgramAddressSync([Buffer.from("round"), buf], programId);
}

export function findVaultPda(roundId: bigint, programId: PublicKey): [PublicKey, number] {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(roundId);
  return PublicKey.findProgramAddressSync([Buffer.from("vault"), buf], programId);
}

export function findPlayerBetPda(
  roundId: bigint,
  player: PublicKey,
  programId: PublicKey
): [PublicKey, number] {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(roundId);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("bet"), buf, player.toBuffer()],
    programId
  );
}
