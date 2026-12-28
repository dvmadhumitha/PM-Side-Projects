// Checks the attempt history (src/exams/tries.js): a finished exercise keeps
// its last ten attempts newest first, an older record without a history still
// counts as one attempt, the best is the highest share and ties go to the
// earliest, and "ricomincia da capo" keeps the history and nothing else.
import { KEEP, bestNow, bestOf, currentTries, finished, restarted, shareOf, triesOf, withTry } from '../src/exams/tries.js';

let failures = 0;
const check = (ok, what) => {
  if (!ok) {
    console.error(`  FAIL  ${what}`);
    failures += 1;
  }
};

// A first attempt against nothing at all.
const first = withTry(undefined, 3, 4, 1000);
check(first.score === 3 && first.max === 4 && first.ts === 1000, 'a first attempt records its score');
check(first.tries.length === 1, 'a first attempt makes a history of one');

// A second attempt goes in front and the record shows the newest.
const second = withTry(first, 1, 4, 2000);
check(second.tries.length === 2, 'a second attempt is added');
check(second.tries[0].ts === 2000 && second.tries[1].ts === 1000, 'newest attempt first');
check(second.score === 1, 'the record itself shows the newest attempt, not the best');

// Never more than KEEP.
let many = undefined;
for (let i = 0; i < KEEP + 6; i += 1) many = withTry(many, i, 20, i);
check(many.tries.length === KEEP, `no more than ${KEEP} attempts are kept`);
check(many.tries[0].ts === KEEP + 5, 'the newest survives');
check(!many.tries.some((t) => t.ts === 0), 'the oldest is dropped');

// A record from before histories existed.
check(triesOf({ score: 2, max: 3, ts: 7 }).length === 1, 'an old record counts as one attempt');
check(triesOf({}).length === 0, 'an empty record has no attempts');
check(triesOf(undefined).length === 0, 'a missing record has no attempts');

// The best attempt.
const runs = [
  { score: 1, max: 4, ts: 30 },
  { score: 3, max: 4, ts: 20 },
  { score: 3, max: 4, ts: 10 },
];
check(bestOf(runs).ts === 20, 'the best is the highest share, earliest of equals');
check(bestOf([]) === null, 'no attempts, no best');
check(bestOf([{ score: 0, max: 0, ts: 1 }]).ts === 1, 'an empty exercise still has a best');

// Starting fresh.
const after = restarted(second);
check(after && after.tries.length === 2, 'restarting keeps every attempt');
check(after && after.score === undefined && after.ts === undefined, 'restarting clears the current run');
check(restarted({}) === null, 'restarting a record with no history leaves nothing');

// After a fresh start: the history stays, the ring and the line start empty,
// and only what comes after counts towards the best.
const fresh = restarted(second, 5000);
check(fresh.since === 5000, 'a fresh start is dated');
check(currentTries(fresh).length === 0 && bestNow(fresh) === null && !finished(fresh), 'after a fresh start nothing is current');
const again = withTry(fresh, 2, 4, 6000);
check(again.since === 5000, 'the next attempt keeps the date of the fresh start');
check(again.tries.length === 3, 'the history keeps the attempts from before');
check(currentTries(again).length === 1 && bestNow(again).ts === 6000, 'only the attempt after the fresh start is current');
check(finished(again), 'finished once since the fresh start');
check(bestOf(triesOf(again)).ts === 1000, 'the sheet still knows the best of all time');

// A record from before histories brings its attempt along.
const old = withTry({ score: 4, max: 4, ts: 10 }, 1, 4, 20);
check(old.tries.length === 2 && old.tries[1].ts === 10, 'an old record joins the history');
check(bestNow(old).ts === 10, 'and can still be the best');
check(finished({ score: 1, max: 2, ts: 3 }), 'an old record counts as done');
check(!finished(undefined) && !finished({ tries: [], since: 1 }), 'nothing saved, nothing done');

// Shares.
check(shareOf({ score: 3, max: 4 }) === 0.75 && shareOf({ score: 0, max: 0 }) === 0 && shareOf(null) === 0, 'shares from 0 to 1');

if (failures) {
  console.error(`tries: ${failures} failure(s)`);
  process.exit(1);
}
console.log('tries: all checks passed');
