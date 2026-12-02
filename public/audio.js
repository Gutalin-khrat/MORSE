import {timeline} from './core.js';

export class Radio {
  ctx=null; generation=0; nodes=new Set(); job=null; held=null; timer=null;
  onFrame=()=>{}; onError=()=>{}; onSignal=()=>{};
  async unlock(){
    const C=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!C)throw Error('audio');
    if(!this.ctx||this.ctx.state==='closed'){
      this.ctx=new C();
      this.ctx.onstatechange=()=>{if(this.ctx?.state==='interrupted')this.stop()};
    }
    if(this.ctx.state!=='running')await this.ctx.resume();
    return this.ctx;
  }
  release(node){
    if(!node||node.done)return;
    const t=this.ctx.currentTime;
    node.done=true;
    const gain=node.g.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
    else {gain.cancelScheduledValues(t);gain.setValueAtTime(t<node.start?0:node.level,t)}
    gain.linearRampToValueAtTime(0,t+.004);
    try{node.o.stop(t+.005)}catch{}
  }
  clearNodes(){for(const n of this.nodes)this.release(n);this.nodes.clear();this.held=null;clearTimeout(this.timer)}
  stop(){this.generation++;this.clearNodes();this.job=null;this.onFrame(null)}
  tone(t,end,s){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain(),level=.22*s.volume/100;
    o.frequency.value=s.hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.004);
    if(Number.isFinite(end)){g.gain.setValueAtTime(level,Math.max(t+.004,end-.004));g.gain.linearRampToValueAtTime(0,end)}
    o.connect(g);g.connect(c.destination);const n={o,g,start:t,level,done:false};this.nodes.add(n);
    o.onended=()=>{g.disconnect();o.disconnect();this.nodes.delete(n)};
    o.start(t);if(Number.isFinite(end))o.stop(end+.001);return n;
  }
  async hold(s){this.stop();const token=this.generation;try{await this.unlock();if(token!==this.generation)return;this.held=this.tone(this.ctx.currentTime,Infinity,s);this.onSignal()}catch{this.onError()}}
  async play(code,s,overrides={}){
    this.stop();const token=this.generation,settings={...s,...overrides};
    const plan=timeline(code,settings.wpm,settings.farnsworth?Math.min(settings.wpm,settings.effective):settings.wpm);
    if(!plan.events.length)return;
    try{await this.unlock();if(token!==this.generation)return;
      this.job={...plan,s:settings,origin:this.ctx.currentTime+.015,cursor:0,iteration:1,paused:false,offset:0,visible:0};
      this.onSignal();this.tick();
    }catch{this.stop();this.onError()}
  }
  tick(){
    const j=this.job;if(!j||j.paused)return;
    const c=this.ctx,t=c.currentTime-j.origin;
    if(t>=j.duration){
      if(j.s.repeats!==0&&j.iteration>=j.s.repeats){this.stop();return}
      j.iteration++;j.origin+=j.duration+j.s.pause;j.cursor=0;j.visible=0;
    }
    const position=c.currentTime-j.origin;
    while(j.cursor<j.events.length&&j.events[j.cursor].start<position+.14){
      const e=j.events[j.cursor++],end=j.origin+e.end,start=Math.max(c.currentTime,j.origin+e.start);
      if(end>start+.009)this.tone(start,end,j.s);
    }
    while(j.visible<j.events.length&&j.events[j.visible].end<=position)j.visible++;
    const e=j.events[j.visible];
    this.onFrame({position:Math.max(0,position),duration:j.duration,event:e&&e.start<=position?e:null,iteration:j.iteration,paused:false});
    this.timer=setTimeout(()=>this.tick(),24);
  }
  pause(){const j=this.job;if(!j||j.paused)return;j.offset=this.ctx.currentTime-j.origin;j.paused=true;this.clearNodes();this.onFrame({position:Math.max(0,j.offset),duration:j.duration,paused:true})}
  async resume(){const j=this.job;if(!j?.paused)return;try{await this.unlock();if(j!==this.job)return;j.origin=this.ctx.currentTime-j.offset;j.cursor=j.events.findIndex(e=>e.end>j.offset);if(j.cursor<0)j.cursor=j.events.length;j.visible=j.cursor;j.paused=false;this.tick()}catch{this.stop();this.onError()}}
}
export const radio=new Radio();
