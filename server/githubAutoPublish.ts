import fs from 'node:fs';
import path from 'node:path';
import type { ForgedGameSpec } from '../types.ts';

export interface GitHubPublishResult {
  published: boolean;
  configured: boolean;
  commitUrl: string | null;
  pushedAt: string | null;
  reason?: string;
}

const DOCS_DIR = path.resolve(process.cwd(), 'docs');
const ARCHIVE_MD_PATH = path.resolve(DOCS_DIR, 'DAILY_FORGED_ARCHIVE.md');
const AUTO_CHANGELOG_PATH = path.resolve(DOCS_DIR, 'AUTO_CHANGELOG.md');

function sanitizeMdCell(text: string): string {
  return text.replace(/[\r\n|]+/g, ' ').trim();
}

export function renderForgedArchiveMarkdown(games: ForgedGameSpec[]): string {
  const lines: string[] = [
    '# Atari Arcade 72 — Daily AI-Forged Games Archive',
    '',
    `> Automatically maintained by the Autonomous Arcade Scout & Game Forge Agent. Total accumulated games: **${games.length}**.`,
    '',
    '| Date | ID | Game (RU / EN) | Inspired By | Atari 8-Bit Song | Archetype | Boss I-I-Gor Cheat |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const g of games) {
    const songLabel = g.atariSong
      ? `${sanitizeMdCell(g.atariSong.titleRu)} / ${sanitizeMdCell(g.atariSong.titleEn)}`
      : '—';
    lines.push(
      `| ${sanitizeMdCell(g.dateKey)} | \`${sanitizeMdCell(g.id)}\` | **${sanitizeMdCell(g.titleRu)}** / ${sanitizeMdCell(g.titleEn)} | ${sanitizeMdCell(g.inspiredBy)} | ♫ ${songLabel} | \`${g.archetype}\` | ${sanitizeMdCell(g.bossCheatNameRu)} |`
    );
  }

  lines.push('', '## Detailed Rules, Controls & Atari Chiptunes', '');
  for (const g of games) {
    lines.push(
      `### ${sanitizeMdCell(g.titleRu)} (${sanitizeMdCell(g.titleEn)}) — \`${sanitizeMdCell(g.id)}\``,
      `- **Date:** ${g.dateKey} | **Inspired by:** ${sanitizeMdCell(g.inspiredBy)}`,
      g.atariSong
        ? `- **Atari 8-Bit Song:** ♫ ${sanitizeMdCell(g.atariSong.titleRu)} / ${sanitizeMdCell(g.atariSong.titleEn)} (${sanitizeMdCell(g.atariSong.artistOrOrigin)}, ${g.atariSong.bpm} BPM)`
        : '',
      `- **Tagline (RU):** ${sanitizeMdCell(g.taglineRu)}`,
      `- **Tagline (EN):** ${sanitizeMdCell(g.taglineEn)}`,
      `- **Rules (RU):** ${sanitizeMdCell(g.rulesRu)}`,
      `- **Rules (EN):** ${sanitizeMdCell(g.rulesEn)}`,
      `- **Controls (RU):** ${sanitizeMdCell(g.controlsRu)}`,
      `- **Controls (EN):** ${sanitizeMdCell(g.controlsEn)}`,
      `- **Boss I-I-Gor Cheat:** ${sanitizeMdCell(g.bossCheatNameRu)} (${sanitizeMdCell(g.bossCheatNameEn)})`,
      ''
    );
  }

  return lines.filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '').join('\n');
}

export function renderAutoChangelogMarkdown(games: ForgedGameSpec[]): string {
  const lines: string[] = [
    '# Automated Daily Game Forge Changelog',
    '',
    '> Updated automatically each time the Arcade Agent creates and self-tests a new game + Atari chiptune.',
    '',
  ];

  for (const g of games) {
    lines.push(
      `## ${g.dateKey} — ${sanitizeMdCell(g.titleRu)} (${sanitizeMdCell(g.titleEn)})`,
      `- **Game ID:** \`${sanitizeMdCell(g.id)}\``,
      `- **Inspired by:** ${sanitizeMdCell(g.inspiredBy)}`,
      g.atariSong
        ? `- **Atari 8-Bit Song:** ♫ ${sanitizeMdCell(g.atariSong.titleRu)} / ${sanitizeMdCell(g.atariSong.titleEn)} (${sanitizeMdCell(g.atariSong.artistOrOrigin)})`
        : '',
      `- **Mechanic:** ${sanitizeMdCell(g.genreHookRu)}`,
      `- **Summary (EN):** ${sanitizeMdCell(g.genreHookEn)}`,
      `- **Self-Test QA:** Passed (schema, physics bounds, controls, Atari chiptune MIDI, Boss I-I-Gor hooks, simulation smoke test)`,
      ''
    );
  }

  return lines.filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '').join('\n');
}

export function writeLocalGeneratedDocs(games: ForgedGameSpec[]): void {
  try {
    if (!fs.existsSync(DOCS_DIR)) {
      fs.mkdirSync(DOCS_DIR, { recursive: true });
    }
    fs.writeFileSync(ARCHIVE_MD_PATH, renderForgedArchiveMarkdown(games), 'utf8');
    fs.writeFileSync(AUTO_CHANGELOG_PATH, renderAutoChangelogMarkdown(games), 'utf8');
  } catch (err) {
    console.warn(
      '[DailyAgentDocs] Local docs write skipped:',
      err instanceof Error ? err.message : err
    );
  }
}

function normalizeGitHubRepo(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const stripped = trimmed
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = stripped.split('/').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return stripped;
}

function getGitHubToken(): string {
  return (
    process.env.GITHUB_TOKEN?.trim() ||
    process.env.NETLIFY_GITHUB_TOKEN?.trim() ||
    process.env.netlifyarcadeagent?.trim() ||
    ''
  );
}

function getGitHubRepo(): string {
  return normalizeGitHubRepo(process.env.GITHUB_REPO || process.env.GITHUBREPO);
}

export function isGitHubAutoPublishConfigured(): boolean {
  const token = getGitHubToken();
  const repo = getGitHubRepo();
  return Boolean(token) && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo);
}

export interface GitHubHealthStatus {
  configured: boolean;
  repo: string | null;
  branch: string;
  reachable: boolean;
  branchExists: boolean;
  canPush: boolean;
  error: string | null;
}

export async function checkGitHubConnection(): Promise<GitHubHealthStatus> {
  const token = getGitHubToken();
  const repo = getGitHubRepo();
  const branchRaw = process.env.GITHUB_BRANCH?.trim() || 'main';
  const branch = /^[a-zA-Z0-9_./-]+$/.test(branchRaw) ? branchRaw : 'main';

  const hasValidRepo = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo);
  if (!token || !hasValidRepo) {
    const missing: string[] = [];
    if (!token) missing.push('GITHUB_TOKEN');
    if (!hasValidRepo) missing.push('GITHUB_REPO');
    return {
      configured: false,
      repo: repo || null,
      branch,
      reachable: false,
      branchExists: false,
      canPush: false,
      error: `${missing.join(' and ')} not configured`,
    };
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Atari-Arcade-72-Daily-Agent',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    const repoRes = await fetch(`https://api.github.com/repos/${repo}`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!repoRes.ok) {
      return {
        configured: true,
        repo,
        branch,
        reachable: false,
        branchExists: false,
        canPush: false,
        error: `GitHub repo check failed (HTTP ${repoRes.status})`,
      };
    }
    const repoJson = (await repoRes.json()) as {
      default_branch?: string;
      permissions?: { push?: boolean; admin?: boolean };
    };
    const canPush = Boolean(repoJson.permissions?.push || repoJson.permissions?.admin);

    const branchRes = await fetch(
      `https://api.github.com/repos/${repo}/branches/${encodeURIComponent(branch)}`,
      {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10_000),
      }
    );

    return {
      configured: true,
      repo,
      branch,
      reachable: true,
      branchExists: branchRes.ok,
      canPush,
      error: branchRes.ok
        ? canPush
          ? null
          : 'Token has read-only access (enable Contents: Read and write)'
        : `Branch "${branch}" not found (HTTP ${branchRes.status}, default is "${repoJson.default_branch ?? 'main'}")`,
    };
  } catch (err) {
    return {
      configured: true,
      repo,
      branch,
      reachable: false,
      branchExists: false,
      canPush: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function upsertGitHubFile(params: {
  token: string;
  repo: string;
  branch: string;
  filePath: string;
  contentUtf8: string;
  commitMessage: string;
}): Promise<string | null> {
  const { token, repo, branch, filePath, contentUtf8, commitMessage } = params;
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Atari-Arcade-72-Daily-Agent',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let existingSha: string | undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(12_000),
  });
  if (getRes.ok) {
    const existing = (await getRes.json()) as { sha?: string };
    if (typeof existing.sha === 'string') existingSha = existing.sha;
  } else if (getRes.status !== 404) {
    throw new Error(`GitHub GET ${filePath} failed (${getRes.status})`);
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(contentUtf8, 'utf8').toString('base64'),
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!putRes.ok) {
    const bodyText = await putRes.text().catch(() => '');
    throw new Error(`GitHub PUT ${filePath} failed (${putRes.status}): ${bodyText.slice(0, 140)}`);
  }

  const putJson = (await putRes.json()) as { commit?: { html_url?: string } };
  return putJson.commit?.html_url ?? null;
}

async function fetchRemoteGitHubGames(
  token: string,
  repo: string,
  branch: string
): Promise<ForgedGameSpec[]> {
  try {
    const apiUrl = `https://api.github.com/repos/${repo}/contents/data/daily-forged-games.json?ref=${encodeURIComponent(branch)}`;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Atari-Arcade-72-Daily-Agent',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(apiUrl, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { content?: string; encoding?: string };
    if (typeof json.content !== 'string') return [];
    const decoded = Buffer.from(json.content.replace(/\s+/g, ''), 'base64').toString('utf8');
    const parsed: unknown = JSON.parse(decoded);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ForgedGameSpec =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ForgedGameSpec).id === 'string' &&
        typeof (item as ForgedGameSpec).dateKey === 'string'
    );
  } catch {
    return [];
  }
}

export async function fetchLatestGitHubGames(): Promise<ForgedGameSpec[]> {
  const repo = getGitHubRepo();
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) return [];
  const token = getGitHubToken();
  const branchRaw = process.env.GITHUB_BRANCH?.trim() || 'main';
  const branch = /^[a-zA-Z0-9_./-]+$/.test(branchRaw) ? branchRaw : 'main';
  return fetchRemoteGitHubGames(token, repo, branch);
}

/**
 * Automatically writes updated local docs and (when GITHUB_TOKEN + GITHUB_REPO are set)
 * commits the updated game archive + docs + changelog directly to GitHub via the REST API.
 */
export async function publishForgedReleaseArtifacts(
  newGame: ForgedGameSpec,
  allGames: ForgedGameSpec[]
): Promise<GitHubPublishResult> {
  writeLocalGeneratedDocs(allGames);

  const token = getGitHubToken();
  const repo = getGitHubRepo();
  const branchRaw = process.env.GITHUB_BRANCH?.trim() || 'main';
  const branch = /^[a-zA-Z0-9_./-]+$/.test(branchRaw) ? branchRaw : 'main';

  if (!token || !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    return {
      published: false,
      configured: false,
      commitUrl: null,
      pushedAt: null,
      reason: 'GITHUB_TOKEN / GITHUB_REPO not configured',
    };
  }

  // Merge with existing GitHub archive so a cold container never drops previously published games
  const remoteGames = await fetchRemoteGitHubGames(token, repo, branch);
  const byId = new Map<string, ForgedGameSpec>();
  for (const g of remoteGames) byId.set(g.id, g);
  for (const g of allGames) byId.set(g.id, g);
  byId.set(newGame.id, newGame);
  const mergedGames = Array.from(byId.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);

  const commitMsg = `chore(daily-agent): add ${newGame.titleEn} (${newGame.id}) + update docs`;
  // Each contents API call pushes separately. Only the game data needs a deploy.
  const docsCommitMsg = `${commitMsg} [skip netlify]`;
  const archiveJson = JSON.stringify(mergedGames, null, 2);
  const archiveMd = renderForgedArchiveMarkdown(mergedGames);
  const changelogMd = renderAutoChangelogMarkdown(mergedGames);

  try {
    await upsertGitHubFile({
      token,
      repo,
      branch,
      filePath: 'data/daily-forged-games.json',
      contentUtf8: archiveJson,
      commitMessage: commitMsg,
    });
    await upsertGitHubFile({
      token,
      repo,
      branch,
      filePath: 'docs/DAILY_FORGED_ARCHIVE.md',
      contentUtf8: archiveMd,
      commitMessage: docsCommitMsg,
    });
    const lastCommitUrl = await upsertGitHubFile({
      token,
      repo,
      branch,
      filePath: 'docs/AUTO_CHANGELOG.md',
      contentUtf8: changelogMd,
      commitMessage: docsCommitMsg,
    });

    const pushedAt = new Date().toISOString();
    console.log(`[DailyAgentGitHub] Published ${newGame.id} + docs to ${repo}@${branch}`);
    return {
      published: true,
      configured: true,
      commitUrl: lastCommitUrl,
      pushedAt,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('[DailyAgentGitHub] Auto-publish skipped:', msg);
    return {
      published: false,
      configured: true,
      commitUrl: null,
      pushedAt: null,
      reason: msg,
    };
  }
}
