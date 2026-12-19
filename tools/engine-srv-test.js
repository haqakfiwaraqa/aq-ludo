const E = require('../server-engine.js');
const players = [{ name: 'أحمد' }, { name: 'ب' }];
const st = E.createGame('domino', players);
console.log('created:', st.players.length, 'players, turn', st.turn, 'pile', st.pile.length);
// نقلة من اللاعب صاحب الدور
const D = E.mods.domino;
const moves = D.moves(st);
const turnNow = st.turn;
const r = E.applyMove('domino', st, { method: 'onTile', args: [moves[0].i] }, turnNow);
console.log('move ok?', r.ok, 'chain', st.chain.length, 'turn', st.turn);
// نقلة غلط (مش دوره) — لازم تترفض
const before = JSON.stringify(st);
const r2 = E.applyMove('domino', st, { method: 'onTile', args: [0] }, turnNow);
console.log('wrong move changed state?', JSON.stringify(st) !== before);
// كوتشينة ٤ لاعبين
const c = E.createGame('cards', [{name:'a'},{name:'b'},{name:'c'},{name:'d'}]);
console.log('cards created, hands:', c.players.map(p => p.hand.length).join(','));
