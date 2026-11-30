const Vocabulary = (() => {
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
    host.innerHTML=cards.map(([word,meaning,example])=>`<article class="panel word-card"><h2 lang="ko">${esc(word)}</h2><details><summary>뜻과 예문 보기</summary><p lang="en">${esc(meaning)}</p><p>${esc(example)}</p></details><button class="secondary" data-word="${esc(word)}" aria-pressed="${learned.has(word)}" ${loading?'disabled':''}>${learned.has(word)?'✓ 외웠어요':'외웠어요'}</button></article>`).join('');
    root.querySelector('#daily-count').textContent=loading?'기록을 불러오는 중…':cards.filter(c=>learned.has(c[0])).length+' / 5개 완료';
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
      }catch(error){if(ticket===renderTicket){button.disabled=false;toast(error.message);}}
    };
  }
  function renderLibrary(host) {
    const bank=DailyWords.all(),themes=[...new Set(bank.map(card=>card.theme))],pageSize=20;
    let pageIndex=0;
    host.innerHTML=`<div class="section-title"><h2>생활 한국어 단어장</h2><span>${bank.length}개 단어 · ${themes.length}개 주제</span></div>
      <p class="muted">뜻과 예문을 함께 찾아보세요. 이 단어장은 자유롭게 둘러보는 공간이며, 오늘의 5개 학습 기록과 별도로 사용할 수 있어요.</p>
      <div class="word-library-filters"><label for="word-search">단어 검색 <input id="word-search" type="search" placeholder="예: 물, water, 집에서" autocomplete="off"></label>
      <label for="word-theme">생활 주제 <select id="word-theme"><option value="">모든 주제</option>${themes.map(theme=>`<option value="${esc(theme)}">${esc(theme)}</option>`).join('')}</select></label></div>
      <p class="muted" data-library-count role="status" aria-live="polite"></p><div class="day-cards word-library-results"></div>
      <div class="word-library-pagination"><button type="button" class="secondary" data-library-prev>← 이전</button><span data-library-page></span><button type="button" class="secondary" data-library-next>다음 →</button></div>`;
    const search=host.querySelector('#word-search'),theme=host.querySelector('#word-theme'),results=host.querySelector('.word-library-results');
    const count=host.querySelector('[data-library-count]'),pageLabel=host.querySelector('[data-library-page]'),previous=host.querySelector('[data-library-prev]'),next=host.querySelector('[data-library-next]');
    function show() {
      const query=search.value.trim().toLocaleLowerCase();
      const matches=bank.filter(card=>(!theme.value||card.theme===theme.value)&&(!query||[card.word,card.meaning,card.example].some(value=>value.toLocaleLowerCase().includes(query))));
      const pages=Math.max(1,Math.ceil(matches.length/pageSize));pageIndex=Math.min(pageIndex,pages-1);
      const start=pageIndex*pageSize,visible=matches.slice(start,start+pageSize);
      count.textContent=matches.length?`${matches.length}개 검색 결과 · ${start+1}–${start+visible.length}번째 단어`:'찾는 단어가 없어요. 짧은 단어나 다른 주제로 검색해 보세요.';
      results.innerHTML=visible.map(card=>`<article class="panel word-card"><small class="muted">${esc(card.theme)}</small><h3 lang="ko">${esc(card.word)}</h3><p lang="en">${esc(card.meaning)}</p><p lang="ko">${esc(card.example)}</p></article>`).join('');
      pageLabel.textContent=`${pageIndex+1} / ${pages} 페이지`;previous.disabled=pageIndex===0;next.disabled=pageIndex>=pages-1;
    }
    search.oninput=theme.onchange=()=>{pageIndex=0;show();};
    previous.onclick=()=>{if(pageIndex>0){pageIndex--;show();}};
    next.onclick=()=>{pageIndex++;show();};show();
  }
  async function page() {
    const ticket=++renderTicket,day=renderedDay=DailyWords.dateKey();learned=new Set();
    const key=scheduleKey(),schedule=read(key),member=Boolean(Account.user||Account.preview);
    root.innerHTML=`<div class="section-title"><h1>오늘의 단어 5개</h1><span id="daily-count"></span></div><p class="muted">${day} · 먼저 뜻을 떠올려 보세요.</p>
      ${Account.storageNote()}<p id="daily-error" role="status"></p><div class="day-cards"></div>
      <section class="panel alarm-panel"><h2>매일 복습 알림</h2><p id="alarm-state" role="status"></p><form id="alarm-form"><label>이 기기의 현지 시각 <input type="time" required id="alarm-time"></label><button>시간 저장</button><button type="button" id="alarm-off" class="secondary">알림 끄기</button></form><small id="alarm-method" class="muted">이 브라우저에서 K-Lingo 탭을 열어 두면 복습 알림을 받을 수 있어요.</small></section>
      <section class="word-library" aria-label="전체 단어 찾아보기"></section>`;
    updateCards(day,ticket,!Account.preview);
    renderLibrary(root.querySelector('.word-library'));
    if(Account.preview){const saved=read(previewKey);if(saved?.day===day&&Array.isArray(saved.words))learned=new Set(saved.words);updateCards(day,ticket);}
    const form=root.querySelector('#alarm-form'),input=root.querySelector('#alarm-time'),status=root.querySelector('#alarm-state'),off=root.querySelector('#alarm-off');
    const dailyError=root.querySelector('#daily-error'),dailyCount=root.querySelector('#daily-count');
    input.value=schedule?.time||'';status.textContent=schedule?describe(schedule):'알림이 꺼져 있어요. 원하는 시간을 선택하세요.';off.disabled=!schedule;
    let publicKey=null;
    const capability=(async()=>{
      if(!member||Account.preview||!window.isSecureContext||!('PushManager'in window)||!('Notification'in window)||!('serviceWorker'in navigator))return;
      try {
        publicKey=(await Account.request('reminder/key')).publicKey;
        if(publicKey&&form.isConnected)root.querySelector('#alarm-method').textContent='브라우저 알림을 허용하면 탭을 닫아도 받을 수 있어요. 이 기기에서 로그아웃하면 푸시 알림도 꺼집니다.';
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
          if(permission!=='granted')throw Error('브라우저 알림을 허용하지 않았어요. 설정을 변경하지 않았습니다.');
          if(ticket!==renderTicket)return;
          await enablePush(next,publicKey);next.mode='push';
        }else if(old?.mode==='push')throw Error('푸시 서버에 연결한 뒤 시간을 변경해 주세요.');
        if(ticket!==renderTicket)return;
        const now=new Date();next.starts=time<=clockTime(now)?DailyWords.dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)):DailyWords.dateKey(now);
        localStorage.setItem(key,JSON.stringify(next));status.textContent=describe(next);
      }catch(error){if(form.isConnected)status.textContent=error.message||'시간을 저장하지 못했어요.';}
      finally{if(form.isConnected)lock(false);}
    };
    off.onclick=async()=>{
      if(!Account.require())return;lock(true);
      try{if(read(key)?.mode==='push')await Account.request('reminder','DELETE');if(ticket!==renderTicket)return;localStorage.removeItem(key);status.textContent='알림이 꺼져 있어요.';}
      catch(error){if(form.isConnected)status.textContent=error.message;}
      finally{if(form.isConnected)lock(false);}
    };
    if(!Account.preview)try{
      const saved=await Account.request('daily/progress?day='+encodeURIComponent(day));
      if(ticket!==renderTicket)return;learned=new Set(saved.words);updateCards(day,ticket);
    }catch(error){if(ticket===renderTicket&&dailyError.isConnected){dailyError.textContent=error.message;dailyCount.textContent='기록을 불러오지 못했어요';}}
  }
  function describe(s){return `매일 ${s.time} · ${s.zone} · ${s.mode==='push'?'브라우저 푸시':'앱을 열어 둔 동안 알림'}`;}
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
    bar.innerHTML='<strong>오늘의 단어 5개를 복습할 시간이에요</strong><p></p><a href="#daily">단어 보기 →</a><button class="secondary">닫기</button>';
    bar.querySelector('p').textContent=DailyWords.forDay(day).map(c=>c[0]).join(' · ');bar.onclick=e=>{if(e.target.closest('button,a'))bar.remove();};document.body.append(bar);
  }
  setInterval(check,15000);window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  window.addEventListener('storage',event=>{if(location.hash==='#daily'&&[previewKey,scheduleKey()].includes(event.key))page();});
  return {page,check,reset,clearAccountReminder};
})();
