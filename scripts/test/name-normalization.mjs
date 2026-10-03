import assert from "node:assert/strict";
import { normalizeName, sameNormalizedName } from "../../src/lib/name-normalization.ts";

assert.equal(normalizeName("  Élodie   BEN  Ali  "), "elodie ben ali");
assert.equal(normalizeName("Ànne\tDe  la  Cruz"), "anne de la cruz");
assert.equal(sameNormalizedName("José  García", "jose garcia"), true);
assert.equal(sameNormalizedName("José García", "Joseph Garcia"), false);

console.log("name-normalization: 4 assertions passed");
