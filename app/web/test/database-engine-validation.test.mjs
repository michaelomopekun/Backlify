import assert from "node:assert/strict";
import { validateSafeDatabaseUrl } from "../../../package/shared/config/security.ts";

for (const provider of ["neon", "supabase", "timescaledb"]) {
  const result = await validateSafeDatabaseUrl(
    "postgresql://user:password@127.0.0.1/database",
    { expectedEngine: provider },
  );

  assert.equal(result.safe, false);
  assert.match(result.error, /restricted/i);
  assert.doesNotMatch(result.error, /protocol mismatch/i);
}

const mismatch = await validateSafeDatabaseUrl(
  "mysql://user:password@127.0.0.1/database",
  { expectedEngine: "neon" },
);
assert.match(mismatch.error, /protocol mismatch/i);

console.log("Database engine alias validation tests passed.");
