# TypeLink Sync — full Boundless IMWE catalog audit

## Source ROM
- User-supplied decrypted ROM: Pokémon Black 2 / Boundless, game code `IMWE`.
- SHA-256: `8d697f92012d7ae5197cfec9752a4549476a796d33c828a9b8be60abefd4c672`.
- File-system text archive: `a/0/0/2` (NARC file ID 349).
- The localized text-bank decoder follows the Generation V encrypted text format.

## Complete local catalogs
Bundled asset: `assets/boundless-text-catalog-imwe.json.gz`.
The JSON payload records the ROM hash and original text-bank IDs.

| Category | Text bank | Entries | Placeholder entries |
|---|---:|---:|---:|
| Moves | 403 | 920 | 248 |
| Abilities | 374 | 414 | 88 |
| Items | 64 | 1,179 | 307 |

Placeholder entries are intentional ROM strings such as `-----`, `--`, or `???`. The UI does not guess a different name for these IDs; it keeps an explicit internal-ID fallback. The zero slot is the game's no-move/no-ability/no-item slot and is not shown as an owned move or held item.

## Cross-checks against game data NARCs
- `a/0/2/1`: 920 move records, matching text bank 403.
- `a/0/2/4`: 1,179 item records, matching text bank 64.
- The ability text bank has 414 entries, matching the verified Boundless ability-ID range 0–413.
- The compatibility profile accepts IDs only inside the validated bank bounds: moves 1–919, abilities 1–413, items 1–1178.

## Known-value checks
| Category | Internal ID | ROM text |
|---|---:|---|
| Move | 510 | Calcinación |
| Move | 800 | Rayo Meteórico |
| Move | 123 | Polución |
| Move | 496 | Canon |
| Ability | 15 | Insomnio |
| Item | 0 | Ninguno |
| Item | 1 | Master Ball |
| Item | 2 | Ultraball |

## Runtime behavior
- TypeLink Sync loads the local IMWE text catalog on demand when opening a Boundless Pokémon detail.
- Move names come from the ROM bank by original move ID; API data is supplemental for type/power/accuracy only when the local bank contains a valid move name.
- Ability names and held-item names come directly from the matching ROM banks.
- Placeholder entries inside a valid bank range are not mislabeled using an unrelated external API ID.
- PP and PP Ups remain associated with the original PK5 move slot.
- No SAV bytes are written or changed by catalog lookup.
- No Supabase snapshot schema, RLS policy, or saved snapshot is modified.

## Species and sprites audit
- Existing species mapping covers 649 retail National Dex entries plus 376 additional Boundless species names that map to National Dex IDs.
- No actual species names in the added Boundless list were left unmapped after the existing documented aliases.
- Non-species placeholders and game-only records are intentionally not assigned Pokémon sprites.
- Sprite URLs are generated from the resolved National Dex ID; the final visual rendering still requires browser validation for the user's full SAV and form-specific variants.

## Validation boundary
The bank sizes, IDs, sample names, archive member counts, and ROM hash were checked against the supplied ROM. A real browser test is still required to confirm the compressed asset is served correctly on the deployed host and that the user's SAV details display all names as expected. Different Boundless builds or language ROMs must not reuse this IMWE catalog without verifying their own ROM hash and banks.
