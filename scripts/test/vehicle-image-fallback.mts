import assert from "node:assert/strict";
import { nextVehicleImageAttempt } from "../../src/components/site/use-vehicle-image-fallback.ts";

const versioned = "/api/public/vehicles/vehicle-1/image/1792897958996";

// The optimizer remains the first attempt; only the same vehicle's API image
// is retried directly, and a failed original never starts another retry.
assert.equal(nextVehicleImageAttempt(versioned, "optimized"), "original");
assert.equal(nextVehicleImageAttempt(versioned, "original"), "failed");
assert.equal(nextVehicleImageAttempt(versioned, "failed"), "failed");
assert.equal(nextVehicleImageAttempt("/api/public/vehicles/vehicle-1/image", "optimized"), "original");
assert.equal(nextVehicleImageAttempt(`${versioned}?v=1`, "optimized"), "original");

// Other photo sources keep their existing error behavior and cannot be
// mistaken for a same-origin vehicle image endpoint.
for (const src of [
  "/fleet-real/tucson.jpg",
  "/api/public/vehicles/vehicle-1",
  "/api/public/vehicles/vehicle-1/image/1/extra",
  "/api/public/vehicles/vehicle-1/image.png",
  "/api/public/vehicles/vehicle-1\\outside/image/1",
  "/api/public/vehicles/vehicle-1/image/1\\outside",
  "https://example.com/api/public/vehicles/vehicle-1/image/1",
  "//example.com/api/public/vehicles/vehicle-1/image/1",
  "data:image/jpeg;base64,AAAA",
]) {
  assert.equal(nextVehicleImageAttempt(src, "optimized"), "failed", src);
}

console.log("Vehicle image fallback policy: all checks passed.");
