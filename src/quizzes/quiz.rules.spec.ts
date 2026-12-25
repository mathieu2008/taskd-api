import { describe, expect, it } from 'vitest';
import { computeScore, findQuizProblem, totalSeconds, orderFor } from './quiz.rules';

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

describe('US-45 — Question order', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('Given no shuffle, When ordering, Then the order is kept', () => {
    const shuffle = false;

    const result = orderFor(items, 'seed', shuffle);

    expect(result).toEqual(items);
  });

  it('Given shuffle, When ordering twice, Then the order is stable', () => {
    const first = orderFor(items, 'seed', true);

    const second = orderFor(items, 'seed', true);

    expect(second).toEqual(first);
  });
});

describe('US-14 — Option checks', () => {
  it('Given duplicate options, When the quiz is checked, Then a problem is reported', () => {
    const options = [{ title: 'A', isCorrect: true }, { title: 'a', isCorrect: false }];

    const problem = findQuizProblem([{ options }]);

    expect(problem).not.toBeNull();
  });

  it('Given a valid question, When the quiz is checked, Then no problem is reported', () => {
    const options = [{ title: 'A', isCorrect: true }, { title: 'B', isCorrect: false }];

    const problem = findQuizProblem([{ options }]);

    expect(problem).toBeNull();
  });
});
