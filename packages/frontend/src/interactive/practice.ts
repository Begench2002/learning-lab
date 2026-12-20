import { createContext } from 'react';

export type PracticeAction = 'hint' | 'check';
export type PracticeHandler = (action: PracticeAction) => string;

// Register the last exercise the learner interacted with.
export const PracticeContext = createContext<((handler: PracticeHandler | null) => void) | null>(null);

export function binaryFeedback(value: number, target: number, hint: boolean) {
  if (value === target) return 'Correct! You built ' + target + '.';
  if (!hint) {
    return (
      'Your total is ' +
      Math.abs(target - value) +
      (value < target ? ' too low.' : ' too high.') +
      ' Try again.'
    );
  }
  const weight = 2 ** (31 - Math.clz32(target ^ value));
  return (
    'Look at the ' + weight + ' switch. What happens if you turn it ' + (value & weight ? 'off' : 'on') + '?'
  );
}
