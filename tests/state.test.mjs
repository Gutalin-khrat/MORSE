import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
const {entries}=await import('../public/core.js');
const s=await import('../public/state.js');
test('import validates and roundtrips progress',()=>{const data=s.blank();data.learned=[entries[0].id];assert.deepEqual(s.validate(data),data);data.settings.wpm=100;assert.throws(()=>s.validate(data));});
test('adaptive learning schedules and records answers',()=>{s.replace(s.blank());const id=entries[0].id;for(let i=0;i<3;i++)s.record(id,true,1000,100);assert.equal(s.db.stats[id].right,3);assert.ok(s.db.learned.includes(id));s.record(id,false,2000,200);assert.equal(s.db.stats[id].accuracy,75);assert.equal(s.db.stats[id].average,1250);assert.ok(s.difficult(id));});
test('streak handles year boundaries',()=>{assert.equal(s.streak(['2025-12-31','2026-01-01'],new Date(2026,0,2)),2)});

