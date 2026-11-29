// Run with: npm run test:wilson
import { wilsonScore } from '../server/utils/wilson.js';

const examples = [
  { name: 'A: 2 up, 0 down', up: 2, down: 0 },
  { name: 'B: 100 up, 5 down', up: 100, down: 5 },
  { name: 'C: 10 up, 10 down', up: 10, down: 10 },
  { name: 'D: no votes', up: 0, down: 0 },
];

for (const e of examples) {
  const ratio = e.up + e.down === 0 ? '-' : `${Math.round((e.up / (e.up + e.down)) * 100)}%`;
  console.log(`${e.name.padEnd(20)} ratio ${ratio.padEnd(5)} wilson ${wilsonScore(e.up, e.down).toFixed(3)}`);
}

const check = (name, condition) => console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}`);
console.log('');
check('B (100/5) ranks above A (2/0)', wilsonScore(100, 5) > wilsonScore(2, 0));
check('no votes gives 0', wilsonScore(0, 0) === 0);
check('score stays between 0 and 1', wilsonScore(50, 3) > 0 && wilsonScore(50, 3) < 1);
