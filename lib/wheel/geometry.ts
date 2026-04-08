import { PlayerBet, WheelSegment } from "@/types";
import { colorFromKey } from "@/lib/utils/address";

// Convert polar coords to SVG cartesian
// angle: 0 = top (12 o'clock), clockwise
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

// Build SVG arc path for a pie slice from center
function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const arcSpan = endAngle - startAngle;
  const largeArcFlag = arcSpan > 180 ? 1 : 0;

  // Handle full circle (single player with 100%)
  if (arcSpan >= 359.99) {
    return `M ${cx} ${cy} m -${r} 0 a ${r} ${r} 0 1 1 ${r * 2} 0 a ${r} ${r} 0 1 1 -${r * 2} 0`;
  }

  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    "Z",
  ].join(" ");
}

export function buildWheelSegments(
  bets: PlayerBet[],
  cx: number,
  cy: number,
  radius: number,
  labelRadius?: number
): WheelSegment[] {
  if (bets.length === 0) return [];

  const totalPot = bets.reduce((sum, b) => sum + b.amount, 0);
  if (totalPot === 0) return [];

  const lr = labelRadius ?? radius * 0.65;
  let cursor = 0;

  return bets.map((bet) => {
    const percentage = (bet.amount / totalPot) * 100;
    const arcDegrees = (bet.amount / totalPot) * 360;
    const startAngle = cursor;
    const endAngle = cursor + arcDegrees;
    const midAngle = (startAngle + endAngle) / 2;
    cursor = endAngle;

    const label = polarToCartesian(cx, cy, lr, midAngle);

    return {
      player: bet.player,
      displayName: bet.displayName,
      amount: bet.amount,
      percentage,
      startAngle,
      endAngle,
      colorHex: bet.colorHex || colorFromKey(bet.player),
      arcPath: describeArc(cx, cy, radius, startAngle, endAngle),
      labelX: label.x,
      labelY: label.y,
      isMe: bet.isMe,
    };
  });
}

// Calculate final CSS rotation so the winning segment lands at the top pointer
// Returns the total degrees to rotate (always clockwise, always adds full spins)
export function calcSpinTarget(
  winnerSegment: WheelSegment,
  currentRotation: number,
  numFullSpins = 6
): number {
  // Pick a random landing point within the winner's arc (not always dead center)
  const jitter = (Math.random() - 0.5) * (winnerSegment.endAngle - winnerSegment.startAngle) * 0.6;
  const landingAngle = (winnerSegment.startAngle + winnerSegment.endAngle) / 2 + jitter;

  // To land landingAngle at the top (0°): rotate by (360 - landingAngle) mod 360
  const normalizedLanding = ((landingAngle % 360) + 360) % 360;
  const deltaToTop = normalizedLanding === 0 ? 0 : 360 - normalizedLanding;

  return currentRotation + numFullSpins * 360 + deltaToTop;
}
