# Boundless IMWE species catalog validation

Source: user-supplied decrypted Nintendo DS ROM, game code IMWE (Pokémon Black 2 / Boundless Black 2).

## Extraction
- Species names were decoded from the Gen 5 system-message NARC `a/0/0/2`, species bank 90.
- The bank contains 1,086 entries. Internal IDs 1–649 retain the retail National Dex numbering; IDs 650–1085 include non-Pokémon placeholders, localized/newer species, and other internal records.
- Added `assets/boundless-species-imwe.json` with the extracted name table for internal IDs 650–1085.
- At runtime, TypeLink Sync matches each extracted name against the existing National Dex name catalog to derive the National Dex ID used for sprites.

## Coverage check
- 649 retail species IDs use their existing National Dex IDs.
- 376 additional species entries from the IMWE table successfully resolve to National Dex IDs after applying documented aliases for ROM-truncated names.
- The remaining entries in the 650–1085 range are non-species/internal placeholders (eggs, forms, accessories, and game-only records), not missing National Dex species.
- Total mapped species: 1,025, covering the National Dex species catalog available in the existing site asset.

## SAV examples confirmed against the uploaded ROM
| Boundless internal ID | ROM species name | National Dex ID |
|---:|---|---:|
| 763 | Spidops | 918 |
| 886 | Rellor | 953 |
| 899 | Steenee | 762 |
| 906 | Rabsca | 954 |
| 919 | Trevenant | 709 |
| 958 | Basculgion (ROM text) | 902 |

## TypeLink Sync changes
- Resolves Boundless internal species IDs from the extracted IMWE species-name bank.
- Uses the resolved National Dex ID for display names, detail lookup, and sprite URLs.
- Keeps the original game ID intact on each parsed Pokémon.
- Leaves non-species internal records unresolved rather than assigning a false sprite.
- Keeps the SAV parser read-only; no save bytes or Supabase snapshots are modified by catalog lookup.

## Scope
This mapping is specific to the supplied IMWE ROM family. A different Boundless build or language should use its own extracted species bank rather than assuming the same internal ordering.
