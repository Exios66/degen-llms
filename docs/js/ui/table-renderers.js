/** The card and wheel pits together, for hosts that open all of them. */
import { buildBlackjackRenderers } from "./blackjack-renderers.js";
import { buildHoldemRenderers } from "./holdem-renderers.js";
import { buildRouletteRenderers } from "./roulette-renderers.js";

export function buildTableRenderers(ctx) {
  return { ...buildBlackjackRenderers(ctx), ...buildHoldemRenderers(ctx), ...buildRouletteRenderers(ctx) };
}
