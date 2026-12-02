import {entries,encode,decode,normalizeCode,timeline} from './core.js';
import {db,save,toggle,difficult} from './state.js';
import {radio} from './audio.js';
import {t,esc,icon,head,tag,btn,ib,select,groupName,keypad,keyboardValue,pretty,strips,soundSettings,empty,sec,notice,duration,pulse} from './ui.js';

let group='ru',filter='all',query='',current=null,sequence=[],repaint,showDialog,closeDialog;
export function initStudio(render,show,close){repaint=render;showDialog=show;closeDialog=close;group=db.settings.alphabet==='en'?'en':'ru'}
export function alphabetDefault(){group=db.settings.alphabet==='en'?'en':'ru'}
const find=id=>entries.find(e=>e.id===id);
export const filterEntries=()=>entries.filter(e=>(group==='favorites'?db.favorites.includes(e.id):e.group===group)&&
  (filter==='all'||(filter==='learned'?db.learned.includes(e.id):filter==='new'?!db.learned.includes(e.id):filter==='hard'?difficult(e.id):db.favorites.includes(e.id)))&&
  (!query||[e.char,e.code,e.name||''].some(s=>s.toUpperCase().includes(query.trim().toUpperCase()))));
const filters=()=>[['all',t('Все','All')],['learned',t('Изученные','Learned')],['new',t('Неизученные','New')],['hard',t('Сложные','Difficult')],['favorites',t('Избранные','Favorites')]];
export function alphabetView(){return head(t('Азбука','Alphabet'),t('Справочник символов и служебных сигналов.','Character and prosign reference.'))+'<div class="tabs">'+['ru','en','num','punct','signal','favorites'].map(g=>btn('group:'+g,groupName(g),'',g===group?'selected':'')).join('')+'</div><div class="tools"><label class="search">'+icon('search')+'<input id="find-symbol" value="'+esc(query)+'" aria-label="'+t('Найти символ','Find character')+'" placeholder="'+t('Найти символ или код','Find a character or code')+'"></label>'+select(t('Статус','Status'),'id="alpha-filter"',filters(),filter)+'</div><div class="actions">'+btn('alphabet-play',t('Прослушать по порядку','Play in sequence'),'play')+ib('stop',t('Остановить','Stop'),'stop')+'</div><div id="symbol-grid" class="symbol-grid">'+cards()+'</div>'}
function cards(){const pool=filterEntries();return pool.length?pool.map(e=>`<article class="card symbol-card"><button class="symbol-face" data-act="detail:${e.id}"><strong>${esc(e.char)}</strong>${strips(e.code)}<small>${db.learned.includes(e.id)?'✓ '+t('Изучено','Learned'):t('К изучению','To learn')}</small></button><div class="symbol-actions">${ib('sample:'+e.id,t('Слушать','Listen')+' '+e.char,'sound')}${ib('fav:'+e.id,db.favorites.includes(e.id)?t('Убрать из избранного','Unfavorite'):t('В избранное','Favorite'),'star').replace('icon-btn','icon-btn '+(db.favorites.includes(e.id)?'marked':''))}</div></article>`).join(''):empty(t('По этому фильтру символов нет.','No characters match this filter.'))}
export function lookup(value){query=value;document.querySelector('#symbol-grid').innerHTML=cards()}
export function changeFilter(v){filter=v;repaint()}
const englishNames={'SN':'Understood','HH':'Error','K':'Invitation to transmit','AS':'Wait','SK':'End of work','KA':'Starting signal','AR':'End of transmission','SOS':'Distress signal','.':'Full stop',',':'Comma',':':'Colon','?':'Question mark',"'":'Apostrophe','-':'Hyphen','/':'Fraction bar','(':'Opening bracket',')':'Closing bracket','"':'Quotation mark','=':'Double hyphen','+':'Plus','@':'Commercial at','×':'Multiplication'};
function englishNote(e){if(e.alias)return 'Shares its code with '+e.alias+'. Decoded as '+e.alias+'.';if(e.group==='signal')return 'Send without letter gaps. Enter ⟨'+e.char+'⟩ in text.'+(e.char==='K'?' Shares a code with K / К.':e.char==='AR'?' Shares a code with plus.':'');return 'International ITU punctuation.'+(e.char==='×'?' Decoded as X or Ь.':e.char==='+'?' Shares a code with ⟨AR⟩.':'')}
export function detail(id,keep=false){
  const e=find(id);if(!e)return;radio.stop();if(!keep){const pool=filterEntries();sequence=pool.some(v=>v.id===id)?pool:entries.filter(v=>v.group===e.group)}
  current=id;db.lastId=id;save();
  const stat=db.stats[id];showDialog(`<div class="detail">${tag(groupName(e.group),'book')}<div class="symbol-xl">${esc(e.char)}</div>${strips(e.code)}<div class="detail-wave">${pulse(e.code,64)}</div>
  ${e.name?'<h3>'+esc(t(e.name,englishNames[e.char]))+'</h3>':''}${e.note?'<p>'+esc(t(e.note,englishNote(e)))+'</p>':''}
  <div class="actions center">${btn('sample:'+id,t('Слушать','Listen'),'play','primary')}${ib('stop',t('Остановить','Stop'),'stop')}${ib('sample:'+id,t('Повторить','Repeat'),'repeat')}${ib('fav:'+id,t('Избранное','Favorite'),'star').replace('icon-btn','icon-btn '+(db.favorites.includes(id)?'marked':''))}</div>
  ${btn('learn:'+id,db.learned.includes(id)?t('Изучено','Learned'):t('Отметить как изученную','Mark as learned'),'check')}
  <details><summary>${t('Параметры звука','Audio settings')}</summary>${soundSettings()}</details>
  ${stat?'<p>'+t('Точность','Accuracy')+' '+Math.round(stat.accuracy)+'% · '+t('Попыток','Attempts')+' '+stat.tries+' · '+(stat.average/1000).toFixed(1)+' s</p>':''}
  <div class="pager">${ib('adj:-1',t('Предыдущий символ','Previous character'),'left')}<span>${sequence.findIndex(x=>x.id===id)+1} / ${sequence.length}</span>${ib('adj:1',t('Следующий символ','Next character'),'chev')}</div></div>`,t('Символ','Character')+' '+e.char)}
export function adjacent(n){if(!current||!sequence.length)return;const i=sequence.findIndex(e=>e.id===current);detail(sequence[(i+sequence.length+n)%sequence.length].id,true)}
export function clearDetail(){current=null}
export const isDetail=()=>!!current;
export const tr={text:'',reverse:false,lang:null};
const codeValue=()=>tr.reverse?normalizeCode(tr.text):encode(tr.text);
const outValue=()=>tr.reverse?decode(tr.text,tr.lang):encode(tr.text);
let historyTimer,highlighted=null,highlightedUnit=null;
function remember(){clearTimeout(historyTimer);if(!tr.text.trim())return;const item={...tr};db.translations=[item,...db.translations.filter(x=>x.text!==item.text||x.reverse!==item.reverse||x.lang!==item.lang)].slice(0,20);save();const el=document.querySelector('#recent-list');if(el)el.innerHTML=translationList('translations')}
function translationList(key){return db[key].length?db[key].map((x,i)=>btn('load-'+key+':'+i,esc(x.text),'','list-row truncate')).join(''):empty(t('Пока пусто.','Nothing here yet.'))}
export function translatorView(){tr.lang??=db.settings.alphabet==='en'?'en':'ru';return head(t('Переводчик','Translator'),t('Текст и сигналы Морзе в обе стороны.','Translate between text and Morse code.'))+`
 <div class="studio-grid"><section class="card form-panel"><div class="tabs">${btn('direction:text',t('Текст → Морзе','Text → Morse'),'',!tr.reverse?'selected':'')}${btn('direction:morse',t('Морзе → текст','Morse → text'),'',tr.reverse?'selected':'')}</div>
 ${tr.reverse?select(t('Язык декодирования','Decode language'),'id="decode-lang"',['ru','en'].map(l=>[l,groupName(l)]),tr.lang):''}
 <label class="field"><span>${tr.reverse?t('Код Морзе','Morse code'):t('Исходный текст','Source text')}</span><textarea rows="4" id="tr-input" placeholder="${tr.reverse?'... --- ...':t('Введите текст…','Type a message…')}" spellcheck="false">${esc(tr.text)}</textarea></label>
 ${tr.reverse?keypad('tr-key'):''}<div class="actions">${btn('tr-clear',t('Очистить','Clear'))}${btn('tr-save',t('В избранное','Save favorite'),'star')}</div></section>
 <section class="card form-panel">${tag(t('Результат','Output'),'wave')}<div id="translation" class="translation"></div><div id="tr-code" class="token-seq"></div><small id="unsupported"></small><progress id="audio-progress" value="0" max="1"></progress><p class="meta mono" id="tr-duration"></p><div class="actions">${btn('tr-play',t('Слушать','Play'),'play','primary')}${ib('pause-toggle',t('Пауза / продолжить','Pause / resume'),'pause')}${ib('stop',t('Стоп','Stop'),'stop')}${ib('tr-play',t('Повторить','Replay'),'repeat')}${ib('tr-copy',t('Копировать результат','Copy output'),'copy')}</div><details><summary>${t('Параметры звука','Audio settings')}</summary>${soundSettings(false)}</details></section></div>
 <div class="studio-grid"><details class="card history"><summary>${t('История переводов','Translation history')}</summary><div id="recent-list">${translationList('translations')}</div></details><details class="card history"><summary>${t('Избранные тексты','Saved texts')}</summary><div id="saved-list">${translationList('saved')}</div></details></div>`}
export function updateTranslation(){const out=document.querySelector('#translation');if(!out)return;const val=outValue(),code=codeValue();highlighted=null;highlightedUnit=null;
 const tokens=code.match(/[^\s/]+|[\s/]+/g)||[];let n=0;const originals=tr.reverse?tokens.filter(s=>!/[\s/]/.test(s)).map(s=>decode(s,tr.lang)):tr.text.toUpperCase().match(/⟨[A-Z]+⟩|<[A-Z]+>|[^\s]/gu)||[];
 const tokenHtml=tokens.map(s=>/[\s/]/.test(s)?esc(s):`<span class="code-token" data-letter="${n}" title="${esc(originals[n++]||'')}">${Array.from(s,(m,i)=>'<b data-element="'+i+'">'+esc(m)+'</b>').join('')}</span>`).join('');
 out.innerHTML=val?(tr.reverse?esc(val):tokenHtml):'<span class="muted">'+t('Здесь появится перевод','Your translation appears here')+'</span>';
 document.querySelector('#tr-code').innerHTML=tr.reverse?tokenHtml:'';
 document.querySelector('#unsupported').textContent=val.includes('�')?t('� обозначает неизвестный символ или код.','� marks an unknown character or code.'):'';
 const s=db.settings,seconds=timeline(code,s.wpm,s.farnsworth?s.effective:s.wpm).duration;
 document.querySelector('#tr-duration').textContent=t('Длительность передачи','Transmission time')+' · '+(seconds<60?seconds.toFixed(1)+' '+t('с','s'):duration(seconds));
}
export function translatorInput(value){radio.stop();tr.text=value;updateTranslation();clearTimeout(historyTimer);historyTimer=setTimeout(remember,700)}
export function flushTranslation(){if(historyTimer){remember();historyTimer=null}}
export function frame(f){
 document.body.classList.toggle('on-air',!!f?.event);const p=document.querySelector('#audio-progress');if(p)p.value=f?f.position/f.duration:0;
 const pause=document.querySelector('[data-act="pause-toggle"]');if(pause&&pause.dataset.paused!==String(!!f?.paused)){pause.dataset.paused=String(!!f?.paused);pause.innerHTML=icon(f?.paused?'play':'pause')}
 const pane=document.querySelector('#translation');if(!pane)return;
 const e=f?.event;const next=e?document.querySelector('[data-letter="'+e.letter+'"]'):null,unit=next?.querySelector('[data-element="'+e?.element+'"]');
 if(next!==highlighted){highlighted?.classList.remove('active');next?.classList.add('active');highlighted=next}
 if(unit!==highlightedUnit){highlightedUnit?.classList.remove('active');unit?.classList.add('active');highlightedUnit=unit}
 const tracker=document.querySelector('#tr-current');if(tracker)tracker.textContent=next?.title||'';
}
export function studioAction(action,arg){switch(action){
 case 'group':group=arg;filter='all';query='';radio.stop();repaint();break;
 case 'detail':detail(arg);break;
 case 'sample':{const e=find(arg);radio.play(e.code,db.settings);break}
 case 'stop':radio.stop();break;
 case 'fav':case 'learn':toggle(action==='fav'?'favorites':'learned',arg);if(current){repaint();detail(current,true)}else repaint();break;
 case 'adj':adjacent(Number(arg));break;
 case 'alphabet-play':radio.play(filterEntries().map(e=>e.code).join(' '),db.settings);break;
 case 'direction':{const rev=arg==='morse';if(rev!==tr.reverse){flushTranslation();radio.stop();tr.text=outValue();tr.reverse=rev;repaint()}break}
 case 'tr-key':{const el=document.querySelector('#tr-input');el.value=keyboardValue(el.value,arg);translatorInput(el.value);break}
 case 'tr-clear':flushTranslation();radio.stop();tr.text='';repaint();break;
 case 'tr-play':remember();radio.play(codeValue(),db.settings);break;
 case 'pause-toggle':if(radio.job?.paused)radio.resume();else if(radio.job)radio.pause();else if(tr.text.trim())radio.play(codeValue(),db.settings);break;
 case 'tr-copy':{const val=outValue();if(!val)break;navigator.clipboard?.writeText(val).then(()=>notice(t('Скопировано','Copied'))).catch(()=>notice(t('Выделите результат и скопируйте вручную.','Select the output and copy it manually.')));break}
 case 'tr-save':if(tr.text.trim()){db.saved=[{...tr},...db.saved.filter(x=>x.text!==tr.text||x.reverse!==tr.reverse||x.lang!==tr.lang)];save();document.querySelector('#saved-list').innerHTML=translationList('saved');notice(t('Текст сохранён','Text saved'))}break;
 case 'load-saved':case 'load-translations':{flushTranslation();radio.stop();Object.assign(tr,db[action.slice(5)][Number(arg)]);repaint();break}
 default:return false;
 }return true}

