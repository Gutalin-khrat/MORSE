import {entries} from './core.js';
import {db,counts,letters,streak,difficult,dayKey,achievements} from './state.js';
import {t,esc,icon,head,tag,btn,ib,select,groupName,modes,modeIcons,range,soundSettings,empty,sec,notice,duration,pulse,dateFormat,strips} from './ui.js';
export function daily(){const d=new Date();const all=letters().filter(e=>!e.alias);return all[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%all.length]}
function stat(label,value,ic,cls,unit=''){return `<article class="card stat ${cls}"><span class="tile-icon">${icon(ic,22)}</span><div><span class="stat-label">${label}</span><strong>${value}<small>${unit}</small></strong></div></article>`}
const chooseLanguage=()=>'<div class="onboarding"><span>'+t('Алфавит для обучения','Choose your alphabet')+'</span><div class="language-choices">'+['ru','en','both'].map(g=>btn('choose:'+g,groupName(g),'',g===db.settings.alphabet?'selected':'')).join('')+'</div></div>';
export function homeView(){
 const c=counts(),s=db.settings,d=daily();
 return `<div class="page-head"><div class="title-row"><span class="heading-mark"></span><h1>${t('Радиорубка','Radio room')}</h1></div><div class="home-date">${icon('calendar',16)}${dateFormat(new Date(),{day:'numeric',month:'long',weekday:'long'})}</div></div>
 <section class="hero"><div class="hero-copy">${tag(t('Учебный курс','Training course'),'antenna')}<h2>${t('Академия Морзе','Morse Academy')}</h2><p>${t('Изучайте символы и учитесь принимать сигнал на слух.','Learn the characters and practice receiving Morse by ear.')}</p>
 <div class="course-progress"><div><span>${t('Прогресс курса','Course progress')}</span><b>${c.percent}%</b></div><progress max="100" value="${c.percent}"></progress></div><div class="actions">${btn('continue',t('Продолжить обучение','Continue learning'),'play','primary')}${btn('quick',t('Быстрая тренировка','Quick practice'),'bolt','hero-secondary')}</div></div>
 <div class="instrument" aria-hidden="true"><div class="radar"><img src="./assets/radar.svg" alt=""></div><div class="tuning"><span></span>${s.hz} Hz<i></i>${s.wpm} WPM</div></div></section>
 ${!s.chosen?chooseLanguage():''}
 <div class="stats-row">${stat(t('Изучено символов','Characters learned'),c.known,'book','mint',' / '+c.total)}${stat(t('Пройдено тренировок','Sessions completed'),db.sessions.length,'target','blue')}${stat(t('Серия занятий','Learning streak'),streak(),'flame','orange',' '+t('дн.','days'))}</div>
 <div class="home-grid"><section class="card day-card"><div class="card-heading"><span class="title-icon">${icon('antenna')}</span><h2>${t('Символ дня','Character of the day')}</h2></div><div class="day-face"><button class="day-letter" data-act="detail:${d.id}">${esc(d.char)}</button><div>${strips(d.code)}<span class="meta">${groupName(d.group)} · ${t('буква','letter')}</span></div></div><div class="day-bottom">${btn('sample:'+d.id,t('Слушать','Listen'),'sound')}${pulse(d.code,44)}</div></section>
 <section class="card shortcuts"><div class="card-heading"><span class="title-icon">${icon('bolt')}</span><h2>${t('Быстрый доступ','Quick access')}</h2></div>
 ${shortcut('go:translate','translate',t('Переводчик','Translator'),t('Из текста в Морзе и обратно','Translate text and Morse'))}
 ${shortcut('go:alphabet','book',t('Справочник азбуки','Alphabet reference'),t('Буквы, цифры и сигналы','Letters, digits and prosigns'))}
 ${shortcut('open-key','key',t('Телеграфный ключ','Telegraph key'),t('Передача вручную','Practice sending by hand'))}</section></div>
 ${sec(t('Последние занятия','Recent sessions'),btn('go:profile',t('Профиль','Profile'),'user','text-btn'))}<section class="card history">${sessionRows(db.sessions.slice(-3).reverse())}</section>`;
}
function shortcut(act,ic,title,sub){return `<button class="shortcut" data-act="${act}"><span class="small-icon">${icon(ic)}</span><span><b>${title}</b><small>${sub}</small></span>${icon('chev',16)}</button>`}
function sessionRows(list){return list.length?list.map(s=>`<div class="history-row"><span class="small-icon">${icon(modeIcons[s.mode])}</span><div><b>${modes()[s.mode]}</b><small>${dateFormat(s.at,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · ${duration(s.time)}</small></div><span class="score">${Math.round(s.right*100/s.count)}%</span></div>`).join(''):empty(t('Завершите тренировку, и здесь появится её результат.','Complete a practice session to see your results here.'))}
let calendarOffset=0;
export function calendarMove(n){calendarOffset+=n}
function calendar(){const today=new Date(),date=new Date(today.getFullYear(),today.getMonth()+calendarOffset,1),month=date.getMonth();let grid='<i></i>'.repeat((date.getDay()+6)%7);
 while(date.getMonth()===month){const k=dayKey(date);grid+='<span class="'+(db.days.includes(k)?'trained ':'')+(dayKey(today)===k?'today':'')+'" title="'+k+'">'+date.getDate()+'</span>';date.setDate(date.getDate()+1)}
 const title=dateFormat(new Date(today.getFullYear(),today.getMonth()+calendarOffset,1),{month:'long',year:'numeric'});
 return '<div class="pager">'+ib('month:-1',t('Прошлый месяц','Previous month'),'left')+'<b>'+title+'</b>'+ib('month:1',t('Следующий месяц','Next month'),'chev')+'</div><div class="calendar">'+(db.settings.lang==='ru'?['Пн','Вт','Ср','Чт','Пт','Сб','Вс']:['M','T','W','T','F','S','S']).map(x=>'<small>'+x+'</small>').join('')+grid+'</div>';
}
function graph(){const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {label:dateFormat(d,{weekday:'short'}),n:db.sessions.filter(s=>dayKey(new Date(s.at))===dayKey(d)).length}});
 const max=Math.max(1,...days.map(d=>d.n));return '<div class="chart">'+days.map(d=>`<div><b>${d.n}</b><span><i style="height:${d.n*100/max}%"></i></span><small>${d.label}</small></div>`).join('')+'</div>';
}
export function profileView(){
 const c=counts(),rows=Object.values(db.stats),total=rows.reduce((n,r)=>n+r.tries,0),right=rows.reduce((n,r)=>n+r.right,0),sessions=db.sessions,secs=sessions.reduce((n,s)=>n+s.time,0);
 const peak=sessions.reduce((n,s)=>s.right/s.count>=.9?Math.max(n,s.wpm):n,0);
 const hard=entries.filter(e=>difficult(e.id)).sort((a,b)=>db.stats[a.id].accuracy-db.stats[b.id].accuracy);
 const names=[t('Первый сигнал','First signal'),t('Первые 10 букв','First 10 letters'),t('Половина алфавита','Half the alphabet'),t('Алфавит освоен','Alphabet mastered'),'20 WPM','30 WPM',t('Неделя без пропусков','Seven-day streak'),t('100 правильных ответов','100 correct answers'),t('Экзамен без ошибок','Perfect exam')],awards=achievements();
 return head(t('Профиль','Profile'),t('Ваша статистика на этом устройстве.','Your learning record on this device.'))+`<div class="stats-row">${stat(t('Прогресс курса','Course progress'),c.percent+'%','book','mint',c.known+' / '+c.total)}${stat(t('Точность по символам','Character accuracy'),total?Math.round(right*100/total)+'%':'—','target','blue')}${stat(t('Время тренировок','Practice time'),duration(secs),'clock','orange')}</div>
 <div class="home-grid"><section class="card panel">${sec(t('Активность за неделю','Weekly activity'))}${graph()}<p class="meta">${t('Тренировок','Sessions')} · ${sessions.length} &nbsp; ${t('Серия','Streak')} · ${streak()} ${t('дн.','days')}</p></section><section class="card panel">${sec(t('Календарь занятий','Study calendar'))}${calendar()}</section></div>
 <div class="home-grid"><section class="card panel">${sec(t('Сложные символы','Difficult characters'))}${hard.length?'<div class="actions">'+hard.map(e=>btn('detail:'+e.id,esc(e.char)+' · '+Math.round(db.stats[e.id].accuracy)+'%')).join('')+'</div>':empty(t('После ошибок здесь появятся символы для повторения.','Characters to review appear here after missed answers.'))}</section><section class="card panel">${sec(t('Лучшие экзамены','Best exams'))}${sessionRows(sessions.filter(s=>s.mode==='exam').sort((a,b)=>b.right/b.count-a.right/a.count||b.wpm-a.wpm).slice(0,3))}<p class="meta">${t('Освоенная скорость при точности от 90%','Mastered speed at 90% accuracy')} · ${peak} WPM</p></section></div>
 ${sec(t('Достижения','Achievements'))}<div class="achievement-grid">${names.map((n,i)=>'<div class="card achievement '+(awards.includes(i)?'unlocked':'')+'">'+icon(awards.includes(i)?'award':'target')+'<span>'+n+'</span><small>'+ (awards.includes(i)?t('Получено','Earned'):t('В процессе','In progress'))+'</small></div>').join('')}</div>
 ${sec(t('История тренировок','Session history'))}<section class="card history">${sessionRows([...sessions].reverse())}</section><div class="actions">${btn('settings',t('Настройки и перенос данных','Settings and data transfer'),'settings')}</div>`;
}
export function settingsView(offlineReady){const s=db.settings;
 const bool=(k,l)=>select(l,'data-setting="'+k+'"',[['true',t('Вкл.','On')],['false',t('Выкл.','Off')]],s[k]);
 return head(t('Настройки','Settings'),t('Изменения сохраняются на устройстве автоматически.','Changes are saved automatically on this device.'))+`<div class="studio-grid"><section class="card form-panel">${sec(t('Приложение','Application'))}
 ${select(t('Язык интерфейса','Interface language'),'data-setting="lang"',[['ru','Русский'],['en','English']],s.lang)}${select(t('Изучаемый алфавит','Study alphabet'),'data-setting="alphabet"',['ru','en','both'].map(g=>[g,groupName(g)]),s.alphabet)}
 ${select(t('Тема оформления','Appearance'),'data-setting="theme"',[['dark',t('Тёмная','Dark')],['light',t('Светлая','Light')],['system',t('Системная','System')]],s.theme)}
 ${bool('animation',t('Анимации','Animations'))}${bool('haptic',t('Тактильная отдача','Haptic feedback'))}</section><section class="card form-panel">${sec(t('Звук и повторы','Audio and repeats'))}${soundSettings()}</section></div>
 <div class="studio-grid"><section class="card form-panel">${sec(t('Данные обучения','Learning data'))}<p>${t('Файл JSON содержит настройки, избранное и историю занятий.','The JSON file includes settings, favorites and learning history.')}</p><div class="actions">${btn('export',t('Экспорт JSON','Export JSON'),'download')}${btn('import',t('Импорт JSON','Import JSON'))}${btn('reset',t('Сбросить статистику','Reset statistics'),'','danger')}</div></section>
 <section class="card form-panel">${sec(t('Установка на iPhone','Install on iPhone'))}<p>${t('Откройте приложение в Safari. В меню «Поделиться» выберите «На экран Домой» и нажмите «Добавить».','Open the app in Safari. From Share, choose Add to Home Screen, then Add.')}</p><p id="cache-state" class="cache-state">${cacheLabel(offlineReady)}</p></section></div>`;
}
export const cacheLabel=s=>s==='ready'?t('✓ Ресурсы сохранены для автономной работы.','✓ Resources are ready for offline use.'):s==='error'?t('Автономный кеш недоступен. Проверьте сеть и перезагрузите страницу.','Offline cache unavailable. Check your connection and reload.'):t('Подготовка автономного кеша…','Preparing offline cache…');

