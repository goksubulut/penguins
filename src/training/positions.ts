// Section 8.5: preset 4×4 positions for Training Mode. Red (AI, MAX) is always to move.
import { initialState, makeState, type GameState } from '../engine';

export interface TrainingPosition {
  id: string;
  name: string;
  description: string;
  state: GameState;
  depth: 2 | 3;
}

const c = (r: number, cc: number) => ({ r, c: cc });

export const TRAINING_POSITIONS: TrainingPosition[] = [
  {
    id: 'start',
    name: 'Başlangıç',
    description: 'Boş 4×4 tahta, penguenler köşelerde.',
    state: initialState(4, 'red'),
    depth: 2,
  },
  {
    // Found by search: 3 options × 3 replies like AIMA Fig. 5.5. The first option (B) is
    // searched fully, the second (C) is cut off after its first reply, the third (D) is
    // searched fully with decreasing values — exactly the shape of slide 11 (a)–(f).
    id: 'slide11',
    name: 'Slayt 11',
    description: 'Slayttaki örnek gibi: ikinci seçeneğin (C) ilk cevabı budamaya yol açar.',
    state: makeState(4, c(2, 2), c(3, 3), 'red', [
      c(0, 0),
      c(0, 2),
      c(0, 3),
      c(1, 1),
      c(1, 2),
      c(2, 0),
      c(3, 1),
    ]),
    depth: 2,
  },
  {
    // Plain alpha-beta prunes nothing here; with move ordering pruning appears (slide 14).
    id: 'bad-order',
    name: 'Kötü sıralama',
    description:
      'Derinlik 2\'de sıralamasız alpha-beta hiç budayamaz. "Move ordering"i aç ve farkı gör.',
    state: makeState(4, c(1, 3), c(2, 3), 'red', [c(2, 1), c(2, 2), c(3, 3)]),
    depth: 2,
  },
  {
    id: 'endgame',
    name: 'Oyun sonu',
    description: '1–2 hamlede biten bir pozisyon: yapraklarda gerçek kazanç/kayıp var.',
    state: makeState(4, c(0, 1), c(1, 1), 'red', [
      c(0, 3),
      c(1, 0),
      c(1, 2),
      c(1, 3),
      c(2, 0),
      c(2, 1),
      c(2, 3),
      c(3, 3),
    ]),
    depth: 3,
  },
];
