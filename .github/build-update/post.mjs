// Posts one update per push: what changed, which files, and pictures of the current build.
// Runs in GitHub Actions after capture.mjs, in a separate job, so project code never sees the webhook links.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const WEBHOOK = /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/;
const SECRET = /https:\/\/\S*webhooks\/\d+\/\S+|\b(?:sk|rk|pk)[-_](?:live|proj|ant)[-_][\w-]{8,}|\bgh[pousr]_\w{20,}|\bgithub_pat_\w{20,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{30,}|\b\w+:\/\/[^\s:/]+:[^\s@]+@\S+/g;
const clean = (s) => String(s || "").replace(SECRET, "[removed]").replace(/([\\*_`~|\[\]<>])/g, "\\$1");
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\\$/, "")}…` : s);

export function buildPayload({ repo, branch, commits, compareUrl, headSha, files, images = [] }) {
  const lines = commits.map((c) => String(c.message || "").split("\n")[0].trim()).filter((m) => m && !/^Merge (?:pull request|branch|remote)/i.test(m));
  const unique = [...new Set(lines)].reverse(); // newest first
  const shown = unique.slice(0, 10).map((m) => `• ${cut(clean(m), 180)}`);
  if (unique.length > 10) shown.push(`…and ${unique.length - 10} more`);
  const groups = new Map();
  for (const f of files || []) { const k = f.filename.includes("/") ? `${f.filename.split("/")[0]}/` : f.filename; groups.set(k, (groups.get(k) || 0) + 1); }
  const top = [...groups].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${clean(k)} (${n})`).join(", ");
  const sum = (k) => (files || []).reduce((n, f) => n + (f[k] || 0), 0);
  const fields = files?.length ? [{ name: `Files changed: ${files.length >= 300 ? "300+" : files.length}`, value: cut(`${top}\n+${sum("additions")} / -${sum("deletions")} lines`, 1000) }] : [];
  const first = {
    title: cut(`${repo} updated: ${unique.length || commits.length} ${(unique.length || commits.length) === 1 ? "change" : "changes"}`, 250), url: compareUrl, color: 0x2dd4bf,
    description: cut(shown.join("\n") || "No commit messages.", 3500), fields,
    footer: { text: `${branch} · ${headSha.slice(0, 7)}${images.length ? " · pictures use demo data" : ""}` },
  };
  // Discord shows up to four pictures in one card when the embeds share a link.
  const embeds = images.slice(0, 4).map((name, i) => ({ ...(i ? {} : first), url: compareUrl, image: { url: `attachment://${name}` } }));
  return { embeds: embeds.length ? embeds : [first], allowed_mentions: { parse: [] } };
}

/** Public changelog only when GitHub clearly says the repository is public. */
export const targets = (isPrivate, project, global) => [project, isPrivate === false ? global : ""].map((u) => (u || "").trim()).filter((u) => WEBHOOK.test(u));

export async function send(url, payload, dir, images, fetchImpl = fetch) {
  for (let attempt = 0; ; attempt += 1) {
    const form = new FormData();
    form.append("payload_json", JSON.stringify(payload));
    images.forEach((n, i) => form.append(`files[${i}]`, new Blob([fs.readFileSync(path.join(dir, n))], { type: "image/jpeg" }), n));
    const res = await fetchImpl(`${url}?wait=true`, { method: "POST", body: form });
    if (res.ok) return;
    if (attempt >= 3 || (res.status !== 429 && res.status < 500)) throw new Error(`Discord refused the update (${res.status}).`);
    const wait = Number((await res.json().catch(() => ({}))).retry_after) || 2 ** attempt;
    await new Promise((r) => setTimeout(r, Math.min(wait, 30) * 1000));
  }
}

/** Everything since the last update that was posted, so pushes skipped while one was running are still listed. */
export async function changes(ev, branch, api) {
  const runs = await api(`actions/workflows/build-update.yml/runs?status=success&branch=${encodeURIComponent(branch)}&per_page=1`);
  for (const from of [runs?.workflow_runs?.[0]?.head_sha, ev.before]) {
    if (!from || /^0+$/.test(from) || from === ev.after) continue;
    const d = await api(`compare/${from}...${ev.after}`);
    if (d?.commits?.length) return { commits: d.commits.map((c) => c.commit), files: d.files || [], compareUrl: `${ev.repository.html_url}/compare/${from.slice(0, 12)}...${ev.after.slice(0, 12)}` };
  }
  return { commits: ev.commits || [], files: [], compareUrl: ev.compare || ev.repository.html_url };
}

async function main() {
  const env = process.env, ev = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, "utf8")), dir = env.PICTURES || "pictures";
  const to = targets(ev.repository.private, env.PROJECT_WEBHOOK, env.GLOBAL_WEBHOOK);
  if (!to.length) return console.log("::warning::No Discord link is saved for this project, so nothing was posted.");
  const images = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => /^[\w-]+\.jpg$/.test(f) && fs.statSync(path.join(dir, f)).size < 8e6).sort().slice(0, 4);
  const api = async (p) => { const r = await fetch(`${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/${p}`, { headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json" } }); return r.ok ? r.json() : null; };
  const { commits, files, compareUrl } = await changes(ev, env.GITHUB_REF_NAME, api);
  const payload = buildPayload({ repo: ev.repository.name, branch: env.GITHUB_REF_NAME, commits, compareUrl, headSha: ev.after || env.GITHUB_SHA, files, images });
  for (const url of to) await send(url, payload, dir, images);
  console.log(`Posted ${commits.length} commits and ${images.length} pictures to ${to.length} channel(s).`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e.message.replace(SECRET, "[removed]")); process.exit(1); });
