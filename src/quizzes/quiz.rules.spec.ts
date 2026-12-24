import { describe, expect, it } from 'vitest';
import { computeScore, findQuizProblem, totalSeconds } from './quiz.rules';

describe('US-24 — Know my score', () => {
  it('Given 10 correct answers out of 15, When the score is computed, Then it equals 67', () => {
    const correct = 10;

    const score = computeScore(correct, 15);

    expect(score).toBe(67);
  });
});

describe('US-23 — Take the quiz', () => {
  it('Given no custom duration, When the time is computed, Then each question counts', () => {
    const perQuestion = [60, 60, 60];

    const seconds = totalSeconds(null, perQuestion);

    expect(seconds).toBe(180);
  });
});

describe('US-14 — Create a quiz', () => {
  it('Given two correct options, When the quiz is checked, Then a problem is reported', () => {
    const options = [{ title: 'A', isCorrect: true }, { title: 'B', isCorrect: true }];

    const problem = findQuizProblem([{ options }]);

    expect(problem).not.toBeNull();
  });
});
