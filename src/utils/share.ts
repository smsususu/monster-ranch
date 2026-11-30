export const PUBLIC_GAME_URL = 'https://smsususu.github.io/monster-ranch/';

export function buildXShareUrl(text: string): string {
  const params = new URLSearchParams({
    text,
    url: PUBLIC_GAME_URL,
  });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildTournamentWinShareText(
  monsterName: string,
  tournamentName: string
): string {
  return `『ぼくのモンスター牧場』で相棒の${monsterName}が${tournamentName}で優勝しました`;
}

export function buildGrandPrixShareText(monsterName: string): string {
  return `『ぼくのモンスター牧場』で相棒の${monsterName}が牧場グランプリ優勝。グランドチャンピオンになりました`;
}

export function buildHallOfFameShareText(monsterName: string): string {
  return `『ぼくのモンスター牧場』で相棒の${monsterName}が殿堂入りしました。いちばんの相棒です`;
}
