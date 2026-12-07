import { quiz } from './fs-utils.mjs';

// Each card supplies an authentic decision, the matching action, and a reason.
// Test forward recall, inverse recognition and justification; distractors are
// other actions/conditions/reasons from the same subject, not random trivia.
export function deck(cards, count = 3*cards.length) {
  if(cards.length < 3 || count > 3*cards.length) throw Error('Insufficient cards');
  return Array.from({length:count},(_,i)=>{
    const n=i%cards.length, phase=Math.floor(i/cards.length);
    const [label,condition,action,reason]=cards[n];
    const alt=[1,2].map(d=>cards[(n+d)%cards.length]);
    if(phase===0) return quiz(`${label}: next step`,`${condition} Which action best addresses this requirement?`,action,alt.map(x=>x[2]),reason);
    if(phase===1) return quiz(`${label}: when to use it`,`A colleague recommends: “${action}” Which requirement does this directly address?`,condition,alt.map(x=>x[1]),reason);
    return quiz(`${label}: explain the decision`,`${condition} The proposed solution is: “${action}” Why does it work here?`,reason,alt.map(x=>x[3]),`${action} ${reason}`);
  });
}
export const cards = text=>text.trim().split('\n').map(line=>line.trim().split('|'));
