# GRM roster refresh (Dec 2026 upload)

This environment cannot reach production Supabase without local env keys. Use the **Officers → Roster Sync** UI on the live site:

1. Sign in as an officer and open `/officers`.
2. Upload `Guild_Roster_Manager.lua` directly (no JSON conversion needed). The browser parser in `lib/grm-parse.ts` handles `.lua`.
3. Preview the diff, then apply with **flag left** enabled on a full guild export.

The parser now reads professions from GRM `customNote` brackets and `prof1`/`prof2` IDs (skill level is stored as `0`; the UI shows names only).

**Alt linking for Avatar Odys** after sync: run `scripts/link-aaron-alts.sql` in the Supabase SQL editor. It links **14** alts whose GRM note is `Alt Avatar Odys` or `Alt Avatar's Lock Summon Army` (by GUID), not the incomplete `altGroup` field:

- Yost Dekker, Caitlin Eren, Æminami Aokenshi, Ðeerføx Amaki, Apothecary Apotheosis, Treighton Hawke, Tanaris Poortwachter, Kalim Ðor, Scarlet Poortwachter, Gogh Moðan, Oosterrijk Poortwachter, Winter Poortwachter, Talon Steen, Quest Ðor

Only rows with no claim or already claimed by Aaron are updated; other members' claims are never touched.