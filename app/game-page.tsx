"use client";
import { GameShell } from "@/components/game/GameShell";

export function GamePage() {
  return (
    <div className="flex flex-col min-h-screen bg-dark-bg">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-dark-border flex-shrink-0">
        <div className="flex items-center gap-3">
          {/* Logo */}
          <div className="relative">
            <span
              className="text-2xl font-black tracking-tighter font-mono"
              style={{
                background: "linear-gradient(135deg, #00ff87, #00d4ff)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 8px #00ff8760)",
              }}
            >
              YOLOBOT
            </span>
          </div>
          <div className="h-4 w-px bg-dark-border" />
          <span className="text-xs font-mono text-gray-500 tracking-widest">
            SPIN-TO-WIN
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Network badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-dark-border bg-dark-surface">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-yellow animate-pulse" />
            <span className="text-[11px] font-mono text-gray-400">DEVNET</span>
          </div>

          {/* Demo badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-neon-green/30 bg-neon-green/5">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
            <span className="text-[11px] font-mono text-neon-green">DEMO MODE</span>
          </div>

          {/* Connect wallet button (placeholder) */}
          <button
            className="px-4 py-1.5 rounded-lg border border-dark-border text-gray-400 text-xs font-mono hover:border-neon-green hover:text-neon-green transition-colors"
            onClick={() => alert("Connect your Phantom wallet to play with real SOL on devnet!")}
          >
            Connect Wallet
          </button>
        </div>
      </header>

      {/* Main game area */}
      <main className="flex-1 min-h-0 overflow-auto">
        <GameShell />
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between px-6 py-2 border-t border-dark-border flex-shrink-0">
        <span className="text-[10px] font-mono text-gray-600">
          2% house fee · 1 round = ~150 Solana blocks (~60s)
        </span>
        <span className="text-[10px] font-mono text-gray-600">
          Demo mode — no real SOL
        </span>
      </footer>
    </div>
  );
}
