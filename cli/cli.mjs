import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";

/** The free components are open to everybody. The rest live in a private repository, for people with an invitation. */
const FREE = "ftosses/bruto-ui", PRO = "bruto-ui/bruto-ui-pro";

const HELP = `Bruto UI: brutalist website components for portfolios and studios.

  npx bruto-ui list                 See the components
  npx bruto-ui add <name> [<name>]  Copy components into your project

  --path <folder>   Where to put them. By default, your components folder
  --overwrite       Replace files you already have

https://brutoui.space`;

const CSS = `:root {
  --bruto-paper: #fff;
  --bruto-ink: #000;
  --bruto-link: #00f;
  --bruto-font: "Your typeface", sans-serif;
  --bruto-size: 18px;
}`;

/** An error we can explain. Anything else is a bug and shows its stack. */
class Stop extends Error {}

/** The person's own GitHub sign-in. It is only ever sent to api.github.com. */
function githubToken() {
  const fromEnv = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (fromEnv) return fromEnv;
  try { return execFileSync("gh", ["auth", "token", "--hostname", "github.com"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; }
}

/** Reads one file of a repository. Returns null when it isn't there, or we aren't allowed to see it. */
async function read(io, repo, path, token) {
  const url = token ? `https://api.github.com/repos/${repo}/contents/${path}` : `https://raw.githubusercontent.com/${repo}/HEAD/${path}`;
  const headers = token ? { accept: "application/vnd.github.raw+json", authorization: `Bearer ${token}`, "user-agent": "bruto-ui" } : {};
  let r;
  try { r = await io.fetch(url, { headers }); } catch { throw new Stop("Couldn't reach GitHub. Check your connection and try again."); }
  if ([401, 403, 404].includes(r.status)) return null;
  if (!r.ok) throw new Stop(`GitHub answered with an error (${r.status}). Try again in a minute.`);
  return r.text();
}

async function catalogue(io, repo, token) {
  const text = await read(io, repo, "registry.json", token);
  return text ? JSON.parse(text).items.map((item) => ({ ...item, repo, token })) : null;
}

const noAccess = (token) => token
  ? `Your GitHub account can't see the private repository. Accept the invitation at https://github.com/${PRO}/invitations, or sign in with the account that was invited: gh auth login`
  : "The rest of the components are private. If you have an invitation, install the GitHub CLI (https://cli.github.com) and sign in: gh auth login";

/** Where components go: the folder the project already has, or the usual one. */
function componentsFolder(cwd) {
  const found = ["src/components", "components", "app/components"].find((d) => existsSync(join(cwd, d)));
  return found ?? (existsSync(join(cwd, "src")) ? "src/components" : "components");
}

/** The package manager is the one whose lockfile is closest, so it also works inside a monorepo. */
function packageManager(cwd) {
  const locks = { "pnpm-lock.yaml": "pnpm", "yarn.lock": "yarn", "bun.lock": "bun", "bun.lockb": "bun", "package-lock.json": "npm" };
  for (let dir = cwd; ; dir = dirname(dir)) {
    for (const file in locks) if (existsSync(join(dir, file))) return locks[file];
    if (dir === dirname(dir)) return "npm";
  }
}

function install(cwd, names) {
  const pm = packageManager(cwd), args = [pm === "npm" ? "install" : "add", ...names];
  // On Windows package managers are .cmd files, which need a shell. The names were checked before.
  const r = spawnSync(pm, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  return { ok: r.status === 0, command: [pm, ...args].join(" ") };
}

async function add(io, names, options) {
  const { cwd, log } = io;
  if (!names.length) throw new Stop("Which one? For example: npx bruto-ui add pile. To see them all: npx bruto-ui list");
  const manifest = join(cwd, "package.json");
  if (!existsSync(manifest)) throw new Stop("There's no package.json here. Run this in the folder of your project.");
  let pkg;
  try { pkg = JSON.parse(readFileSync(manifest, "utf8")); } catch { throw new Stop("The package.json here isn't valid JSON. Fix it and try again."); }
  const has = { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies };
  if (!has.react) throw new Stop("This project doesn't use React, and these are React components.");

  const free = (await catalogue(io, FREE)) ?? [];
  const wanted = [...new Set(names.map((n) => n.toLowerCase()))];
  let all = free;
  if (wanted.some((n) => !free.some((i) => i.name === n))) {
    const token = io.token(), pro = token ? await catalogue(io, PRO, token) : null;
    if (!pro) throw new Stop(`${wanted.filter((n) => !free.some((i) => i.name === n)).join(", ")}: not one of the free components (${free.map((i) => i.name).join(", ")}).\n${noAccess(token)}`);
    all = [...free, ...pro];
  }
  const items = wanted.map((n) => {
    const item = all.find((i) => i.name === n);
    if (!item) throw new Stop(`There's no component called ${n}. To see them all: npx bruto-ui list`);
    return item;
  });

  // Read and check everything first, so a problem never leaves half a component behind.
  const root = resolve(cwd, options.path ?? componentsFolder(cwd)), files = [];
  for (const item of items) for (const f of item.files) {
    const to = resolve(root, f.path.replace(/^components\//, ""));
    if (!to.startsWith(root + sep)) throw new Stop(`Unexpected file: ${f.path}`);
    const text = await read(io, item.repo, f.path, item.token);
    if (text === null) throw new Stop(`Couldn't read ${f.path} from GitHub. Try again in a minute.`);
    files.push({ to, text, name: relative(cwd, to) });
  }
  const yours = files.filter((f) => existsSync(f.to) && readFileSync(f.to, "utf8") !== f.text);
  if (yours.length && !options.overwrite) throw new Stop(`You already have these files, and they're different:\n${yours.map((f) => `  ${f.name}`).join("\n")}\nNothing was changed. To replace them, add --overwrite.`);

  for (const f of files) { mkdirSync(dirname(f.to), { recursive: true }); writeFileSync(f.to, f.text); log(`  ${f.name}`); }

  const missing = [...new Set(items.flatMap((i) => i.dependencies ?? []))].filter((d) => !has[d]);
  if (missing.some((d) => !/^(@[\w-]+\/)?[\w][\w.-]*$/.test(d))) throw new Stop("Unexpected package name.");
  let failed = "";
  if (missing.length) { const r = io.install(cwd, missing); if (!r.ok) failed = r.command; }

  log(`\nAdded ${items.map((i) => i.title).join(", ")}. The code is yours to change.\n`);
  log(`Set your colours and your typeface in your CSS, once:\n\n${CSS}\n`);
  for (const i of items) log(`How to use ${i.title}: https://github.com/${i.repo}#${i.name}`);
  if (failed) throw new Stop(`The files are in place, but a package didn't install. Run: ${failed}`);
}

async function list(io) {
  const free = await catalogue(io, FREE), token = io.token(), pro = token ? await catalogue(io, PRO, token) : null;
  if (!free) throw new Stop("Couldn't read the list from GitHub. Try again in a minute.");
  const show = (items) => { for (const i of items) io.log(`  ${i.name.padEnd(10)}${i.description}`); };
  io.log("Free"); show(free);
  if (pro) { io.log("\nWith your invitation"); show(pro.filter((p) => !free.some((f) => f.name === p.name))); }
  else io.log(`\n${noAccess(token)}`);
  io.log("\nTo add one: npx bruto-ui add pile");
}

/** `io` is everything that touches the outside, so the tests can replace it. Returns the exit code. */
export async function run(argv, io = {}) {
  io = { cwd: process.cwd(), fetch: globalThis.fetch, token: githubToken, install, log: console.log, error: console.error, ...io };
  try {
    let parsed;
    try {
      parsed = parseArgs({ args: argv, allowPositionals: true, options: { path: { type: "string" }, overwrite: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" } } });
    } catch (e) { throw new Stop(`${e.message}\n\n${HELP}`); }
    const { values, positionals: [command, ...names] } = parsed;
    if (values.version) io.log(JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version);
    else if (values.help || !command) io.log(HELP);
    else if (command === "list") await list(io);
    else if (command === "add") await add(io, names, values);
    else throw new Stop(`There's no command called ${command}.\n\n${HELP}`);
    return 0;
  } catch (e) {
    io.error(e instanceof Stop ? e.message : e);
    return 1;
  }
}
