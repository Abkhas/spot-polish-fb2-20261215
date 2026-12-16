// The run's four rounds, drawn up from one seed: each round a port of its own with its own
// differences, so the harbor changes hour by hour as the hunt goes on.

import { RULES } from './config.js';
import { createRandom } from './random.js';
import { chooseDifferences, createPort, withDifferences } from './ports.js';

export function planRun(seed) {
  const random = createRandom(seed);
  const rounds = [];
  for (let index = 0; index < RULES.rounds; index += 1) {
    const port = createPort(random);
    const differences = chooseDifferences(random, port, RULES.differencesPerRound);
    rounds.push({ index, port, differences, changed: withDifferences(port, differences) });
  }
  return rounds;
}
