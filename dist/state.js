import {entries} from './core.js';

const key = 'morse-academy-v1';
const ids = new Set(entries.map(e=>e.id));
export const defaults = {lang:'ru',alphabet:'ru',chosen:false,theme:'dark',animation:true,haptic:true,wpm:15,effective:10,farnsworth:false,hz:600,volume:65,repeats:1,pause:1,keyUnit:100};
const limits = {wpm:[5,40],effective:[5,40],hz:[300,1200],volume:[0,100],repeats:[0,10],pause:[0.2,10],keyUnit:[35,400]};
const choices = {lang:['ru','en'],alphabet:['ru','en','both'],theme:['dark','light','system']};
export function blank(){return {version:1,settings:{...defaults},stats:{},learned:[],favorites:[],sessions:[],days:[],translations:[],saved:[],koch:{ru:2,en:2},lastId:null,firstSignal:false,unlocked:[]}}
const finite=(v,min=0,max=Number.MAX_SAFE_INTEGER)=> Number.isFinite(v)&&v>=min&&v<=max;
export function validate(data){
  if(!data || data.version!==1 || !data.settings || !data.stats || Array.isArray(data.stats)) throw Error('format');
  const clean=blank();
  for(const [k,d] of Object.entries(defaults)){
    const v=data.settings[k]??d;
    if(choices[k]?!choices[k].includes(v):limits[k]?!finite(v,...limits[k]):typeof v!==typeof d) throw Error('settings');
    if(['wpm','effective','hz','volume','repeats','keyUnit'].includes(k)&&!Number.isInteger(v))throw Error('settings');
    clean.settings[k]=v;
  }
  for(const [id,r] of Object.entries(data.stats)){
    if(!ids.has(id)||!r||!['tries','right','average','last','level','next','accuracy'].every(k=>finite(r[k]))||r.right>r.tries||r.level>6||r.accuracy>100)throw Error('stats');
    clean.stats[id]=Object.fromEntries(['tries','right','average','last','level','next','accuracy'].map(k=>[k,r[k]]));
  }
  for(const k of ['learned','favorites']){if(!Array.isArray(data[k])||data[k].some(id=>!ids.has(id)))throw Error(k); clean[k]=[...new Set(data[k])]}
  if(!Array.isArray(data.days)||data.days.some(s=>typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))))throw Error('days');
  clean.days=[...new Set(data.days)].sort();
  if(!Array.isArray(data.sessions)||data.sessions.some(s=>!s||!['listen','code','write','dictation','key','koch','exam'].includes(s.mode)||!['at','count','right','time','wpm'].every(k=>finite(s[k]))||s.right>s.count||!Array.isArray(s.problems)||s.problems.some(id=>!ids.has(id))))throw Error('sessions');
  clean.sessions=data.sessions.map(({at,mode,count,right,time,wpm,problems})=>({at,mode,count,right,time,wpm,problems}));
  for(const k of ['translations','saved']){
    if(!Array.isArray(data[k])||data[k].some(v=>!v||typeof v.text!=='string'||!['ru','en'].includes(v.lang)||typeof v.reverse!=='boolean'))throw Error(k);
    clean[k]=data[k].map(({text,lang,reverse})=>({text,lang,reverse}));
  }
  for(const k of ['ru','en']){const n=data.koch?.[k]??2;if(!Number.isInteger(n)||n<2||n>33)throw Error('koch');clean.koch[k]=n}
  if(ids.has(data.lastId))clean.lastId=data.lastId;
  clean.firstSignal=data.firstSignal===true;
  clean.unlocked=Array.isArray(data.unlocked)?[...new Set(data.unlocked.filter(n=>Number.isInteger(n)&&n>=0&&n<9))]:[];
  return clean;
}
function restore(){try{const raw=localStorage.getItem(key);return raw?validate(JSON.parse(raw)):blank()}catch{return blank()}}
export let db=restore();
export function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{globalThis.dispatchEvent?.(new Event('storagefull'))}}
export function replace(data){db=validate(data);save()}
export function dayKey(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function activeDay(){const day=dayKey();if(!db.days.includes(day))db.days.push(day)}
export function streak(days=db.days,now=new Date()){let d=new Date(now),n=0;const set=new Set(days);if(!set.has(dayKey(d)))d.setDate(d.getDate()-1);while(set.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}return n}
export function letters(alphabet=db.settings.alphabet){return entries.filter(e=>['ru','en'].includes(e.group)&&(alphabet==='both'||e.group===alphabet))}
export function toggle(list,id){db[list]=db[list].includes(id)?db[list].filter(v=>v!==id):[...db[list],id];if(list==='learned')activeDay();save()}
export function record(id,ok,ms,now=Date.now()){
  const prev=db.stats[id]||{tries:0,right:0,average:0,level:0};
  const tries=prev.tries+1,right=prev.right+Number(ok),level=Math.max(0,Math.min(6,prev.level+(ok?1:-2)));
  db.stats[id]={tries,right,average:prev.average+(ms-prev.average)/tries,level,last:now,next:now+(ok?[1,1,3,7,14,30,60][level]*86400000:300000),accuracy:100*right/tries};
  if(level>=3&&!db.learned.includes(id))db.learned.push(id);
  activeDay();save();
}
export function weight(id,now=Date.now()){
  const r=db.stats[id];if(!r)return db.learned.includes(id)?1:4;
  return (r.next<=now?4:0.5)*(1+(1-r.accuracy/100)*4)/(1+r.level*0.35);
}
export function pick(pool,rng=Math.random){const weights=pool.map(e=>weight(e.id));let n=rng()*weights.reduce((a,b)=>a+b,0);return pool.find((_,i)=>(n-=weights[i])<0)||pool.at(-1)}
export const difficult=id=>{const r=db.stats[id];return !!r&&r.right<r.tries&&r.accuracy<85};
export function counts(){const all=letters(),known=all.filter(e=>db.learned.includes(e.id)).length;return {known,total:all.length,percent:Math.round(known*100/all.length)}}
export function achievements(){const {known,total}=counts(),right=Object.values(db.stats).reduce((a,v)=>a+v.right,0);
 const peak=db.sessions.reduce((n,s)=>s.count&&s.right/s.count>=.9?Math.max(n,s.wpm):n,0);
 const flags=[db.firstSignal,known>=10,known>=Math.ceil(total/2),known===total,peak>=20,peak>=30,streak()>=7,right>=100,db.sessions.some(s=>s.mode==='exam'&&s.count===s.right)];
 const unlocked=[...new Set([...db.unlocked,...flags.flatMap((f,i)=>f?[i]:[])])];if(unlocked.length!==db.unlocked.length){db.unlocked=unlocked;save()}return unlocked;
}
