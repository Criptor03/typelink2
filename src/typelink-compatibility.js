/* TypeLink Sync — compatibility profiles for Gen 5-based ROM hacks.
 * Unknown internal IDs are deliberately not guessed: unresolved entries stay visible
 * as internal IDs instead of being mislabeled as a different National Dex species.
 */
(function(global){
  "use strict";

  const PROFILES = {
    "bw2-retail": {
      id: "bw2-retail",
      label: "Pokémon Negro 2 / Blanco 2 original",
      species: {},
      moves: {},
      abilities: {},
      items: {}
    },
    "boundless-family": {
      id: "boundless-family",
      label: "Boundless Black 2 (familia de versiones)",
      species: {
        443: 443, // Gible
        886: 953, // Rellor
        906: 954, // Rabsca: ID interno Boundless -> Pokédex nacional
        919: 709, // Trevenant
        958: 902  // Basculegion
      },
      moves: {},
      abilities: {
        14: 14    // Ojocompuesto — confirmado en la ficha de Matute
      },
      items: {}
    }
  };

  function resolve(profileId, category, gameId) {
    const id = Number(gameId);
    const profile = PROFILES[profileId] || PROFILES["bw2-retail"];
    // Preserve the original ROM ID on every result. The UI needs it to pair
    // the translated ID with the correct move slot and PP values.
    if (id === 0) return { id: 0, resolved: true, gameId: id, profile: profile.id };
    const table = profile[category] || {};
    if (Object.prototype.hasOwnProperty.call(table, id)) {
      return { id: Number(table[id]), resolved: true, gameId: id, profile: profile.id };
    }
    if (profile.id === "bw2-retail" || (category === "species" && id >= 1 && id <= 649)) {
      return { id, resolved: true, gameId: id, profile: profile.id };
    }
    // The verified IMWE ROM has local Spanish text banks for moves (920),
    // abilities (414), and items (1179). Keep the raw IDs within those exact
    // bounds; TypeLink Sync resolves display names from the bundled ROM banks.
    const verifiedLimits = { moves: 919, abilities: 413, items: 1178 };
    if (profile.id === "boundless-family" &&
        Object.prototype.hasOwnProperty.call(verifiedLimits, category) &&
        Number.isInteger(id) && id > 0 && id <= verifiedLimits[category]) {
      return { id, resolved: true, gameId: id, profile: profile.id };
    }
    return { id: null, resolved: false, gameId: id, profile: profile.id };
  }

  function detect(input, gameVersion, parsedParty) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const hasBoundlessIds = (parsedParty || []).some(mon =>
      mon && (mon.species_id > 649 || mon.moves?.some(move => move > 559))
    );
    // Boundless exports in the supplied sample are 1 MiB. Keep the post-Gen-5
    // ID check as a secondary signature for compatible exports with a different wrapper.
    if (gameVersion === 23 && (bytes.length >= 0x100000 || hasBoundlessIds)) {
      return PROFILES["boundless-family"].id;
    }
    return PROFILES["bw2-retail"].id;
  }

  global.TypeLinkCompatibility = {
    profiles: PROFILES,
    detect,
    resolvePokemon: (profileId, id) => resolve(profileId, "species", id),
    resolveMove: (profileId, id) => resolve(profileId, "moves", id),
    resolveAbility: (profileId, id) => resolve(profileId, "abilities", id),
    resolveItem: (profileId, id) => resolve(profileId, "items", id)
  };
})(window);
