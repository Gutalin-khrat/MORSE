import test from 'node:test';
import assert from 'node:assert/strict';
import {Radio} from '../public/audio.js';
class Param {value=0;setValueAtTime(){}linearRampToValueAtTime(){}cancelAndHoldAtTime(){}}
class Context {
 currentTime=0;state='running';destination={};oscillators=[];
 resume(){this.state='running';return Promise.resolve()}
 createGain(){return {gain:new Param(),connect(){},disconnect(){}}}
 createOscillator(){const o={frequency:new Param(),connect(){},disconnect(){},start(t){this.started=t},stop(t){this.stopped=t}};this.oscillators.push(o);return o}
}
globalThis.AudioContext=Context;
test('radio schedules, stops and avoids overlapping playback',async()=>{
 const r=new Radio(),s={wpm:15,effective:10,farnsworth:false,hz:600,volume:60,repeats:1,pause:1};
 await r.play('. -',s);assert.ok(r.job);assert.ok(r.nodes.size);const old=[...r.nodes];
 await r.play('...',s);assert.ok(old.every(n=>n.done));assert.ok(r.job);
 r.pause();assert.equal(r.job.paused,true);assert.equal(r.nodes.size,0);
 await r.resume();assert.equal(r.job.paused,false);
 r.stop();assert.equal(r.job,null);assert.equal(r.nodes.size,0);
 await r.hold(s);assert.ok(r.held);r.stop();assert.equal(r.held,null);
});
test('pending unlock is invalidated by stop',async()=>{
 const r=new Radio();let done;r.unlock=()=>new Promise(resolve=>done=resolve);
 const play=r.play('.', {wpm:15,effective:15,repeats:1});r.stop();done();await play;assert.equal(r.job,null);
});

