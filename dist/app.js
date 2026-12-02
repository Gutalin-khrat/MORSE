import {entries} from './core.js';
import {db,blank,save,replace,validate,letters,achievements} from './state.js';
import {radio} from './audio.js';
import {t,esc,icon,ib,notice} from './ui.js';
import {homeView,profileView,settingsView,cacheLabel,calendarMove} from './dashboard.js';
import {trainingView,trainingAction,initTraining,afterTrainingRender,quick,openSetup,leaveTraining,liveQuiz,configChange,keyDown,keyUp,interruptKey,changeKeyLang} from './training.js';
import {initStudio,alphabetView,alphabetDefault,translatorView,studioAction,detail,adjacent,isDetail,clearDetail,lookup,changeFilter,tr,translatorInput,updateTranslation,flushTranslation,frame} from './studio.js';

const $=s=>document.querySelector(s),pages=['home','alphabet','translate','train','profile','settings'];
const labels=()=>[t('Главная','Home'),t('Азбука','Alphabet'),t('Переводчик','Translator'),t('Тренировка','Training'),t('Профиль','Profile')];
let page=pages.includes(location.hash.slice(1))?location.hash.slice(1):'home',offlineReady='loading',telegram=null;
const panel=$('#sheet'),systemDark=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){const s=db.settings,theme=s.theme==='system'?(telegram?.colorScheme||(systemDark.matches?'dark':'light')):s.theme;
 document.documentElement.dataset.theme=theme;document.documentElement.dataset.motion=s.animation?'on':'off';document.documentElement.lang=s.lang;
 $('meta[name=theme-color]').content=theme==='dark'?'#111615':'#f1f5f2';
}
function status(){const el=$('#network');if(!el)return;el.classList.toggle('offline',!navigator.onLine);el.innerHTML='<i></i>'+(!navigator.onLine?t('Автономно','Offline'):t('На связи','Online'));const cache=$('#cache-state');if(cache)cache.textContent=cacheLabel(offlineReady)}
function render(){
 applyTheme();
 $('#brand-label').textContent=t('Академия Морзе','Morse Academy');
 $('#settings-button').innerHTML=icon('settings',21);$('#settings-button').setAttribute('aria-label',t('Настройки','Settings'));$('#settings-button').title=t('Настройки','Settings');
 $('#brand').setAttribute('aria-label',t('MORSE — главная','MORSE home'));
 $('#nav').setAttribute('aria-label',t('Основная навигация','Main navigation'));
 $('#nav').innerHTML=pages.slice(0,5).map((p,i)=>`<button type="button" class="${p===page?'active':''}" data-act="go:${p}" ${p===page?'aria-current="page"':''}>${icon(['home','book','translate','wave','user'][i],19)}<span>${labels()[i]}</span></button>`).join('');
 $('#content').innerHTML=({home:homeView,alphabet:alphabetView,translate:translatorView,train:trainingView,profile:profileView,settings:()=>settingsView(offlineReady)})[page]();
 if(page==='translate')updateTranslation();if(page==='train')afterTrainingRender();
 status();document.title=(page==='settings'?t('Настройки','Settings'):labels()[pages.indexOf(page)])+' · MORSE';
}
function close(){if(panel.open)panel.close();clearDetail();radio.stop();document.querySelector('#sheet-body').innerHTML=''}
function show(content,label){$('#sheet-title').textContent=label;$('#sheet-close').setAttribute('aria-label',t('Закрыть','Close'));$('#sheet-close').innerHTML=icon('close');$('#sheet-body').innerHTML=content;if(!panel.open)panel.showModal();panel.scrollTop=0}
initStudio(render,show,close);initTraining(render);
function navigate(p,replaceHash=false){
 if(!pages.includes(p))return false;
 if(p===page)return true;
 if(page==='train'&&liveQuiz()&&p!=='train'&&!confirm(t('Выйти из занятия? Ответы по символам уже сохранены.','Leave this session? Your character answers have been saved.')))return false;
 if(page==='translate')flushTranslation();if(page==='train')leaveTraining();close();page=p;
 if(location.hash!=='#'+p)history[replaceHash?'replaceState':'pushState'](null,'','#'+p);
 render();scrollTo(0,0);$('#content').focus({preventScroll:true});return true;
}
addEventListener('popstate',()=>{const p=location.hash.slice(1);if(!navigate(pages.includes(p)?p:'home',true))history.pushState(null,'','#'+page)});
function vibrate(){if(!db.settings.haptic)return;if(telegram?.isVersionAtLeast?.('6.1')&&telegram.HapticFeedback)telegram.HapticFeedback.impactOccurred('light');else navigator.vibrate?.(8)}
function setting(k,v){
 const prior=db.settings[k];if(prior===undefined)return;db.settings[k]=typeof prior==='boolean'?v==='true':typeof prior==='number'?Number(v):v;
 if(k==='wpm'||k==='effective')db.settings.effective=Math.min(db.settings.effective,db.settings.wpm);
 if(k==='alphabet'){db.settings.chosen=true;alphabetDefault()}
 save();applyTheme();
}
function updateSliders(){for(const el of document.querySelectorAll('input[data-setting]')){const k=el.dataset.setting;if(k==='effective')el.max=db.settings.wpm;el.value=db.settings[k];const out=el.closest('label')?.querySelector('output');if(out)out.textContent=el.value+' '+(el.dataset.unit||'ms')}
 document.querySelectorAll('[data-act^="speed:"]').forEach(el=>el.classList.toggle('selected',el.dataset.act==='speed:'+db.settings.wpm));}
function setSpeed(n){setting('wpm',n);radio.stop();updateSliders();if(page==='translate')updateTranslation()}
function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='morse-academy-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');if(!el)return;const [action,arg]=el.dataset.act.split(':');vibrate();
 switch(action){
 case 'go':navigate(arg);break;
 case 'settings':navigate('settings');break;
 case 'close':close();break;
 case 'quick':if(navigate('train'))quick();break;
 case 'open-key':if(navigate('train'))openSetup('key');break;
 case 'continue':{const pool=letters(),entry=pool.find(e=>e.id===db.lastId&&!db.learned.includes(e.id))||pool.find(e=>!db.learned.includes(e.id))||pool[0];navigate('alphabet');detail(entry.id);break}
 case 'choose':setting('alphabet',arg);render();break;
 case 'month':calendarMove(Number(arg));render();break;
 case 'speed':setSpeed(Number(arg));break;
 case 'export':download();break;
 case 'import':$('#import-file').click();break;
 case 'reset':if(confirm(t('Удалить историю тренировок, изученные символы и достижения? Настройки и избранное сохранятся.','Delete training history, learned characters and awards? Settings and favorites will be kept.'))){replace({...blank(),settings:{...db.settings},saved:db.saved,favorites:db.favorites,translations:db.translations});render();notice(t('Статистика сброшена','Statistics reset'))}break;
 default:if(!studioAction(action,arg))trainingAction(action,arg)
 }
});
document.addEventListener('input',ev=>{const el=ev.target;if(el.id==='find-symbol')lookup(el.value);if(el.id==='tr-input')translatorInput(el.value);if(el.dataset.config&&el.type==='range')configChange(el);
 if(el.dataset.setting&&el.type==='range'){radio.stop();setting(el.dataset.setting,el.value);updateSliders();if(page==='translate')updateTranslation()}
});
document.addEventListener('change',async ev=>{const el=ev.target;if(el.dataset.config)configChange(el);
 if(el.dataset.setting&&el.type!=='range'){radio.stop();setting(el.dataset.setting,el.value);if(panel.open){updateSliders()}else render()}
 if(el.id==='alpha-filter')changeFilter(el.value);if(el.id==='decode-lang'){radio.stop();flushTranslation();tr.lang=el.value;updateTranslation()}if(el.id==='key-lang')changeKeyLang(el.value);
 if(el.id==='import-file'){const file=el.files[0];el.value='';if(!file)return;try{const data=validate(JSON.parse(await file.text()));if(confirm(t('Заменить текущие настройки и прогресс данными из файла?','Replace current settings and progress with this file?'))){replace(data);alphabetDefault();tr.lang=null;render();notice(t('Данные восстановлены','Data restored'))}}catch{notice(t('Не удалось импортировать. Проверьте формат файла MORSE.','Import failed. Check the MORSE backup file format.'))}}
});
let swipeStart=null;
panel.addEventListener('touchstart',ev=>{const e=ev.touches[0];swipeStart=ev.target.closest('input,button,select,summary')?null:[e.clientX,e.clientY]},{passive:true});
panel.addEventListener('touchend',ev=>{if(!swipeStart||!isDetail())return;const e=ev.changedTouches[0],x=e.clientX-swipeStart[0],y=e.clientY-swipeStart[1];swipeStart=null;if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)adjacent(x<0?1:-1)},{passive:true});
panel.addEventListener('close',()=>{if(!panel.open){clearDetail();radio.stop()}});
panel.addEventListener('click',ev=>{if(ev.target===panel){const r=panel.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()}});
document.addEventListener('pointerdown',ev=>{if(ev.target.closest('#hand-key')&&ev.isPrimary){ev.preventDefault();const el=ev.target.closest('button');el.setPointerCapture(ev.pointerId);keyDown(ev.pointerId)}});
document.addEventListener('pointerup',ev=>keyUp(ev.pointerId));document.addEventListener('pointercancel',ev=>keyUp(ev.pointerId,true));document.addEventListener('lostpointercapture',ev=>keyUp(ev.pointerId,true));
document.addEventListener('contextmenu',ev=>{if(ev.target.closest('#hand-key'))ev.preventDefault()});
document.addEventListener('keydown',ev=>{if(ev.target.id==='hand-key'&&[' ','Enter'].includes(ev.key)){ev.preventDefault();if(!ev.repeat)keyDown('keyboard')}if(ev.target.id==='quiz-input'&&ev.key==='Enter')trainingAction('submit-answer');if(panel.open&&isDetail()&&ev.target.tagName!=='INPUT'){if(ev.key==='ArrowRight')adjacent(1);if(ev.key==='ArrowLeft')adjacent(-1)}});
document.addEventListener('keyup',ev=>{if([' ','Enter'].includes(ev.key))keyUp('keyboard')});
function silence(){interruptKey();radio.stop()}addEventListener('blur',silence);addEventListener('pagehide',()=>{silence();if(page==='translate')flushTranslation()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
radio.onFrame=frame;radio.onSignal=()=>{if(!db.firstSignal){db.firstSignal=true;save()}};
radio.onError=()=>notice(t('Звук недоступен. Нажмите воспроизведение ещё раз.','Audio unavailable. Tap play again.'));
addEventListener('storagefull',()=>notice(t('Хранилище недоступно. Экспортируйте прогресс в JSON.','Storage unavailable. Export your progress as JSON.')));
addEventListener('online',status);addEventListener('offline',status);systemDark.addEventListener?.('change',applyTheme);
function keyboardLayout(){document.body.classList.toggle('keyboard-open',!!visualViewport&&innerHeight-visualViewport.height>130)}
window.visualViewport?.addEventListener('resize',keyboardLayout);
function telegramInit(){
 const api=window.Telegram?.WebApp;if(!api)return;telegram=api;
 const sync=()=>{for(const side of ['top','bottom','left','right']){
 const n=(api.safeAreaInset?.[side]||0)+(api.contentSafeAreaInset?.[side]||0);document.documentElement.style.setProperty('--tg-'+side,n+'px')}
 if(api.viewportStableHeight)document.documentElement.style.setProperty('--tg-height',api.viewportStableHeight+'px');applyTheme()};
 if(!db.settings.chosen&&db.settings.theme==='dark')db.settings.theme='system';
 sync();for(const evt of ['themeChanged','viewportChanged','safeAreaChanged','contentSafeAreaChanged'])api.onEvent?.(evt,sync);api.ready();api.expand();
}
if(/(?:^|[?#&])tgWebApp(?:Platform|Version|Data)=/.test(location.hash+location.search)||window.Telegram?.WebApp?.initData){if(window.Telegram?.WebApp)telegramInit();else{const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js';script.onload=telegramInit;document.head.append(script)}}
render();achievements();
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady='ready';status()}).catch(()=>{offlineReady='error';status()})}else{offlineReady='error';status()}



