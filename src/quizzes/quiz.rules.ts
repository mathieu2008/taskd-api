import { createHash } from 'node:crypto';

export const computeScore = (correct: number, total: number): number =>
  total === 0 ? 0 : Math.round((correct * 100) / total);

export const totalSeconds = (durationMinutes: number | null, perQuestion: number[]): number =>
  durationMinutes ? durationMinutes * 60 : perQuestion.reduce((sum, s) => sum + s, 0);

// Ordre "aléatoire" mais stable pour une même tentative
export function orderFor<T extends { id: string }>(items: T[], seed: string, shuffle: boolean): T[] {
  if (!shuffle) return items;
  const key = (item: T) => createHash('md5').update(seed + item.id).digest('hex');
  return [...items].sort((a, b) => key(a).localeCompare(key(b)));
}

export function findQuizProblem(
  questions: { options: { title: string; isCorrect: boolean }[] }[],
): string | null {
  for (const [i, question] of questions.entries()) {
    const titles = question.options.map((o) => o.title.trim().toLowerCase());
    if (new Set(titles).size !== titles.length) return `Question ${i + 1} : deux options identiques`;
    if (question.options.filter((o) => o.isCorrect).length !== 1)
      return `Question ${i + 1} : il faut exactement une bonne réponse`;
  }
  return null;
}
