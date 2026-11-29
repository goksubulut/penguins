// Slides 17–21: heuristic evaluation functions. Always scored from RED's (AI, MAX) view.
import { mobility, type GameState } from '../engine';
import { territory } from './territory';

export type EvalName = 'E1' | 'E2' | 'E3' | 'E4';

export interface EvalWeights {
  w1: number;
  w2: number;
}

/** Slide 19 weighted linear function weights (initial values, see docs/PLAN.md 7.4). */
export const DEFAULT_WEIGHTS: EvalWeights = { w1: 1, w2: 0.5 };

export const EVAL_LABELS: Record<EvalName, string> = {
  E1: 'Hareket farkı',
  E2: 'Temkinli',
  E3: 'Saldırgan',
  E4: 'Ağırlıklı doğrusal',
};

export type Evaluator = (s: GameState) => number;

/** Slide 17: EVAL(s). Returns a function so weights can be bound once per search. */
export function evaluate(name: EvalName, weights: EvalWeights = DEFAULT_WEIGHTS): Evaluator {
  switch (name) {
    case 'E1':
      return (s) => mobility(s, 'red') - mobility(s, 'blue');
    case 'E2':
      return (s) => 2 * mobility(s, 'red') - mobility(s, 'blue');
    case 'E3':
      return (s) => mobility(s, 'red') - 2 * mobility(s, 'blue');
    case 'E4':
      // Slide 19: w1·f1(s) + w2·f2(s)
      return (s) => {
        const t = territory(s);
        return (
          weights.w1 * (mobility(s, 'red') - mobility(s, 'blue')) + weights.w2 * (t.red - t.blue)
        );
      };
  }
}
