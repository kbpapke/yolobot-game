use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("YB1bFGo3eMuCr5d5K8v1YV58EQPJvEuqZtqtHfNeRJ7");

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

/// ~150 slots ≈ 60 seconds at 400ms/slot
pub const ROUND_DURATION_SLOTS: u64 = 150;

/// 2% house fee in basis points
pub const HOUSE_FEE_BPS: u64 = 200;

pub const MIN_BET_LAMPORTS: u64 = 10_000_000; // 0.01 SOL

// ─────────────────────────────────────────────────────────────────────────────
// PROGRAM
// ─────────────────────────────────────────────────────────────────────────────

#[program]
pub mod yolobot {
    use super::*;

    /// One-time initialization. Sets up the game state PDA.
    pub fn initialize(ctx: Context<Initialize>, house_fee_bps: u64) -> Result<()> {
        let game = &mut ctx.accounts.game_state;
        game.authority = ctx.accounts.authority.key();
        game.house_fee_bps = house_fee_bps.min(1000); // cap at 10%
        game.current_round_id = 0;
        game.treasury = ctx.accounts.authority.key();
        game.bump = ctx.bumps.game_state;
        Ok(())
    }

    /// Start a new round. Anyone can call this after the previous round is complete
    /// (or when there is no active round). Creates the Round PDA.
    pub fn start_round(ctx: Context<StartRound>) -> Result<()> {
        let game = &mut ctx.accounts.game_state;
        let round = &mut ctx.accounts.round;
        let clock = Clock::get()?;

        game.current_round_id += 1;
        let round_id = game.current_round_id;

        round.round_id = round_id;
        round.start_slot = clock.slot;
        round.end_slot = clock.slot + ROUND_DURATION_SLOTS;
        round.total_pot = 0;
        round.player_count = 0;
        round.status = RoundStatus::Open;
        round.winner = None;
        round.bump = ctx.bumps.round;
        round.vault_bump = ctx.bumps.vault;

        emit!(RoundStarted {
            round_id,
            start_slot: round.start_slot,
            end_slot: round.end_slot,
        });

        Ok(())
    }

    /// Place a bet. Transfers SOL from player to the round vault PDA.
    /// Can only be called while the round is Open and before end_slot.
    pub fn place_bet(ctx: Context<PlaceBet>, amount: u64) -> Result<()> {
        let clock = Clock::get()?;
        let round = &mut ctx.accounts.round;
        let player_bet = &mut ctx.accounts.player_bet;

        require!(round.status == RoundStatus::Open, YoloBotError::RoundNotOpen);
        require!(clock.slot < round.end_slot, YoloBotError::RoundExpired);
        require!(amount >= MIN_BET_LAMPORTS, YoloBotError::BetTooSmall);

        // Transfer SOL from player to vault
        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.player.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount)?;

        // Record the bet
        if player_bet.amount == 0 {
            // New bettor this round
            round.player_count += 1;
            player_bet.player = ctx.accounts.player.key();
            player_bet.round_id = round.round_id;
            player_bet.placed_at = clock.slot;
            player_bet.bump = ctx.bumps.player_bet;
        }
        player_bet.amount += amount;
        round.total_pot += amount;

        emit!(BetPlaced {
            round_id: round.round_id,
            player: ctx.accounts.player.key(),
            amount,
            total_pot: round.total_pot,
        });

        Ok(())
    }

    /// Spin the wheel and pay out the winner.
    /// Can be called by anyone once the round's end_slot has passed.
    ///
    /// IMPORTANT: This uses SlotHashes sysvar as pseudo-randomness.
    /// This is NOT secure for production — a validator can manipulate slot hashes.
    /// Replace with Switchboard VRF or Pyth Entropy before mainnet deployment.
    ///
    /// All player accounts must be passed as remaining_accounts in the same
    /// order they were added (use off-chain indexing to reconstruct order).
    pub fn spin(ctx: Context<Spin>) -> Result<()> {
        let clock = Clock::get()?;
        let round = &mut ctx.accounts.round;

        require!(round.status == RoundStatus::Open, YoloBotError::RoundNotOpen);
        require!(clock.slot >= round.end_slot, YoloBotError::RoundStillOpen);

        let total_pot = round.total_pot;
        if total_pot == 0 {
            // No bets: mark complete and return
            round.status = RoundStatus::Complete;
            return Ok(());
        }

        // ── PSEUDO-RANDOMNESS (DEVNET ONLY) ──────────────────────────────────
        // XOR slot hash bytes with round_id for per-round uniqueness
        let slot_hash_data = ctx.accounts.slot_hashes.data.borrow();
        let hash_bytes: [u8; 32] = slot_hash_data[16..48]
            .try_into()
            .map_err(|_| YoloBotError::RandomnessError)?;

        let round_id_bytes = round.round_id.to_le_bytes();
        let mut seed = [0u8; 8];
        for i in 0..8 {
            seed[i] = hash_bytes[i] ^ round_id_bytes[i % 8];
        }
        let random_value = u64::from_le_bytes(seed);
        let target = random_value % total_pot;
        // ─────────────────────────────────────────────────────────────────────

        // Walk remaining_accounts (player bet PDAs) to find winner
        // Each account must be a PlayerBetAccount PDA for this round
        let mut cumulative: u64 = 0;
        let mut winner_key: Option<Pubkey> = None;

        for account_info in ctx.remaining_accounts.iter() {
            // Deserialize the PlayerBetAccount
            let data = account_info.try_borrow_data()?;
            if data.len() < 8 + PlayerBetAccount::INIT_SPACE {
                continue;
            }
            // Skip 8-byte anchor discriminator
            let bet_account: PlayerBetAccount =
                AnchorDeserialize::deserialize(&mut &data[8..])
                    .map_err(|_| YoloBotError::InvalidBetAccount)?;

            if bet_account.round_id != round.round_id {
                continue;
            }

            cumulative += bet_account.amount;
            if target < cumulative && winner_key.is_none() {
                winner_key = Some(bet_account.player);
            }
        }

        let winner = winner_key.ok_or(YoloBotError::WinnerNotFound)?;

        // ── PAYOUT ───────────────────────────────────────────────────────────
        let house_fee = total_pot
            .checked_mul(ctx.accounts.game_state.house_fee_bps)
            .and_then(|v| v.checked_div(10_000))
            .ok_or(YoloBotError::MathOverflow)?;
        let winner_payout = total_pot.saturating_sub(house_fee);

        // Transfer from vault PDA to winner (raw lamport transfer — no system_program needed)
        **ctx.accounts.vault.to_account_info().try_borrow_mut_lamports()? =
            ctx.accounts.vault.to_account_info().lamports()
                .checked_sub(winner_payout)
                .ok_or(YoloBotError::InsufficientVaultFunds)?;
        **ctx.accounts.winner.to_account_info().try_borrow_mut_lamports()? =
            ctx.accounts.winner.to_account_info().lamports()
                .checked_add(winner_payout)
                .ok_or(YoloBotError::MathOverflow)?;

        // Transfer house fee to treasury
        if house_fee > 0 {
            **ctx.accounts.vault.to_account_info().try_borrow_mut_lamports()? =
                ctx.accounts.vault.to_account_info().lamports()
                    .checked_sub(house_fee)
                    .ok_or(YoloBotError::InsufficientVaultFunds)?;
            **ctx.accounts.treasury.to_account_info().try_borrow_mut_lamports()? =
                ctx.accounts.treasury.to_account_info().lamports()
                    .checked_add(house_fee)
                    .ok_or(YoloBotError::MathOverflow)?;
        }

        round.winner = Some(winner);
        round.status = RoundStatus::Complete;

        emit!(RoundComplete {
            round_id: round.round_id,
            winner,
            payout: winner_payout,
            house_fee,
            total_pot,
        });

        Ok(())
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// ACCOUNTS
// ─────────────────────────────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + GameState::INIT_SPACE,
        seeds = [b"game_state"],
        bump
    )]
    pub game_state: Account<'info, GameState>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct StartRound<'info> {
    #[account(
        mut,
        seeds = [b"game_state"],
        bump = game_state.bump
    )]
    pub game_state: Account<'info, GameState>,

    #[account(
        init,
        payer = payer,
        space = 8 + Round::INIT_SPACE,
        seeds = [b"round", &game_state.current_round_id.checked_add(1).unwrap().to_le_bytes()],
        bump
    )]
    pub round: Account<'info, Round>,

    /// CHECK: Vault is a system-owned PDA that holds SOL for this round
    #[account(
        mut,
        seeds = [b"vault", &game_state.current_round_id.checked_add(1).unwrap().to_le_bytes()],
        bump
    )]
    pub vault: UncheckedAccount<'info>,

    #[account(mut)]
    pub payer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PlaceBet<'info> {
    #[account(
        seeds = [b"game_state"],
        bump = game_state.bump
    )]
    pub game_state: Account<'info, GameState>,

    #[account(
        mut,
        seeds = [b"round", &round.round_id.to_le_bytes()],
        bump = round.bump
    )]
    pub round: Account<'info, Round>,

    /// CHECK: Vault is a system-owned PDA
    #[account(
        mut,
        seeds = [b"vault", &round.round_id.to_le_bytes()],
        bump = round.vault_bump
    )]
    pub vault: UncheckedAccount<'info>,

    #[account(
        init_if_needed,
        payer = player,
        space = 8 + PlayerBetAccount::INIT_SPACE,
        seeds = [b"bet", &round.round_id.to_le_bytes(), player.key().as_ref()],
        bump
    )]
    pub player_bet: Account<'info, PlayerBetAccount>,

    #[account(mut)]
    pub player: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Spin<'info> {
    #[account(
        seeds = [b"game_state"],
        bump = game_state.bump
    )]
    pub game_state: Account<'info, GameState>,

    #[account(
        mut,
        seeds = [b"round", &round.round_id.to_le_bytes()],
        bump = round.bump
    )]
    pub round: Account<'info, Round>,

    /// CHECK: Vault PDA; drained here
    #[account(
        mut,
        seeds = [b"vault", &round.round_id.to_le_bytes()],
        bump = round.vault_bump
    )]
    pub vault: UncheckedAccount<'info>,

    /// CHECK: Winner is verified by walking remaining_accounts
    #[account(mut)]
    pub winner: UncheckedAccount<'info>,

    /// CHECK: Treasury is stored in game_state
    #[account(
        mut,
        constraint = treasury.key() == game_state.treasury @ YoloBotError::InvalidTreasury
    )]
    pub treasury: UncheckedAccount<'info>,

    /// CHECK: SlotHashes sysvar for pseudo-randomness (devnet demo only)
    /// Address: SysvarS1otHashes111111111111111111111111111
    #[account(address = solana_program::sysvar::slot_hashes::id())]
    pub slot_hashes: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
    // remaining_accounts: [PlayerBetAccount PDAs...]
}

// ─────────────────────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────────────────────

#[account]
#[derive(InitSpace)]
pub struct GameState {
    pub authority: Pubkey,  // 32
    pub treasury: Pubkey,   // 32
    pub house_fee_bps: u64, // 8
    pub current_round_id: u64, // 8
    pub bump: u8,           // 1
}

#[account]
#[derive(InitSpace)]
pub struct Round {
    pub round_id: u64,      // 8
    pub start_slot: u64,    // 8
    pub end_slot: u64,      // 8
    pub total_pot: u64,     // 8  (lamports)
    pub player_count: u32,  // 4
    pub status: RoundStatus, // 1
    pub winner: Option<Pubkey>, // 1 + 32
    pub bump: u8,           // 1
    pub vault_bump: u8,     // 1
}

#[account]
#[derive(InitSpace)]
pub struct PlayerBetAccount {
    pub player: Pubkey,     // 32
    pub round_id: u64,      // 8
    pub amount: u64,        // 8  (lamports, cumulative)
    pub placed_at: u64,     // 8  (slot)
    pub bump: u8,           // 1
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum RoundStatus {
    Open,
    Complete,
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENTS
// ─────────────────────────────────────────────────────────────────────────────

#[event]
pub struct RoundStarted {
    pub round_id: u64,
    pub start_slot: u64,
    pub end_slot: u64,
}

#[event]
pub struct BetPlaced {
    pub round_id: u64,
    pub player: Pubkey,
    pub amount: u64,
    pub total_pot: u64,
}

#[event]
pub struct RoundComplete {
    pub round_id: u64,
    pub winner: Pubkey,
    pub payout: u64,
    pub house_fee: u64,
    pub total_pot: u64,
}

// ─────────────────────────────────────────────────────────────────────────────
// ERRORS
// ─────────────────────────────────────────────────────────────────────────────

#[error_code]
pub enum YoloBotError {
    #[msg("Round is not open for betting")]
    RoundNotOpen,
    #[msg("Round end slot has passed")]
    RoundExpired,
    #[msg("Round has not ended yet")]
    RoundStillOpen,
    #[msg("Bet amount is below minimum (0.01 SOL)")]
    BetTooSmall,
    #[msg("Failed to derive randomness from slot hashes")]
    RandomnessError,
    #[msg("Invalid bet account in remaining_accounts")]
    InvalidBetAccount,
    #[msg("Could not determine a winner")]
    WinnerNotFound,
    #[msg("Vault has insufficient funds")]
    InsufficientVaultFunds,
    #[msg("Invalid treasury account")]
    InvalidTreasury,
    #[msg("Arithmetic overflow")]
    MathOverflow,
}
