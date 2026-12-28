---
name: club-mania-utility-social-ai
description: Project-local engineering standards for Club Mania's Utility AI, persistent NPC needs, social relationship graph, conversation groups, and active staff service animations.
---

# Club Mania Utility AI & Social Simulation Guide

1. **Needs-Driven Utility AI**:
   - Every NPC tracks `hunger`, `thirst`, `energy`, `happiness`, `social`, `entertainment`, `patience`, `budget`, `comfort`, `mood`, plus personality biases and cooldowns/hysteresis to prevent rapid state thrashing.
2. **Social Relationship Graph**:
   - Relationship stages: `STRANGER`, `ACQUAINTANCE`, `FRIEND`, `CLOSE_FRIEND`, `REGULAR_GROUP`, `RIVAL`.
   - Conversation groups of 2–4 patrons reserve distinct tiles/offsets, face each other, alternate speaking turns, and cap simultaneous speech bubbles (max 3 regular, 1 priority per character, non-overlapping).
3. **Active Staff & Single-Settlement Integrity**:
   - Bartenders, Waiters, Cleaners, Bouncers, Promoters, DJ, and Owner perform visible animations tied to actual gameplay state transitions.
   - Never grant duplicate cash/XP during animation loops; all transactions settle once through `OrderPipeline` or guarded handlers.
4. **Save Schema Safety**:
   - Separate `APP_VERSION` (`v1.5.0`) from `SUPPORTED_SAVE_VERSION` (migrating cleanly from v1/v2 → v3 without mutating or overwriting valid saves).
