// Win % of squads with each fighter in them, per kind of ranked fight (RATING_OF in src/ranked.js): random squads, the computer picks one
// action at a time. node tools/rank-rating.mjs quick|duel|circle [fights=2000] [first fight=0]   (circle: about 100 fights a minute)
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { KINDS } from '../src/ranked.js';

import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';

const [kind,N,S0]=[process.argv[2],+(process.argv[3] || 2000),+process.argv[4]||0],K=KINDS[kind];const C=['cleo','therma','kael','seraphina','orphan','phattra'];const W={};
for(let i=S0;i<S0+N;i++){const rng=mulberry32(5000+i*17),pk=()=>C[Math.floor(rng()*6)],T={player:randomTeam(K.size,rng),enemy:randomTeam(K.size,rng)};
 const f=K.fields[i%K.fields.length];const s=createState({...f,...K.opts(),squad:K.size,win:K.win,seed:i,teams:T,commanders:{player:pk(),enemy:pk()}});
 let k=0;while(!s.winner&&k++<80){const t=s.turn;let g=0;while(!s.winner&&s.turn===t&&g++<60){const a=planAction(s,t,'normal',rng);if(a.type==='end'||!applyAction(s,a,rng))break;}if(!s.winner)endTurn(s);}
 for(const t of ['player','enemy'])for(const u of T[t]){const w=W[u]||(W[u]=[0,0]);w[1]++;if(s.winner===t)w[0]++;}}
console.log(Object.entries(W).map(([id, [a, b]]) => [id, Math.round(100 * a / b)]).sort((a, b) => b[1] - a[1]).map((x) => x.join(': ')).join(', '));
