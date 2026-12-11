const Vocabulary = (() => {
  const englishThemes = {
    "카페": "Café", "길 찾기": "Directions", "자기소개": "Introductions", "약속": "Plans", "식당": "Restaurants", "숙소": "Accommodation",
    "쇼핑": "Shopping", "날씨": "Weather", "기차 여행": "Train travel", "교실": "Classroom", "건강": "Health", "장보기": "Groceries",
    "전화": "Phone calls", "영상 학습": "Video learning", "가족": "Family", "집 안": "At home", "하루의 시간": "Times of day", "하루의 행동": "Daily routines",
    "한 끼 식사": "Meals", "음료와 간식": "Drinks and snacks", "맛 표현": "Tastes", "옷과 소지품": "Clothes and belongings", "사고 입기": "Buying and wearing", "수와 단위": "Numbers and counters",
    "날짜와 시간": "Dates and times", "요일 1": "Days of the week 1", "요일 2": "Days of the week 2", "동네 시설": "Neighborhood places", "교통수단": "Transportation", "이동하기": "Getting around",
    "위치": "Location", "몸": "Body", "몸의 상태": "How you feel physically", "감정": "Emotions", "취향과 필요": "Preferences and needs", "공부하기": "Studying",
    "생각과 이해": "Thinking and understanding", "직장": "Work", "생활 동작": "Everyday actions", "사계절": "Seasons", "비교와 특징": "Comparisons and features", "연결과 순서": "Connecting and sequencing"
  };
  const themeLabel = theme => ui(theme, englishThemes[theme] || theme);
  let renderedDay='',renderTicket=0,learned=new Set();
  const previewKey='klingo.daily.progress.v1';
  const scheduleKey=()=>Account.preview?'klingo.daily.reminder.v1':Account.user?'klingo.daily.reminder.v2.'+Account.user.id:'klingo.guest.reminder.v1';
  function read(key){try{return key?JSON.parse(localStorage.getItem(key)):null;}catch{return null;}}
  function reset(){renderTicket++;renderedDay='';learned=new Set();document.querySelector('#vocab-reminder')?.remove();}
  function clearAccountReminder(){const key=scheduleKey();if(key)try{localStorage.removeItem(key);}catch{}document.querySelector('#vocab-reminder')?.remove();}
  function updateCards(day,ticket,loading=false) {
    if(ticket!==renderTicket)return;
    const host=root.querySelector('.day-cards');if(!host)return;
    const cards=DailyWords.forDay(day);
    host.innerHTML=cards.map(([word,meaning,example,exampleEnglish])=>`<article class="panel word-card"><h2 lang="ko">${esc(word)}</h2><details><summary>${ui("뜻과 예문 보기", "Show meaning and example")}</summary><p lang="en">${esc(meaning)}</p><p lang="ko">${esc(example)}${LingoUI.en?`<br><span class="word-example-translation" lang="en">${esc(exampleEnglish)}</span>`:''}</p></details><button class="secondary" data-word="${esc(word)}" aria-pressed="${learned.has(word)}" ${loading?'disabled':''}>${learned.has(word)?ui("✓ 외웠어요", "✓ Learned"):ui("외웠어요", "Mark as learned")}</button></article>`).join('');
    root.querySelector('#daily-count').textContent=loading?ui("기록을 불러오는 중…", "Loading progress…"):cards.filter(c=>learned.has(c[0])).length+ui(' / 5개 완료',' / 5 learned');
    host.onclick=async event=>{
      const button=event.target.closest('button[data-word]');if(!button)return;
      if(!Account.require())return;
      if(DailyWords.dateKey()!==day){page();return;}
      const word=button.dataset.word,next=!learned.has(word);button.disabled=true;
      try {
        if(Account.preview){
          const words=new Set(learned);if(next)words.add(word);else words.delete(word);
          localStorage.setItem(previewKey,JSON.stringify({day,words:[...words]}));
        }else await Account.request('daily/progress','POST',{day,word,learned:next});
        if(ticket!==renderTicket)return;
        if(next)learned.add(word);else learned.delete(word);updateCards(day,ticket);
      }catch(error){if(ticket===renderTicket){button.disabled=false;toast(LingoUI.error(error,'Could not save this word. Check whether this browser allows site data, then try again.'));}}
    };
  }
  function renderLibrary(host) {
    const bank=DailyWords.all(),themes=[...new Set(bank.map(card=>card.theme))],pageSize=20;
    let pageIndex=0;
    host.innerHTML=`<div class="section-title"><h2>${ui("생활 한국어 단어장", "Everyday Korean vocabulary")}</h2><span>${ui(bank.length+'개 단어 · '+themes.length+'개 주제',bank.length+' words · '+themes.length+' topics')}</span></div>
      <p class="muted">${ui("뜻과 예문을 함께 찾아보세요. 이 단어장은 자유롭게 둘러보는 공간이며, 오늘의 5개 학습 기록과 별도로 사용할 수 있어요.", "Browse meanings and example sentences here. Your five daily words have their own progress tracker.")}</p>
      <div class="word-library-filters"><label for="word-search">${ui("단어 검색 ", "Search words ")}<input id="word-search" type="search" placeholder="${ui('예: 물, water, 집에서', 'e.g. water or 물')}" autocomplete="off"></label>
      <label for="word-theme">${ui("생활 주제 ", "Topic ")}<select id="word-theme"><option value="">${ui("모든 주제", "All topics")}</option>${themes.map(theme=>`<option value="${esc(theme)}">${esc(themeLabel(theme))}</option>`).join('')}</select></label></div>
      <p class="muted" data-library-count role="status" aria-live="polite"></p><div class="day-cards word-library-results"></div>
      <div class="word-library-pagination"><button type="button" class="secondary" data-library-prev>${ui("← 이전", "Previous")}</button><span data-library-page></span><button type="button" class="secondary" data-library-next>${ui("다음 →", "Next")}</button></div>`;
    const search=host.querySelector('#word-search'),theme=host.querySelector('#word-theme'),results=host.querySelector('.word-library-results');
    const count=host.querySelector('[data-library-count]'),pageLabel=host.querySelector('[data-library-page]'),previous=host.querySelector('[data-library-prev]'),next=host.querySelector('[data-library-next]');
    function show() {
      const query=search.value.trim().toLocaleLowerCase();
      const matches=bank.filter(card=>(!theme.value||card.theme===theme.value)&&(!query||[card.word,card.meaning,card.example,...(LingoUI.en?[card.exampleEnglish]:[])].some(value=>value.toLocaleLowerCase().includes(query))));
      const pages=Math.max(1,Math.ceil(matches.length/pageSize));pageIndex=Math.min(pageIndex,pages-1);
      const start=pageIndex*pageSize,visible=matches.slice(start,start+pageSize);
      count.textContent=matches.length?ui(`${matches.length}개 검색 결과 · ${start+1}–${start+visible.length}번째 단어`,`${matches.length} ${matches.length===1?'result':'results'} · ${start+1}–${start+visible.length}`):ui("찾는 단어가 없어요. 짧은 단어나 다른 주제로 검색해 보세요.", "No words found. Try a shorter search or a different topic.");
      results.innerHTML=visible.map(card=>`<article class="panel word-card"><small class="muted">${esc(themeLabel(card.theme))}</small><h3 lang="ko">${esc(card.word)}</h3><p lang="en">${esc(card.meaning)}</p><p lang="ko">${esc(card.example)}${LingoUI.en?`<br><span class="word-example-translation" lang="en">${esc(card.exampleEnglish)}</span>`:''}</p></article>`).join('');
      pageLabel.textContent=ui(`${pageIndex+1} / ${pages} 페이지`,`Page ${pageIndex+1} / ${pages}`);previous.disabled=pageIndex===0;next.disabled=pageIndex>=pages-1;
    }
    search.oninput=theme.onchange=()=>{pageIndex=0;show();};
    previous.onclick=()=>{if(pageIndex>0){pageIndex--;show();}};
    next.onclick=()=>{pageIndex++;show();};show();
  }
  async function page() {
    const ticket=++renderTicket,day=renderedDay=DailyWords.dateKey();learned=new Set();
    const key=scheduleKey(),schedule=read(key),member=Boolean(Account.user||Account.preview);
    root.innerHTML=`<div class="section-title"><h1>${ui("오늘의 단어 5개", "Five daily words")}</h1><span id="daily-count"></span></div><p class="muted">${day} · ${ui("먼저 뜻을 떠올려 보세요.", "Try to recall the meaning before revealing it.")}</p>
      ${Account.storageNote()}<p id="daily-error" role="status"></p><div class="day-cards"></div>
      <section class="panel alarm-panel"><h2>${ui("매일 복습 알림", "Daily review reminder")}</h2><p id="alarm-state" role="status"></p><form id="alarm-form"><label>${ui("이 기기의 현지 시각 ", "Local time on this device ")}<input type="time" required id="alarm-time"></label><button>${ui("시간 저장", "Save time")}</button><button type="button" id="alarm-off" class="secondary">${ui("알림 끄기", "Turn off reminder")}</button></form><small id="alarm-method" class="muted">${ui("이 브라우저에서 K-Lingo 탭을 열어 두면 복습 알림을 받을 수 있어요.", "Keep a K-Lingo tab open in this browser to receive review reminders.")}</small></section>
      <section class="word-library" aria-label="${ui("전체 단어 찾아보기", "Browse all words")}"></section>`;
    updateCards(day,ticket,!Account.preview);
    renderLibrary(root.querySelector('.word-library'));
    if(Account.preview){const saved=read(previewKey);if(saved?.day===day&&Array.isArray(saved.words))learned=new Set(saved.words);updateCards(day,ticket);}
    const form=root.querySelector('#alarm-form'),input=root.querySelector('#alarm-time'),status=root.querySelector('#alarm-state'),off=root.querySelector('#alarm-off');
    const dailyError=root.querySelector('#daily-error'),dailyCount=root.querySelector('#daily-count');
    LingoUI.required(input,'알림 시간을 선택해 주세요.','Choose a reminder time.');
    input.value=schedule?.time||'';status.textContent=schedule?describe(schedule):ui("알림이 꺼져 있어요. 원하는 시간을 선택하세요.", "Reminders are off. Choose a time to turn them on.");off.disabled=!schedule;
    let publicKey=null;
    const capability=(async()=>{
      if(!member||Account.preview||!window.isSecureContext||!('PushManager'in window)||!('Notification'in window)||!('serviceWorker'in navigator))return;
      try {
        publicKey=(await Account.request('reminder/key')).publicKey;
        if(publicKey&&form.isConnected)root.querySelector('#alarm-method').textContent=ui("브라우저 알림을 허용하면 탭을 닫아도 받을 수 있어요. 이 기기에서 로그아웃하면 푸시 알림도 꺼집니다.", "Allow browser notifications to receive reminders with the tab closed. Signing out turns them off for this device.");
      }catch{}
    })();
    const lock=locked=>{Array.from(form.elements).forEach(el=>el.disabled=locked);if(!locked)off.disabled=!read(key);};
    form.onsubmit=async event=>{
      event.preventDefault();if(!Account.require())return;
      const time=input.value;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return;
      lock(true);
      try {
        await capability;if(ticket!==renderTicket)return;
        const old=read(key),next={time,zone:Intl.DateTimeFormat().resolvedOptions().timeZone,mode:'tab',last:old?.last||''};
        if(publicKey){
          const permission=await Notification.requestPermission();
          if(permission!=='granted')throw Error(ui("브라우저 알림을 허용하지 않았어요. 설정을 변경하지 않았습니다.", "Notifications are blocked. Your reminder settings are unchanged."));
          if(ticket!==renderTicket)return;
          await enablePush(next,publicKey);next.mode='push';
        }else if(old?.mode==='push')throw Error(ui("푸시 서버에 연결한 뒤 시간을 변경해 주세요.", "Reconnect to the notification service to change your reminder time."));
        if(ticket!==renderTicket)return;
        const now=new Date();next.starts=time<=clockTime(now)?DailyWords.dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)):DailyWords.dateKey(now);
        localStorage.setItem(key,JSON.stringify(next));status.textContent=describe(next);
      }catch(error){if(form.isConnected)status.textContent=LingoUI.error(error,'Could not save the reminder time.')||ui('시간을 저장하지 못했어요.','Could not save the reminder time.');}
      finally{if(form.isConnected)lock(false);}
    };
    off.onclick=async()=>{
      if(!Account.require())return;lock(true);
      try{if(read(key)?.mode==='push')await Account.request('reminder','DELETE');if(ticket!==renderTicket)return;localStorage.removeItem(key);status.textContent=ui("알림이 꺼져 있어요.", "Reminders are off.");}
      catch(error){if(form.isConnected)status.textContent=LingoUI.error(error,'Could not turn off the reminder. Please try again.');}
      finally{if(form.isConnected)lock(false);}
    };
    if(!Account.preview)try{
      const saved=await Account.request('daily/progress?day='+encodeURIComponent(day));
      if(ticket!==renderTicket)return;learned=new Set(saved.words);updateCards(day,ticket);
    }catch(error){if(ticket===renderTicket&&dailyError.isConnected){dailyError.textContent=LingoUI.error(error,'Could not load your word progress.');dailyCount.textContent=ui("기록을 불러오지 못했어요", "Could not load progress");}}
  }
  function describe(s){return LingoUI.en?`Daily at ${s.time} · ${s.zone} · ${s.mode==='push'?'Browser notification':'While K-Lingo is open'}`:`매일 ${s.time} · ${s.zone} · ${s.mode==='push'?'브라우저 푸시':'앱을 열어 둔 동안 알림'}`;}
  function clockTime(now){return [now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');}
  async function enablePush(schedule,key){
    await navigator.serviceWorker.register('/reminder-sw.js');const worker=await navigator.serviceWorker.ready;
    let sub=await worker.pushManager.getSubscription();
    if(!sub){const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));sub=await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});}
    const data=sub.toJSON();await Account.request('reminder','POST',{time:schedule.time,zone:schedule.zone,endpoint:data.endpoint,p256dh:data.keys.p256dh,auth:data.keys.auth});
  }
  function check(now=new Date()){
    if(Account.changing)return;
    const day=DailyWords.dateKey(now);if(location.hash==='#daily'&&renderedDay&&renderedDay!==day)page();
    const key=scheduleKey(),s=read(key);if(!s||s.mode!=='tab'||s.last===day||day<s.starts||clockTime(now)<s.time)return;
    try{localStorage.setItem(key,JSON.stringify({...s,last:day}));}catch{return;}
    document.querySelector('#vocab-reminder')?.remove();const bar=document.createElement('section');bar.id='vocab-reminder';bar.setAttribute('role','status');
    bar.innerHTML='<strong>'+ui("오늘의 단어 5개를 복습할 시간이에요", "Time to review your five daily words")+'</strong><p></p><a href="#daily">'+ui("단어 보기 →", "View words")+'</a><button class="secondary">'+ui("닫기", "Dismiss")+'</button>';
    bar.querySelector('p').textContent=DailyWords.forDay(day).map(c=>c[0]).join(' · ');bar.onclick=e=>{if(e.target.closest('button,a'))bar.remove();};document.body.append(bar);
  }
  setInterval(check,15000);window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  window.addEventListener('storage',event=>{if(location.hash==='#daily'&&[previewKey,scheduleKey()].includes(event.key))page();});
  return {page,check,reset,clearAccountReminder};
})();
