// media/figures.json against the built-in heroes (src/17f-helden.js). Run: node tools/test_figures.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const src = fs.readFileSync(new URL('../src/17f-helden.js', import.meta.url), 'utf8');
const fn = src.slice(src.indexOf('// figures-list:start'), src.indexOf('// figures-list:end'));
const ctx = { console: { warn: m => ctx.warned.push(m) }, warned: [], joints: (spine, side) => ({ spine, side }) };
vm.runInNewContext(fn + ';this.figurListe = figurListe;', ctx);
const builtin = () => [{ a: { datei: 'a.glb' } }, { club: [['a', 0, 0, 1, 0]] }];

let [H, P] = builtin();
assert.deepEqual([...ctx.figurListe({}, H, P)], []); assert.equal(JSON.stringify([H, P]), JSON.stringify(builtin()));   // no file: nothing changes

[H, P] = builtin(); const club = P.club;
const fresh = ctx.figurListe({ heroes: { me: { datei: 'media/me.glb', hoehe: 1.76, hand: .9 }, broken: { hoehe: 1 } },
  places: { flut: [['me', 1, 0, 2, 0]] } }, H, P);
assert.deepEqual([...fresh], ['flut']);
assert.equal(club.length, 0); assert.equal(P.club, club);   // the same array, the running stage holds on to it
assert.equal(H.me.hand, .9); assert.equal(H.me.federn.length, 0); assert.equal(H.me.J.spine[0][1], .95);
assert.ok(!H.broken); assert.equal(ctx.warned.length, 1);
console.log('ok');
