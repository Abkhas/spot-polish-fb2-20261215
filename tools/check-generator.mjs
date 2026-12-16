// A build-time check of the port generator: over many seeds, every round lays out a port with
// enough different elements for its differences, and each harbor stays inside its frame.
// Run: node tools/check-generator.mjs

import { RULES } from '../game/src/config.js';
import { createRandom } from '../game/src/random.js';
import { chooseDifferences, createPort, portInFrame } from '../game/src/ports.js';

let seeds = 0;
let worst = Infinity;
for (let seed = 0; seed < 300; seed += 1) {
  const random = createRandom(seed);
  for (let round = 0; round < RULES.rounds; round += 1) {
    const port = createPort(random);
    const differences = chooseDifferences(random, port, RULES.differencesPerRound);
    if (!portInFrame(port)) throw new Error(`seed ${seed} round ${round}: an element left the frame`);
    const names = new Set(differences.map((d) => d.el.name));
    if (names.size !== differences.length) throw new Error(`seed ${seed} round ${round}: two differences share an element`);
    for (let i = 0; i < differences.length; i += 1) {
      for (let j = i + 1; j < differences.length; j += 1) {
        const a = differences[i];
        const b = differences[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) throw new Error(`seed ${seed} round ${round}: rings overlap`);
      }
    }
    worst = Math.min(worst, differences.length);
    if (differences.length < RULES.differencesPerRound) {
      console.error(`seed ${seed} round ${round}: only ${differences.length} differences`);
      process.exitCode = 1;
    }
    seeds += 1;
  }
}
console.log(`checked ${seeds} ports; fewest differences ${worst} (wanted ${RULES.differencesPerRound})`);
