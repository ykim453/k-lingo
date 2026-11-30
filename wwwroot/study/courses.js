const Lessons = (() => {
  const api = (path,body) => window.offlinePractice ? window.offlinePractice(path,body) : Account.request(path,body?'POST':'GET',body);
  const topics={
    letters:['한글 첫걸음','letters'], sounds:['달·딸·탈','sounds'], particles:['을과 를','grammar/particles'],
    songs:['동요 교실','songs'],mouth:['혀 위치 해부도','mouth'],past:['했어요','grammar/past'],time:['때','grammar/time'],
    loan:['스테이크 발음','loan'],register:['반말과 존댓말','register'],topic:['두 가지 는','grammar/topic'],
    until:['때까지는','grammar/until'],konglish:['콩글리시','loan'],liaison:['받침 이어 읽기','liaison'],
    pronouns:['나·너, 언제 생략할까?','pronouns']
  };
  const levelNotes={'초급':'기초 표현','중급':'상황과 연결','고급':'의견과 이유'};
  let catalogLevel='전체';
  function tiles(list) {
    return '<div class="course-tiles">'+list.map(c=>`<a href="#course/${encodeURIComponent(c.id)}" class="course-tile" data-level="${esc(c.level)}"><span>${esc(c.level)} · 작문 ${c.sentenceCount}문장</span><h3>${esc(c.title)}</h3>${c.titleEnglish?`<small class="course-title-en" lang="en">${esc(c.titleEnglish)}</small>`:''}<p>${esc(c.objective)}</p><div class="course-card-meta"><small>받아쓰기 ${c.items.length}문장</small>${c.notes?.length?`<small>표현 노트 ${c.notes.length}개</small>`:''}</div><b>수업 시작하기</b></a>`).join('')+'</div>';
  }
  function notes(course) {
    if(!Array.isArray(course.notes)||!course.notes.length)return '';
    return `<section class="course-notes" aria-labelledby="course-notes-title"><h2 id="course-notes-title">이 수업의 핵심 표현</h2><p class="muted">뜻과 쓰임을 먼저 살펴보고, 예문을 소리 내어 읽어 보세요.</p><div class="lesson-note-grid">${course.notes.map(note=>`<article class="lesson-note"><h3>${esc(note.title)}</h3><p>${esc(note.explanation)}</p><blockquote><p lang="ko">${esc(note.example)}</p><p lang="en">${esc(note.translation)}</p></blockquote></article>`).join('')}</div></section>`;
  }
  function home() {
    root.innerHTML=`<div class="studio-banner"><div><small>한국어 학습실</small><h1>오늘은 어떤 한국어를<br>말하고 싶나요?</h1><p>글자를 익히고, 듣고, 내 문장으로 써 보세요.</p><a href="#guide/letters" class="btn">한글 처음 배우기　→</a></div><div class="tile-art" aria-hidden="true"><b>ㄱ</b><b>ㅏ</b><strong>가</strong></div></div>
      <div class="section-title"><h2>수준별 수업</h2><a href="#courses">전체 보기 →</a></div><div id="preview-courses"><p>수업을 불러오는 중…</p></div>
      <div class="section-title"><h2>오늘의 복습</h2></div><div class="quick-links"><a href="#daily">오늘의 단어 5개 →</a><a href="#record">내 수업 기록 →</a><a href="#saved">나의 표현장 →</a></div>`;
    const host=root.querySelector('#preview-courses');
    api('course').then(list=>{if(host.isConnected)host.innerHTML=tiles(list);}).catch(e=>host.textContent=e.message);
  }
  async function page(id) {
    const expected=location.hash;
    root.innerHTML='<p class="muted">수업을 불러오는 중…</p>';
    try {
      if(!id) {
        const list=await api('course');if(location.hash!==expected)return;
        root.innerHTML='<span class="studio-label" lang="en">YOUR KOREAN CLASSROOM</span><h1>수준별 수업</h1><p>핵심 표현을 익히고, 듣고 받아쓴 뒤 내 문장으로 완성해요.<br>초급은 한 문장, 중급은 두 문장, 고급은 세 문장부터 시작하세요.</p><div class="course-filter" role="group" aria-label="수업 수준 선택">'+['전체','초급','중급','고급'].map(level=>'<button type="button" class="secondary" data-course-level="'+level+'" aria-pressed="'+(catalogLevel===level)+'">'+level+'</button>').join('')+'</div><p class="course-filter-count" id="course-filter-count" role="status"></p><div id="course-catalog"></div><div class="quick-links"><a href="#guide/letters">한글 첫걸음</a><a href="#library">영상 클래스</a><a href="#phone">한국어 통화 연습</a></div>';
        const host=root.querySelector('#course-catalog'),count=root.querySelector('#course-filter-count'),filter=root.querySelector('.course-filter');
        function paint(){
          const shown=list.filter(course=>catalogLevel==='전체'||course.level===catalogLevel);
          host.innerHTML=tiles(shown);count.textContent=(catalogLevel==='전체'?'모든 수준':catalogLevel)+' · '+shown.length+'개 수업';
          filter.querySelectorAll('[data-course-level]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.courseLevel===catalogLevel)));
        }
        filter.onclick=event=>{const button=event.target.closest('[data-course-level]');if(!button)return;catalogLevel=button.dataset.courseLevel;paint();};
        paint();
        return;
      }
      const c=await api('course/'+encodeURIComponent(id));if(location.hash!==expected)return;
      root.innerHTML=`<a class="back" href="#courses">수준별 수업으로 돌아가기</a><div class="study-intro"><small>${esc(c.level)} · ${levelNotes[c.level]}</small><h1>${esc(c.title)}</h1>${c.titleEnglish?`<p class="course-title-en" lang="en">${esc(c.titleEnglish)}</p>`:''}<p>${esc(c.objective)}</p>${c.objectiveEnglish?`<p class="course-objective-en" lang="en">${esc(c.objectiveEnglish)}</p>`:''}</div>
        ${notes(c)}
        <section class="panel guide-unit course-reference"><h2>함께 보면 좋은 참고 학습</h2><div class="topic-links">${c.topics.filter(key=>topics[key]).map(key=>`<a href="#guide/${topics[key][1]}">${topics[key][0]}</a>`).join('')}</div></section>
        <section class="panel guide-unit"><h2>듣고 받아쓰기</h2><p>${c.items.length}개 문장을 듣고 들리는 대로 써 보세요. 문장 끝 부호는 생략해도 돼요.</p><div id="dictations"></div></section>
        <section class="panel guide-unit"><h2>내 문장 ${c.sentenceCount}개 만들기</h2><div id="writing"></div></section><a class="btn" href="#record">내 수업 기록 보기</a>`;
      c.items.forEach((item,i)=>dictation(root.querySelector('#dictations'),item,i+1));
      writing(root.querySelector('#writing'),c);
    }catch(e){if(location.hash===expected)root.innerHTML=`<p class="error">${esc(e.message)}</p><a href="#courses">수업 목록으로</a>`;}
  }
  // Keep the request id for a retry of the same form data, including a lost response.
  function submission(form,task,getBody,onResult) {
    let previous='',requestId='';
    const out=form.querySelector('[role=status]');
    form.oninput=()=>{out.textContent='';};
    form.onsubmit=async event=>{
      event.preventDefault();if(!Account.require())return; const data=getBody();const signature=JSON.stringify(data);
      if(signature!==previous) { previous=signature; requestId=crypto.randomUUID(); }
      const controls=Array.from(form.querySelectorAll('textarea,button[type=submit]'));controls.forEach(el=>el.disabled=true);
      out.textContent='확인하고 있어요…';
      try {const result=await api('practice/'+task,{...data,requestId});if(form.isConnected)onResult(out,result,data);}
      catch(e){out.textContent=e.message;}
      finally{controls.forEach(el=>el.disabled=false);}
    };
  }
  function draft(input,key) {
    const storageKey='klingo.draft.v2.'+(Account.preview?'offline':Account.user?.id||'guest')+'.'+key;
    try {input.value=sessionStorage.getItem(storageKey)||'';}catch{}
    input.oninput=()=>{try{sessionStorage.setItem(storageKey,input.value);}catch{}};
  }
  function dictation(host,item,number) {
    const form=document.createElement('form');form.className='practice-form';
    form.innerHTML=`<label>문장 ${number}<textarea required maxlength="360" rows="2" placeholder="들은 문장을 입력하세요"></textarea></label>
      <div class="controls"><button type="button" class="secondary hear-prompt">▷ 문장 듣기</button><button type="submit">채점하기</button></div><div role="status"></div>`;
    host.append(form);const input=form.querySelector('textarea');draft(input,item.id);
    form.querySelector('.hear-prompt').onclick=()=>Guide.listen(item.audio);
    submission(form,'dictation',()=>({itemId:item.id,text:input.value.trim()}),(out,r,data)=>{
      const letter=s=>s===' '?'띄어쓰기':s;
      out.innerHTML=`<div class="answer-box"><strong>이번 점수 ${r.score}점</strong> · 처음 ${r.firstScore??r.score}점<p>내 답　${esc(data.text)}</p><p>정답　<b>${esc(r.reference)}</b></p>
        ${r.differences.length?r.differences.map(d=>`<p>${esc(d.kind)} · ${esc(letter(d.entered)||'∅')} → ${esc(letter(d.expected)||'∅')}</p>`).join(''):'<p>들리는 대로 정확하게 썼어요.</p>'}</div>`;
    });
  }
  function writing(host,c) {
    const form=document.createElement('form');form.className='practice-form';
    form.innerHTML=c.prompts.map((prompt,i)=>`<label>${i+1}. ${esc(prompt)}<textarea required maxlength="360" rows="2"></textarea></label>`).join('')+
      `<details><summary>예시 문장 보기</summary>${c.examples.map(s=>`<p>${esc(s)}</p>`).join('')}</details><button type="submit">문장 교정받기</button><div role="status"></div>`;
    host.append(form);const inputs=[...form.querySelectorAll('textarea')];
    inputs.forEach((input,i)=>draft(input,c.id+i));
    submission(form,'writing',()=>({lessonId:c.id,sentences:inputs.map(t=>t.value.trim())}),(out,r)=>{
      out.innerHTML=r.items.map((item,i)=>`<article class="answer-box"><small>${i+1}번 · ${esc(item.mode)}</small><p>내 문장　${esc(item.original)}</p>
        ${item.original!==item.suggested?`<p>교정문　<b>${esc(item.suggested)}</b></p>`:''}
        <p>${item.reasons.length?item.reasons.map(esc).join(' '):'검사한 범위에서 고칠 부분을 찾지 못했어요.'}</p></article>`).join('')+'<p>문장을 고친 뒤 다시 제출해 보세요.</p>';
    });
  }
  async function history() {
    root.innerHTML='<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>내 수업 기록</h1><p>받아쓰기 점수와 내가 고쳐 쓴 문장을 모아 봐요.</p></div>'+Studio.recordTabs('record')+Account.storageNote()+'<div id="recent-practice"><p>불러오는 중…</p></div>';
    const host=root.querySelector('#recent-practice');
    try {
      const [rows,list]=await Promise.all([api('practice/history'),api('course')]);if(!host.isConnected)return;
      const names=Object.fromEntries(list.map(c=>[c.id,c.title]));
      host.innerHTML=rows.length?'<p>최근 제출 20개 · 다시 쓰면 새로운 시도로 기록돼요.</p>'+rows.map(r=>{
        const date=new Date(r.createdAt).toLocaleString('ko-KR');
        const details=r.type==='dictation'?`<p>내 답　${esc(r.answer)}</p><p>정답　${esc(r.feedback.reference)}</p>`:
          r.feedback.items.map((f,i)=>`<p>${i+1}. ${esc(f.original)}${f.suggested!==f.original?' → '+esc(f.suggested):''}</p>`).join('');
        return `<article class="panel guide-unit"><small>${esc(date)} · ${esc(names[r.lessonId]||r.lessonId)}</small><h3>${r.type==='dictation'?'받아쓰기 · '+r.score+'점':'내 문장 교정'}</h3>${details}<a class="back" href="#course/${encodeURIComponent(r.lessonId)}">다시 연습하기 →</a></article>`;
      }).join(''):'<div class="panel empty">아직 제출한 수업이 없어요.<p><a class="btn" href="#courses">수업 시작하기</a></p></div>';
    }catch(e){host.textContent=e.message;}
  }
  return {home,page,history};
})();
