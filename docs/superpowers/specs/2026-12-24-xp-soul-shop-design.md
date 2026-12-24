# XP System v2, Anti-Cheat, Clawback & Wiki Soul Shop

## Intent & Why
Replace the flat 9-level single-XP system with a rewarding, cheat-resistant **dual-currency** progression loop (`XP` permanent for levels/ranking + `Soul Coins` spendable in the Wiki-only **Soul Shop**), fixing the `profiles.xp` vs `xp_events` drift and enforcing exact reward reversal when content is deleted.

## Goals
- **Dual currency:** `profiles.xp` (never spent, drives Lv. 1–15 & leaderboard) + `profiles.coins` (spent on Wiki cosmetics).
- **Wiki-only rewards:** Frames, Banners, Titles, and Nick Colors stored in `shop_items` + `user_inventory`, equipped instantaneously via RPC.
- **Exact clawback on delete:** Deleting a post, tier list, or comment subtracts all XP and Coins earned from that item (creation + likes received) and removes its `xp_events` rows.
- **Anti-cheat:**
  - Block self-likes (`before insert` trigger on `votes`).
  - Daily rewarded caps: 2 tier lists/day, 3 posts/day, 10 comments/day.
  - Strict auth-only mutations on all community tables.
- **Daily Check-in:** Once per day (`+15 XP` / `+30 Coins`, `+50 Coins` bonus every 7-day streak).
- **UI Overhaul:** Top-3 Podium, progress bar, coins badge, 15-level roadmap on `/ranking`, and dedicated `/loja` Soul Shop.

## Non-Goals
- No Discord role sync or in-game Roblox item fulfillment.
- No player-to-player coin trading.

## Approaches Considered
1. **Single XP currency (spend XP):** Rejected — spending drops user's level/rank.
2. **Dual currency (`XP` + `Soul Coins` + `user_inventory`):** **Selected** — clean separation, instant unlocks, zero rank loss.
3. **Milestones only (no shop):** Rejected — does not satisfy shop request.

## Verification
- Apply `007_xp_soul_shop.sql` on Supabase (`emqpnyytvuobzputamem`).
- Verify `tsc --noEmit && vite build` passes.
- Verify no drift between `profiles.xp` and `xp_events` after reconciliation.
