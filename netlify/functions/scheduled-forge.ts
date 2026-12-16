import { runDailyGameForgeAgent } from '../../server/dailyGameAgent.ts';

/**
 * Netlify Scheduled Function (runs automatically every 3 days at 00:05 UTC):
 * Scouts & forges 1 distinct arcade game + famous Atari 8-bit chiptune within the
 * monthly token budget, runs automated QA self-tests, and commits directly to GitHub
 * (which triggers an automatic Netlify site rebuild).
 */
export default async function handler(): Promise<void> {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    console.log('[NetlifyScheduledForge] Skipped: GEMINI_API_KEY is not configured.');
    return;
  }

  try {
    const game = await runDailyGameForgeAgent({ force: false });
    console.log(`[NetlifyScheduledForge] Active game ready: ${game.id} (${game.titleEn})`);
  } catch (err) {
    console.error(
      '[NetlifyScheduledForge] Run failed:',
      err instanceof Error ? err.message : String(err)
    );
  }
}

export const config = {
  schedule: '5 0 */2 * *',
};
