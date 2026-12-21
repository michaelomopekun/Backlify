import assert from "node:assert/strict";
import { allowsApiKeyPermission, getApiKeyRequirement } from "../src/lib/api-key-token.ts";

const projectCreateRequirement = getApiKeyRequirement(
  new Request("http://localhost/api/projects", { method: "POST" }),
);
assert.deepEqual(projectCreateRequirement, {
  resource: "projects",
  action: "write",
});

assert.equal(
  allowsApiKeyPermission({ projects: "write" }, projectCreateRequirement),
  true,
);
assert.equal(
  allowsApiKeyPermission({ projects: "read" }, projectCreateRequirement),
  false,
);
assert.equal(
  allowsApiKeyPermission({ backups: "write" }, projectCreateRequirement),
  false,
);

const projectReadRequirement = getApiKeyRequirement(
  new Request("http://localhost/api/projects", { method: "GET" }),
);
assert.deepEqual(projectReadRequirement, {
  resource: "projects",
  action: "read",
});

console.log("API key project permission tests passed.");
