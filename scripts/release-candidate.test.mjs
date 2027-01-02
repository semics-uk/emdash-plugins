// T106 (R65): the 1.0 release candidates. The three products are publishable (no longer private), share one
// 1.0.0-rc version (lockstep, §13), and Changesets is in `rc` pre mode so the release workflow publishes them
// under the `rc` dist-tag. Publishing itself stays an owner action (release-dry-run refuses the placeholder DID).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const PRODUCTS = ["events", "esign", "events-suite"];
const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

test("R65 the three products are publishable and share one 1.0.0 release-candidate version", () => {
	const versions = PRODUCTS.map((dir) => {
		const pkg = read(`packages/${dir}/package.json`);
		assert.notEqual(pkg.private, true, `${pkg.name} is still private`);
		return pkg.version;
	});
	// 1.0.0-rc.N while Changesets is in pre mode; 1.0.0 once the version PR that leaves it is merged.
	assert.match(versions[0], /^1\.0\.0(-rc\.\d+)?$/);
	assert.deepEqual(new Set(versions).size, 1, `versions differ: ${versions}`);
	assert.equal(read("packages/shared/package.json").private, true, "the shared library is never published");
});

// A changeset naming only some products must still bump all three, or a release PR breaks the lockstep above (PR #3).
test("R65 Changesets versions the three products together", () => {
	const names = PRODUCTS.map((dir) => read(`packages/${dir}/package.json`).name).sort();
	const fixed = read(".changeset/config.json").fixed.map((group) => [...group].sort());
	assert.deepEqual(fixed, [names]);
});

// `mode: "exit"` is the step between `changeset pre exit` and the merged 1.0.0 version PR, which deletes pre.json.
test("R65 Changesets is in rc pre mode, leaving it, or out of it for 1.0.0", () => {
	if (!existsSync(join(root, ".changeset/pre.json"))) {
		assert.ok(!existsSync(join(root, ".changeset/pre")), "pre/ outlived pre.json");
		assert.match(read("packages/events/package.json").version, /^1\.0\.0$|^1\.\d+\.\d+$/);
		return;
	}
	const pre = read(".changeset/pre.json");
	assert.ok(["pre", "exit"].includes(pre.mode), `pre mode ${pre.mode}`);
	assert.equal(pre.tag, "rc");
});

// T123: Changesets CLI 3 keeps pre mode as `{ mode, tag }` (what `changeset pre enter rc` writes) and moves the
// changesets a pre-release consumed into .changeset/pre/. The 2.x shape (initialVersions, changesets) is
// migrated away by CLI 3 on first read, so it must not come back; the release action must read this layout.
test("T123 the rc pre-mode layout is Changesets 3's, with the rc.0 changesets consumed in .changeset/pre/", async (t) => {
	if (!existsSync(join(root, ".changeset/pre.json"))) return t.skip("pre mode was left at 1.0.0");
	const cli = JSON.parse(readFileSync(join(root, "node_modules/@changesets/cli/package.json"), "utf8"));
	assert.ok(Number(cli.version.split(".")[0]) >= 3, `@changesets/cli ${cli.version}`);
	assert.deepEqual(Object.keys(read(".changeset/pre.json")).sort(), ["mode", "tag"]);
	const consumed = readdirSync(join(root, ".changeset/pre")).filter((file) => file.endsWith(".md"));
	assert.ok(consumed.includes("release-1-0.md"), "the 1.0 changeset is consumed by rc.0");
	for (const entry of readdirSync(join(root, ".changeset"), { withFileTypes: true })) {
		assert.ok(entry.isFile() || entry.name === "pre", `unexpected .changeset/${entry.name}`);
	}

	// Changesets' own reader (the one changesets/action v2 uses) accepts the layout.
	const req = createRequire(realpathSync(join(root, "node_modules/@changesets/cli/package.json")));
	const ids = (await req("@changesets/read").default(root)).map((c) => c.id);
	for (const file of consumed) assert.ok(ids.includes(`pre/${file.replace(/\.md$/, "")}`), file);

	const release = readFileSync(join(root, ".github/workflows/release.yml"), "utf8");
	assert.match(release, /uses: changesets\/action@[0-9a-f]{40} # v2\./, "action v1 cannot read .changeset/pre/");
});
