import {entries,encode,decode} from './core.js';
import {db,save,letters,record,pick,activeDay} from './state.js';
import {radio} from './audio.js';
import {t,esc,icon,head,tag,btn,ib,select,groupName,modes,modeIcons,keypad,keyboardValue,pretty,duration,notice,pulse} from './ui.js';

let stage='menu',mode='listen',session=null,question=null,feedback=null,result=null;
const cfg={alphabet:null,count:10,wpm:null,level:0,type:'mixed'};
let renderPage=()=>{},keyState=null;
export const initTraining=render=>{renderPage=render};
const shuffle=a=>{const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
const unique=pool=>pool.filter(e=>!e.alias).filter((e,i,a)=>a.findIndex(x=>x.code===e.code)===i);
const levelNames=()=>[t('Адаптивная','Adaptive'),t('Буквы','Letters'),t('Группы букв','Letter groups'),t('Простые слова','Short words'),t('Сложные слова','Long words'),t('Фразы','Phrases'),t('Сообщения','Messages')];
const samples={ru:[[],[],[],['МИР','ДОМ','ЛЕС','ЛУНА','МОСТ','МОРЕ'],['ПЕРЕДАЧА','РАДИОСВЯЗЬ','СТАНЦИЯ','ГОРИЗОНТ','АНТЕННА'],['КАК СЛЫШНО','ПРИЕМ ОКОНЧЕН','ВИЖУ БЕРЕГ','ВСЕМ ПРИВЕТ'],['ВЫХОЖУ НА СВЯЗЬ ЧЕРЕЗ ЧАС','СИГНАЛ ПРИНЯТ ПОВТОРИТЕ ПОСЛЕДНЕЕ СЛОВО','СТАНЦИЯ ГОТОВА К ПРИЕМУ СООБЩЕНИЯ']],en:[[],[],[],['SEA','MOON','HOME','WAVE','SHIP','PORT'],['HORIZON','RECEIVER','ANTENNA','OPERATOR','SIGNAL'],['LOUD AND CLEAR','STAND BY','GOOD MORNING'],['RETURN TO THE STATION AT NOON','MESSAGE RECEIVED PLEASE CONFIRM THE TIME','THE SIGNAL IS CLEAR THIS EVENING']]};
const desc=()=>({listen:t('Узнайте букву по звучанию.','Recognize a letter by ear.'),code:t('Подберите код к букве.','Match a letter to its code.'),write:t('Передайте задание точками и тире.','Enter the prompt in dots and dashes.'),dictation:t('Запишите услышанное сообщение.','Transcribe a message by ear.'),key:t('Передавайте сигнал длительностью нажатия.','Send Morse by holding a key.'),koch:t('Осваивайте по одному новому символу.','Add one new character at a time.'),exam:t('Проверьте точность и скорость приёма.','Measure your accuracy and speed.')});
export function trainingView(){
  if(stage==='menu')return head(t('Тренировка','Training'),t('Выберите, какой навык хотите отработать.','Choose a skill to practice.'))+'<div class="mode-grid">'+Object.entries(modes()).map(([k,l])=>`<button class="card mode" data-act="setup:${k}"><span class="tile-icon">${icon(modeIcons[k])}</span><strong>${l}</strong><small>${desc()[k]}</small></button>`).join('')+'</div>';
  if(stage==='key')return keyView();
  if(stage==='result')return resultView();
  if(stage==='setup'){
    const lang=cfg.alphabet||db.settings.alphabet;
    const langs=mode==='koch'?['ru','en']:['ru','en','both'];
    return head(modes()[mode],desc()[mode])+'<section class="card form-panel">'+select(t('Алфавит','Alphabet'),'data-config="alphabet"',langs.map(v=>[v,groupName(v)]),lang)+select(t('Количество заданий','Questions'),'data-config="count"',[10,20,30,50].map(n=>[n,n]),cfg.count)+
    `<label class="field"><span>${t('Скорость передачи','Transmission speed')} <output id="quiz-wpm">${cfg.wpm} WPM</output></span><input type="range" min="5" max="40" value="${cfg.wpm}" data-config="wpm"></label>`+
    (['dictation','write','exam'].includes(mode)?select(t('Сложность','Difficulty'),'data-config="level"',levelNames().map((l,i)=>[i,l]),cfg.level):'')+
    (mode==='exam'?select(t('Тип заданий','Question type'),'data-config="type"',['mixed','listen','code','write','dictation'].map(k=>[k,modes()[k]||t('Смешанные','Mixed')]),cfg.type):'')+
    (mode==='koch'?'<p>'+t('Открыто символов','Unlocked characters')+' · '+db.koch[lang]+'. '+t('Для перехода на следующий уровень нужна точность 90%.','Score 90% to unlock the next character.')+'</p>':'')+'<div class="actions">'+btn('begin',t('Начать','Start'),'play','primary')+btn('training-menu',t('Все режимы','All modes'))+'</div></section>';
  }
  const q=question,answered=!!feedback;
  return head(modes()[mode])+`<section class="card quiz"><div class="quiz-top">${tag(t('Задание','Question')+' '+(session.answers.length+(answered?0:1))+' / '+session.count,'target')}${btn('exit-session',t('Завершить','Finish'))}</div><progress value="${session.answers.length}" max="${session.count}"></progress><p class="prompt">${({listen:t('Какая буква прозвучала?','Which letter did you hear?'),code:t('Как передать этот символ?','How is this character sent?'),write:t('Передайте на Морзе','Write in Morse'),dictation:t('Запишите, что услышали','Write what you heard'),koch:t('Введите услышанную букву','Type the letter you heard')})[q.type]}</p>
    ${['listen','dictation','koch'].includes(q.type)?'<div class="listen-block">'+pulse()+'</div>':'<div class="stimulus">'+esc(q.text)+'</div>'}
    <div class="center">${btn('hear',t('Прослушать','Listen'),'sound')}</div>
    ${q.options?'<div class="options">'+q.options.map((o,i)=>`<button class="${answered?(o===q.answer?'correct':o===feedback.value?'incorrect':''):''}" data-act="answer:${i}" ${answered?'disabled':''}>${q.type==='code'?pretty(o):esc(o)}</button>`).join('')+'</div>':`<label class="field"><span>${t('Ваш ответ','Your answer')}</span><input id="quiz-input" autocomplete="off" autocapitalize="characters" spellcheck="false" ${answered?'disabled':''} value="${esc(feedback?.value||'')}"></label>`+(q.type==='write'&&!answered?keypad('quiz-key'):'')+(!answered?btn('submit-answer',t('Проверить','Check answer'),'check','primary'):'')}
    ${answered?`<div role="status" class="feedback ${feedback.ok?'good':'bad'}"><strong>${feedback.ok?t('Верно','Correct'):t('Ошибка','Incorrect')}</strong> · ${esc(q.text)} <span class="mono">${pretty(q.code)}</span></div>${btn('next',session.answers.length===session.count?t('Результат','Results'):t('Следующее задание','Next question'),'','primary')}`:''}</section>`;
}
export function configChange(el){const k=el.dataset.config;if(!k)return;cfg[k]=['count','level','wpm'].includes(k)?Number(el.value):el.value;if(k==='wpm')document.querySelector('#quiz-wpm').textContent=cfg.wpm+' WPM';if(k==='alphabet'&&mode==='koch')renderPage()}
export function openSetup(k){radio.stop();mode=k;cfg.alphabet=db.settings.alphabet;cfg.wpm=db.settings.wpm;cfg.level=0;if(mode==='koch'&&cfg.alphabet==='both')cfg.alphabet='ru';if(k==='key'){resetKey();stage='key'}else stage='setup';renderPage()}
function start(){
  mode=mode||'listen';const lang=cfg.alphabet||db.settings.alphabet;session={count:cfg.count,wpm:cfg.wpm||db.settings.wpm,lang,answers:[],start:Date.now(),problems:new Set()};stage='quiz';next();
}
export function quick(){cfg.count=10;cfg.wpm=db.settings.wpm;cfg.alphabet=db.settings.alphabet;mode='listen';start()}
const sample=a=>a[Math.floor(Math.random()*a.length)];
function next(){
  radio.stop();feedback=null;
  const type=mode==='exam'?(cfg.type==='mixed'?sample(['listen','code','dictation','write']):cfg.type):mode;
  const lang=session.lang==='both'?sample(['ru','en']):session.lang;
  let pool=unique(letters(lang));
  if(type==='koch'){
    const order=lang==='ru'?'КМРСУАПТЛОВИЭНЖЕФЗХЩЙБГЦДЧШЫЬЮЯ':'KMURESNAPTLWIJZFOYVGQHDXBC';
    pool.sort((a,b)=>(order.indexOf(a.char)<0?99:order.indexOf(a.char))-(order.indexOf(b.char)<0?99:order.indexOf(b.char)));pool=pool.slice(0,db.koch[lang]);
  }
  const chosen=pick(pool);
  let text=chosen.char;
  const prev=db.sessions.filter(s=>s.mode===mode&&s.right/s.count>=.8).length;
  const level=cfg.level||Math.min(6,1+prev+Math.floor(session.answers.filter(v=>v.ok).length/3));
  if(['dictation','write'].includes(type)){
    if(level===2)text+=pick(pool).char+(Math.random()>.5?pick(pool).char:'');
    if(level>=3)text=sample(samples[lang][level]);
  }
  const code=encode(text);
  let options=null;const answer=type==='code'||type==='write'?code:text;
  if(['listen','code'].includes(type)){
    let distractors=pool.filter(x=>x.code!==chosen.code);
    if(mode==='exam'&&level>2)distractors=shuffle(distractors).sort((a,b)=>Math.abs(a.code.length-chosen.code.length)-Math.abs(b.code.length-chosen.code.length));
    else distractors=shuffle(distractors);
    options=shuffle([chosen,...distractors.slice(0,3)]).map(e=>type==='code'?e.code:e.char);
  }
  question={type,text,code,answer,options,lang,started:performance.now()};renderPage();
  if(['listen','dictation','koch'].includes(type))hear();
}
function hear(){radio.play(question.code,db.settings,{wpm:session.wpm,repeats:1})}
const normalize=s=>s.trim().toUpperCase().replace(/Ё/g,'Е').replace(/Ъ/g,'Ь').replace(/[·•]/g,'.').replace(/[−—–]/g,'-').replace(/\s*\/\s*/g,' / ').replace(/\s+/g,' ');
function submit(value){
  if(feedback||!value.trim())return;
  radio.stop();const q=question,ok=normalize(q.answer)===normalize(value),ms=performance.now()-q.started;
  const tokens=q.type==='write'?normalize(value).split(/\s+/).filter(v=>v!=='/'):Array.from(normalize(value).replace(/\s/g,''));
  let i=0;
  for(const char of q.text.replace(/\s/g,'')){
    const e=entries.find(x=>x.char===char&&x.group===q.lang);if(!e)continue;
    const hit=ok||(['dictation','write'].includes(q.type)&&tokens[i]===(q.type==='write'?e.code:e.char));
    record(e.id,hit,ms/q.text.replace(/\s/g,'').length);if(!hit)session.problems.add(e.id);i++;
  }
  session.answers.push({ok,ms});feedback={ok,value};renderPage();
}
function finish(){
  radio.stop();if(!session?.answers.length){stage='menu';renderPage();return}
  result={at:Date.now(),mode,count:mode==='exam'?session.count:session.answers.length,right:session.answers.filter(v=>v.ok).length,time:(Date.now()-session.start)/1000,wpm:session.wpm,problems:[...session.problems]};
  result.avg=session.answers.reduce((n,a)=>n+a.ms,0)/result.count/1000;
  if(mode==='koch'&&result.count===session.count&&result.right/result.count>=.9){const limit=unique(letters(session.lang)).length,old=db.koch[session.lang];db.koch[session.lang]=Math.min(old+1,limit);result.unlock=old<limit}
  db.sessions.push({...result});activeDay();save();stage='result';renderPage();
}
function resultView(){const r=result,pct=Math.round(100*r.right/r.count),weak=r.problems.map(id=>entries.find(e=>e.id===id)?.char).join(' · ');
  return head(t('Результат занятия','Session results'),modes()[r.mode])+`<section class="card result"><div class="tile-icon">${icon('award',26)}</div><div class="big-score">${pct}<small>%</small></div><h2>${pct>=90?t('Отлично','Excellent'):pct>=70?t('Хорошо','Good work'):t('Продолжайте практику','Keep practicing')}</h2><p>${r.right} / ${r.count} · ${t('Ошибки','Errors')} ${r.count-r.right} · ${duration(r.time)}</p><p>${t('Среднее время ответа','Average response time')} · ${(r.avg??r.time/r.count).toFixed(1)} ${t('с','s')}</p>${weak?'<p>'+t('Повторите символы','Review characters')+' <b>'+esc(weak)+'</b></p>':'<p>'+t('Попробуйте более высокую скорость.','Try a higher speed.')+'</p>'}${r.unlock?'<p>'+t('Открыт новый символ Коха.','A new Koch character is unlocked.')+'</p>':''}<div class="actions">${btn('setup:'+mode,t('Ещё раз','Again'),'repeat','primary')}${btn('training-menu',t('Все режимы','All modes'))}</div></section>`}

function resetKey(){cleanKey();keyState={code:'',down:null,up:null,pointer:null,cal:[],calibrating:false,target:'',lang:db.settings.alphabet==='en'?'en':'ru',start:Date.now(),timer:null}}
function cleanKey(){if(keyState){clearTimeout(keyState.timer);keyState.down=null;keyState.pointer=null}radio.stop()}
function keyView(){const k=keyState;
  return head(modes().key,t('Короткое нажатие — точка, длинное — тире.','Tap for a dot. Hold for a dash.'))+`<section class="card form-panel">${select(t('Язык декодирования','Decode language'),'id="key-lang"',['ru','en'].map(l=>[l,groupName(l)]),k.lang)}<div class="actions">${btn('key-free',t('Свободный ввод','Free keying'),'',!k.target?'selected':'')}${btn('key-target',t('По заданию','Guided practice'),'',k.target?'selected':'')}</div>${k.target?'<p>'+t('Передайте','Send')+' <b>'+esc(k.target)+'</b></p>':''}<div class="key-read"><span class="mono" id="key-code"></span><strong id="key-text"></strong></div><button class="hand-key" id="hand-key" aria-label="${t('Телеграфный ключ','Telegraph key')}">${icon('key',30)}${k.calibrating?t('Три коротких нажатия','Tap three short dots'):t('Удерживайте ключ','Hold the key')}</button>${rangeKey()}<div class="actions">${btn('key-cal',t('Калибровать точку','Calibrate dot'))}${btn('key-clear',t('Очистить','Clear'))}${k.target?btn('key-check',t('Проверить','Check answer'),'check','primary'):''}${btn('training-menu',t('Все режимы','All modes'))}</div><p id="key-status" role="status"></p></section>`;
}
function rangeKey(){return `<label class="field"><span>${t('Длительность точки','Dot duration')} <output id="key-ms">${db.settings.keyUnit} ms</output></span><input data-setting="keyUnit" type="range" min="35" max="400" value="${db.settings.keyUnit}"></label>`}
function keyPaint(){if(!document.querySelector('#key-code'))return;document.querySelector('#key-code').textContent=keyState.code.trim()||'· · ·';document.querySelector('#key-text').textContent=decode(keyState.code,keyState.lang);document.querySelector('#hand-key').classList.toggle('pressed',keyState.down!==null)}
export const afterTrainingRender=()=>{if(stage==='key')keyPaint()};
export function keyDown(id){
  const k=keyState;if(stage!=='key'||!k||k.down!==null)return;
  clearTimeout(k.timer);const now=performance.now(),u=db.settings.keyUnit;
  if(k.up!==null&&k.code){const gap=(now-k.up)/u;k.code=k.code.trimEnd()+(gap>=5?' / ':gap>=2?' ':'')}
  k.down=now;k.pointer=id;radio.hold(db.settings);keyPaint();
}
export function keyUp(id,cancel=false){const k=keyState;if(!k||k.down===null||k.pointer!==id)return;const now=performance.now(),ms=now-k.down;k.down=null;k.pointer=null;radio.stop();if(cancel){keyPaint();return}
  if(k.calibrating){k.cal.push(ms);if(k.cal.length===3){db.settings.keyUnit=Math.max(35,Math.min(400,Math.round(k.cal.sort((a,b)=>a-b)[1])));save();k.calibrating=false;renderPage();notice(t('Ключ откалиброван','Key calibrated'))}else document.querySelector('#key-status').textContent=k.cal.length+' / 3';return}
  k.code+=ms<db.settings.keyUnit*2?'.':'-';k.up=now;keyPaint();
  k.timer=setTimeout(()=>{if(k.down===null){k.code=k.code.trimEnd()+' ';keyPaint()}},db.settings.keyUnit*2);
}
export function interruptKey(){if(keyState?.down!=null)keyUp(keyState.pointer,true)}
export function changeKeyLang(value){keyState.lang=value;keyState.code='';keyState.target='';renderPage()}
export function leaveTraining(){cleanKey();stage='menu';session=null;feedback=null;keyState=null}
export function liveQuiz(){return stage==='quiz'}
export function trainingAction(action,arg){switch(action){
 case 'setup':openSetup(arg);break;
 case 'begin':start();break;
 case 'hear':hear();break;
 case 'answer':submit(question.options[Number(arg)]);break;
 case 'submit-answer':submit(document.querySelector('#quiz-input').value);break;
 case 'quiz-key':{const el=document.querySelector('#quiz-input');el.value=keyboardValue(el.value,arg);break}
 case 'next':session.answers.length>=session.count?finish():next();break;
 case 'exit-session':if(confirm(t('Завершить занятие сейчас?','Finish the session now?')))finish();break;
 case 'training-menu':leaveTraining();renderPage();break;
 case 'key-free':case 'key-target':case 'key-clear':{const k=keyState;cleanKey();k.code='';k.up=null;k.calibrating=false;k.start=Date.now();if(action==='key-free')k.target='';if(action==='key-target')k.target=sample(samples[k.lang][3]);renderPage();break}
 case 'key-cal':cleanKey();keyState.code='';keyState.up=null;keyState.cal=[];keyState.calibrating=true;renderPage();break;
 case 'key-check':{const k=keyState;if(!k.code.trim())break;session={answers:[],start:k.start,problems:new Set(),wpm:Math.round(1200/db.settings.keyUnit),count:1};question={type:'write',text:k.target,code:encode(k.target),answer:encode(k.target),started:performance.now()-(Date.now()-k.start),lang:k.lang};feedback=null;
 const value=k.code.trim();submit(value);finish();break}
 default:return false;
 }return true}


