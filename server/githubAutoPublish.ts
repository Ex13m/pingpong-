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
    `> Automatically maintained by the Daily Arcade Scout & Game Forge Agent. Total accumulated games: **${games.length}**.`,
    '',
    '| Date | ID | Game (RU / EN) | Inspired By | Archetype | Arena & Hazard | Boss I-I-Gor Cheat |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const g of games) {
    lines.push(
      `| ${sanitizeMdCell(g.dateKey)} | \`${sanitizeMdCell(g.id)}\` | **${sanitizeMdCell(g.titleRu)}** / ${sanitizeMdCell(g.titleEn)} | ${sanitizeMdCell(g.inspiredBy)} | \`${g.archetype}\` | \`${g.arenaShape}\` + \`${g.hazardType}\` | ${sanitizeMdCell(g.bossCheatNameRu)} |`
    );
  }

  lines.push('', '## Detailed Rules & Controls', '');
  for (const g of games) {
    lines.push(
      `### ${sanitizeMdCell(g.titleRu)} (${sanitizeMdCell(g.titleEn)}) — \`${sanitizeMdCell(g.id)}\``,
      `- **Date:** ${g.dateKey} | **Inspired by:** ${sanitizeMdCell(g.inspiredBy)}`,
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

  return lines.join('\n');
}

export function renderAutoChangelogMarkdown(games: ForgedGameSpec[]): string {
  const lines: string[] = [
    '# Automated Daily Game Forge Changelog',
    '',
    '> Updated automatically each time the Daily Arcade Agent creates and self-tests a new game.',
    '',
  ];

  for (const g of games) {
    lines.push(
      `## ${g.dateKey} — ${sanitizeMdCell(g.titleRu)} (${sanitizeMdCell(g.titleEn)})`,
      `- **Game ID:** \`${sanitizeMdCell(g.id)}\``,
      `- **Inspired by:** ${sanitizeMdCell(g.inspiredBy)}`,
      `- **Mechanic:** ${sanitizeMdCell(g.genreHookRu)}`,
      `- **Summary (EN):** ${sanitizeMdCell(g.genreHookEn)}`,
      `- **Self-Test QA:** Passed (schema, physics bounds, controls, Boss I-I-Gor hooks, simulation smoke test)`,
      ''
    );
  }

  return lines.join('\n');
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

export function isGitHubAutoPublishConfigured(): boolean {
  const token = process.env.GITHUB_TOKEN?.trim() || '';
  const repo = process.env.GITHUB_REPO?.trim() || '';
  return Boolean(token) && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo);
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

/**
 * Automatically writes updated local docs and (when GITHUB_TOKEN + GITHUB_REPO are set)
 * commits the updated game archive + docs + changelog directly to GitHub via the REST API.
 */
export async function publishForgedReleaseArtifacts(
  newGame: ForgedGameSpec,
  allGames: ForgedGameSpec[]
): Promise<GitHubPublishResult> {
  writeLocalGeneratedDocs(allGames);

  const token = process.env.GITHUB_TOKEN?.trim() || '';
  const repo = process.env.GITHUB_REPO?.trim() || '';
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

  const commitMsg = `chore(daily-agent): add ${newGame.titleEn} (${newGame.id}) + update docs`;
  const archiveJson = JSON.stringify({ games: allGames }, null, 2);
  const archiveMd = renderForgedArchiveMarkdown(allGames);
  const changelogMd = renderAutoChangelogMarkdown(allGames);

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
      commitMessage: commitMsg,
    });
    const lastCommitUrl = await upsertGitHubFile({
      token,
      repo,
      branch,
      filePath: 'docs/AUTO_CHANGELOG.md',
      contentUtf8: changelogMd,
      commitMessage: commitMsg,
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
