import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../cli.mjs";

const item = (name, dependencies) => ({ name, title: name, description: `About ${name}`, dependencies, files: [{ path: `components/${name}/${name}.tsx` }, { path: `components/${name}/${name}.css` }] });
const repos = { "ftosses/bruto-ui": [item("pile", ["motion"])], "bruto-ui/bruto-ui-pro": [item("pile", ["motion"]), item("clock"), { ...item("bad"), files: [{ path: "components/../../evil.txt" }] }] };

/** A project and a GitHub made for one test. `token: "good"` is somebody with an invitation. */
function setup({ pkg = { dependencies: { react: "19" } }, token = "", folders = [], online = true } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "bruto-")), out = [], installed = [], asked = [];
  if (pkg) writeFileSync(join(cwd, "package.json"), pkg === "broken" ? "{" : JSON.stringify(pkg));
  for (const f of folders) mkdirSync(join(cwd, f), { recursive: true });
  const fetch = async (url, { headers }) => {
    asked.push({ url, headers });
    if (!online) throw new TypeError("fetch failed");
    const [, repo, path] = url.match(/^https:\/\/(?:api\.github\.com\/repos|raw\.githubusercontent\.com)\/([^/]+\/[^/]+)\/(?:contents|HEAD)\/(.+)$/);
    if (repo === "bruto-ui/bruto-ui-pro" && headers.authorization !== "Bearer good") return new Response("", { status: 404 });
    return new Response(path === "registry.json" ? JSON.stringify({ items: repos[repo] }) : `// ${path}`);
  };
  const io = { cwd, fetch, token: () => token, install: (_, names) => { installed.push(...names); return { ok: true, command: "" }; }, log: (t) => out.push(t), error: (t) => out.push(String(t?.stack ?? t)) };
  return { cwd, installed, asked, text: () => out.join("\n"), go: (...argv) => run(argv, io), has: (p) => existsSync(join(cwd, p)) };
}

test("adds a free component without signing in", async () => {
  const p = setup({ folders: ["src"] });
  assert.equal(await p.go("add", "pile"), 0);
  assert.ok(p.has("src/components/pile/pile.tsx") && p.has("src/components/pile/pile.css"));
  assert.deepEqual(p.installed, ["motion"]);
});
test("never sends the sign-in when it isn't needed", async () => {
  const p = setup({ token: "good" });
  await p.go("add", "pile");
  assert.ok(p.asked.length && p.asked.every((a) => !a.headers.authorization));
});
test("sends the sign-in only to api.github.com", async () => {
  const p = setup({ token: "good" });
  assert.equal(await p.go("add", "clock", "Pile"), 0);
  for (const a of p.asked) if (a.headers.authorization) assert.equal(new URL(a.url).host, "api.github.com");
  assert.ok(p.has("components/clock/clock.tsx") && p.has("components/pile/pile.tsx"));
});
test("explains how to get in without an invitation", async () => {
  for (const [token, words] of [["", /gh auth login/], ["bad", /Accept the invitation/]]) {
    const p = setup({ token });
    assert.equal(await p.go("add", "clock"), 1);
    assert.match(p.text(), words);
    assert.ok(!p.has("components"));
  }
});
test("doesn't touch your changes unless you say so", async () => {
  const p = setup({ folders: ["components/pile"] }), file = join(p.cwd, "components/pile/pile.tsx");
  writeFileSync(file, "mine");
  assert.equal(await p.go("add", "pile"), 1);
  assert.equal(readFileSync(file, "utf8"), "mine");
  assert.ok(!p.has("components/pile/pile.css"));
  assert.equal(await p.go("add", "pile", "--overwrite"), 0);
  assert.notEqual(readFileSync(file, "utf8"), "mine");
});
test("uses the folder you ask for, and doesn't install what you have", async () => {
  const p = setup({ pkg: { dependencies: { react: "19", motion: "15" } } });
  assert.equal(await p.go("add", "pile", "--path", "ui"), 0);
  assert.ok(p.has("ui/pile/pile.tsx"));
  assert.deepEqual(p.installed, []);
});
test("never writes outside the components folder", async () => {
  const p = setup({ token: "good" });
  assert.equal(await p.go("add", "bad"), 1);
  assert.match(p.text(), /Unexpected file/);
});
test("stops with a clear message", async () => {
  for (const [options, argv, words] of [
    [{ pkg: null }, ["add", "pile"], /no package\.json/], [{ pkg: {} }, ["add", "pile"], /doesn't use React/], [{ pkg: "broken" }, ["add", "pile"], /isn't valid JSON/], [{}, ["add"], /Which one/],
    [{ token: "good" }, ["add", "nope"], /no component called nope/], [{ online: false }, ["add", "pile"], /Couldn't reach GitHub/],
    [{}, ["remove"], /no command called remove/], [{}, ["add", "--nope"], /Unknown option/],
  ]) {
    const p = setup(options);
    assert.equal(await p.go(...argv), 1);
    assert.match(p.text(), words);
    assert.doesNotMatch(p.text(), /\n\s+at /);
  }
});
test("lists what you can use", async () => {
  const guest = setup(), friend = setup({ token: "good" });
  await guest.go("list"); await friend.go("list");
  assert.doesNotMatch(guest.text(), /clock/);
  assert.match(friend.text(), /clock/);
});
