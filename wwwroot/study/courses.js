const Lessons = (() => {
  const api = (path,body) => window.offlinePractice ? window.offlinePractice(path,body) : Account.request(path,body?'POST':'GET',body);
  const englishNotes = {
    "basic-cafe": ["Use 주세요 to ask for something politely.","한 잔 means one cup or glass.","Attach 에 to the place you are going."],
    "basic-introductions": ["Use 저 for a polite “I” and 는 to mark the topic.","Use 이에요 after a consonant and 예요 after a vowel.","Use 을 or 를 to mark the object."],
    "basic-directions": ["Use 어디에 있어요? to ask where something is.","Use 옆, 앞 and 뒤 to mean beside, in front of and behind.","이/가 marks a subject. 은/는 sets a topic or contrast."],
    "basic-shopping": ["이거 means this one. 그거 and 저거 mean that one, depending on distance or context.","세 개 means three items.","필요 없어요 means you do not need something."],
    "hotel-booking": ["했어요 is a past form of 하다.","Use -(으)ㄹ 거예요 to talk about plans or predictions.","때까지 marks a time you are waiting or continuing until."],
    "intermediate-weekend": ["가요 becomes 갔어요 in the past. 봐요 becomes 봤어요.","Add -고 to connect actions.","Use -지만 to add a contrasting idea."],
    "intermediate-restaurant": ["Use -아/어 보다 to talk about trying something.","Ask with -아/어도 돼요? to request permission.","따로 means separately."],
    "intermediate-appointments": ["에 can mark a time. 에서 can mark the place of an action.","-기 전에 means before doing something. -(으)ㄴ 후에 means after doing something.","-기로 했어요 expresses a decision or agreement."],
    "change-plans": ["-고 싶습니다 expresses a wish in formal speech.","Use -(으)실 수 있을까요? for a polite request.","때까지는 marks an endpoint and can add contrast."],
    "advanced-opinions": ["Use -다고 생각해요 to say what you think.","-기 때문이에요 explains a reason.","은/는 and -지만 can bring out a contrast."],
    "advanced-service": ["Use -(으)ㄴ before a noun to describe it with a past action.","Use -(으)ㄴ데 or -는데 to introduce background context.","-아/어 주시면 감사하겠습니다 is a formal way to ask for help."],
    "advanced-story": ["-았/었을 때 describes when something happened in the past.","-다 보니 introduces a result you noticed after continuing an activity.","-아/어지다 describes a change of state."]
  };
  const topics={
    letters:['한글 첫걸음','letters'], sounds:['달·딸·탈','sounds'], particles:['을과 를','grammar/particles'],
    songs:['동요 교실','songs'],mouth:['혀 위치 해부도','mouth'],past:['했어요','grammar/past'],time:['때','grammar/time'],
    loan:['스테이크 발음','loan'],register:['반말과 존댓말','register'],topic:['두 가지 는','grammar/topic'],
    until:['때까지는','grammar/until'],konglish:['콩글리시','loan'],liaison:['받침 이어 읽기','liaison'],
    pronouns:['나·너, 언제 생략할까?','pronouns']
  };
  const levelNotes={'초급':ui('기초 표현','Essential expressions'),'중급':ui('상황과 연결','Connecting ideas'),'고급':ui('의견과 이유','Opinions and reasons')};
  let catalogLevel='전체';
  function tiles(list) {
    return '<div class="course-tiles">'+list.map(c=>`<a href="#course/${encodeURIComponent(c.id)}" class="course-tile" data-level="${esc(c.level)}"><span>${esc(LingoUI.level(c.level))} · ${ui('작문 '+c.sentenceCount+'문장', c.sentenceCount+(c.sentenceCount===1?' sentence':' sentences'))}</span><h3>${esc(ui(c.title,c.titleEnglish||c.title))}</h3>${!LingoUI.en&&c.titleEnglish?`<small class="course-title-en" lang="en">${esc(c.titleEnglish)}</small>`:''}<p>${esc(ui(c.objective,c.objectiveEnglish||c.objective))}</p><div class="course-card-meta"><small>${ui('받아쓰기 '+c.items.length+'문장',c.items.length+' dictation prompts')}</small>${c.notes?.length?`<small>${ui('표현 노트 '+c.notes.length+'개',c.notes.length+' expression notes')}</small>`:''}</div><b>${ui('수업 시작하기','Start lesson')}</b></a>`).join('')+'</div>';
  }
  function notes(course) {
    if(!Array.isArray(course.notes)||!course.notes.length)return '';
    return `<section class="course-notes" aria-labelledby="course-notes-title"><h2 id="course-notes-title">${ui("이 수업의 핵심 표현", "Key expressions")}</h2><p class="muted">${ui("뜻과 쓰임을 먼저 살펴보고, 예문을 소리 내어 읽어 보세요.", "Read how each expression works, then say the Korean example aloud.")}</p><div class="lesson-note-grid">${course.notes.map((note,index)=>`<article class="lesson-note"><h3 lang="ko">${esc(LingoUI.en?note.title.split(':')[0]:note.title)}</h3><p>${esc(ui(note.explanation,englishNotes[course.id]?.[index]||note.translation))}</p><blockquote><p lang="ko">${esc(note.example)}</p><p lang="en">${esc(note.translation)}</p></blockquote></article>`).join('')}</div></section>`;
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
    root.innerHTML='<p class="muted">'+ ui("수업을 불러오는 중…", "Loading lessons…") +'</p>';
    try {
      if(!id) {
        const list=await api('course');if(location.hash!==expected)return;
        root.innerHTML='<span class="studio-label" lang="en">YOUR KOREAN CLASSROOM</span><h1>'+ ui("수준별 수업", "Lessons by level") +'</h1><p>'+ ui("핵심 표현을 익히고, 듣고 받아쓴 뒤 내 문장으로 완성해요.<br>초급은 한 문장, 중급은 두 문장, 고급은 세 문장부터 시작하세요.", "Study key expressions, try dictation and write your own sentences. Begin with one sentence at beginner level, two at intermediate or three at advanced.") +'</p><div class="course-filter" role="group" aria-label="'+ ui("수업 수준 선택", "Choose a lesson level") +'">'+['전체','초급','중급','고급'].map(level=>'<button type="button" class="secondary" data-course-level="'+level+'" aria-pressed="'+(catalogLevel===level)+'">'+LingoUI.level(level)+'</button>').join('')+'</div><p class="course-filter-count" id="course-filter-count" role="status"></p><div id="course-catalog"></div><div class="quick-links"><a href="#guide/letters">'+ ui("한글 첫걸음", "Hangul basics") +'</a><a href="#library">'+ ui("영상 클래스", "Video classes") +'</a><a href="#phone">'+ ui("한국어 통화 연습", "Call practice") +'</a></div>';
        const host=root.querySelector('#course-catalog'),count=root.querySelector('#course-filter-count'),filter=root.querySelector('.course-filter');
        function paint(){
          const shown=list.filter(course=>catalogLevel==='전체'||course.level===catalogLevel);
          host.innerHTML=tiles(shown);count.textContent=LingoUI.en?LingoUI.level(catalogLevel)+' · '+shown.length+' lessons':(catalogLevel==='전체'?'모든 수준':catalogLevel)+' · '+shown.length+'개 수업';
          filter.querySelectorAll('[data-course-level]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.courseLevel===catalogLevel)));
        }
        filter.onclick=event=>{const button=event.target.closest('[data-course-level]');if(!button)return;catalogLevel=button.dataset.courseLevel;paint();};
        paint();
        return;
      }
      const c=await api('course/'+encodeURIComponent(id));if(location.hash!==expected)return;
      root.innerHTML=`<a class="back" href="#courses">${ui("수준별 수업으로 돌아가기", "Back to lessons")}</a><div class="study-intro"><small>${esc(LingoUI.level(c.level))}${levelNotes[c.level]?' · '+levelNotes[c.level]:''}</small><h1>${esc(ui(c.title,c.titleEnglish||c.title))}</h1>${!LingoUI.en&&c.titleEnglish?`<p class="course-title-en" lang="en">${esc(c.titleEnglish)}</p>`:''}<p>${esc(ui(c.objective,c.objectiveEnglish||c.objective))}</p>${!LingoUI.en&&c.objectiveEnglish?`<p class="course-objective-en" lang="en">${esc(c.objectiveEnglish)}</p>`:''}</div>
        ${notes(c)}
        <section class="panel guide-unit course-reference"><h2>${ui("함께 보면 좋은 참고 학습", "Related guide topics")}</h2><div class="topic-links">${c.topics.filter(key=>topics[key]).map(key=>`<a href="#guide/${topics[key][1]}">${ui(topics[key][0],EnglishGuide.labels[topics[key][1].split('/')[0]])}</a>`).join('')}</div></section>
        <section class="panel guide-unit"><h2>${ui("듣고 받아쓰기", "Dictation")}</h2><p>${ui(c.items.length+'개 문장을 듣고 들리는 대로 써 보세요. 문장 끝 부호는 생략해도 돼요.', 'Listen to each sentence and type it in Korean. End punctuation is optional.')}</p><div id="dictations"></div></section>
        <section class="panel guide-unit"><h2>${ui('내 문장 '+c.sentenceCount+'개 만들기','Write '+c.sentenceCount+(c.sentenceCount===1?' sentence':' sentences'))}</h2><div id="writing"></div></section><a class="btn" href="#record">${ui("내 수업 기록 보기", "View study history")}</a>`;
      c.items.forEach((item,i)=>dictation(root.querySelector('#dictations'),item,i+1));
      writing(root.querySelector('#writing'),c);
    }catch(e){if(location.hash===expected)root.innerHTML=`<p class="error">${esc(LingoUI.error(e,'Could not load the lesson. Please try again.'))}</p><a href="#courses">${ui("수업 목록으로", "Back to lessons")}</a>`;}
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
      out.textContent=ui("확인하고 있어요…", "Checking your answer…");
      try {const result=await api('practice/'+task,{...data,requestId});if(form.isConnected)onResult(out,result,data);}
      catch(e){out.textContent=LingoUI.error(e,'Could not check your answer. Please try again.');}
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
    form.innerHTML=`<label>${ui('문장 '+number,'Sentence '+number)}<textarea required maxlength="360" rows="2" placeholder="${ui('들은 문장을 입력하세요','Type what you hear in Korean')}"></textarea></label>
      <div class="controls"><button type="button" class="secondary hear-prompt">${ui("▷ 문장 듣기", "▷ Listen to the sentence")}</button><button type="submit">${ui("채점하기", "Check answer")}</button></div><div role="status"></div>`;
    host.append(form);const input=form.querySelector('textarea');draft(input,item.id);LingoUI.required(input,'들은 문장을 입력해 주세요.','Type the sentence you heard.');
    form.querySelector('.hear-prompt').onclick=()=>Guide.listen(item.audio);
    submission(form,'dictation',()=>({itemId:item.id,text:input.value.trim()}),(out,r,data)=>{
      const letter=s=>s===' '?ui("띄어쓰기", "space"):s;
      out.innerHTML=`<div class="answer-box"><strong>${ui('이번 점수 '+r.score+'점','Score: '+r.score+' / 100')}</strong> · ${ui('처음 '+(r.firstScore??r.score)+'점','First try: '+(r.firstScore??r.score))}<p>${ui("내 답　", "Your answer: ")}${esc(data.text)}</p><p>${ui("정답　", "Answer: ")}<b>${esc(r.reference)}</b></p>
        ${r.differences.length?r.differences.map(d=>`<p>${esc(ui(d.kind, 'Compare'))} · ${esc(letter(d.entered)||'∅')} → ${esc(letter(d.expected)||'∅')}</p>`).join(''):'<p>'+ui('들리는 대로 정확하게 썼어요.','You wrote exactly what you heard.')+'</p>'}</div>`;
    });
  }
  function writing(host,c) {
    const form=document.createElement('form');form.className='practice-form';
    form.innerHTML=c.prompts.map((prompt,i)=>`<label>${i+1}. ${esc(LingoUI.en?(prompt.match(/\(([^()]*)\)\s*$/)?.[1]||prompt):prompt)}<textarea required maxlength="360" rows="2"></textarea></label>`).join('')+
      `<details><summary>${ui("예시 문장 보기", "Show example sentences")}</summary>${c.examples.map(s=>`<p>${esc(s)}</p>`).join('')}</details><button type="submit">${ui("문장 교정받기", "Check my sentences")}</button><div role="status"></div>`;
    host.append(form);const inputs=[...form.querySelectorAll('textarea')];
    inputs.forEach((input,i)=>{
      draft(input,c.id+i);
      LingoUI.required(input,'교정할 한국어 문장을 입력해 주세요.','Enter a Korean sentence to check.');
    });
    submission(form,'writing',()=>({lessonId:c.id,sentences:inputs.map(t=>t.value.trim()),language:ui('ko','en')}),(out,r)=>{
      out.innerHTML=r.items.map((item,i)=>`<article class="answer-box"><small>${ui((i+1)+'번','Sentence '+(i+1))} · ${esc(KoreanCorrection.modeLabel(item.mode))}</small><p>${ui("내 문장　", "Your sentence: ")}${esc(item.original)}</p>
        ${item.original!==item.suggested?`<p>${ui("교정문　", "Suggested correction: ")}<b>${esc(item.suggested)}</b></p>`:''}
        <p>${item.reasons.length?item.reasons.map(reason=>esc(KoreanCorrection.explain(reason))).join(' '):ui("검사한 범위에서 고칠 부분을 찾지 못했어요.", "No corrections found by this check.")}</p></article>`).join('')+'<p>'+ui('문장을 고친 뒤 다시 제출해 보세요.','Try again after revising your sentences.')+'</p>';
    });
  }
  async function history() {
    root.innerHTML='<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>'+ ui("내 수업 기록", "Study history") +'</h1><p>'+ ui("받아쓰기 점수와 내가 고쳐 쓴 문장을 모아 봐요.", "Review your dictation scores and sentence corrections.") +'</p></div>'+Studio.recordTabs('record')+Account.storageNote()+'<div id="recent-practice"><p>'+ ui("불러오는 중…", "Loading…") +'</p></div>';
    const host=root.querySelector('#recent-practice');
    try {
      const [rows,list]=await Promise.all([api('practice/history'),api('course')]);if(!host.isConnected)return;
      const names=Object.fromEntries(list.map(c=>[c.id,ui(c.title,c.titleEnglish||c.title)]));
      host.innerHTML=rows.length?'<p>'+ ui("최근 제출 20개 · 다시 쓰면 새로운 시도로 기록돼요.", "Your 20 most recent submissions. Retries are saved as new attempts.") +'</p>'+rows.map(r=>{
        const date=new Date(r.createdAt).toLocaleString(LingoUI.locale);
        const details=r.type==='dictation'?`<p>${ui("내 답　", "Your answer: ")}${esc(r.answer)}</p><p>${ui("정답　", "Answer: ")}${esc(r.feedback.reference)}</p>`:
          r.feedback.items.map((f,i)=>`<p>${i+1}. ${esc(f.original)}${f.suggested!==f.original?' → '+esc(f.suggested):''}</p>`).join('');
        return `<article class="panel guide-unit"><small>${esc(date)} · ${esc(names[r.lessonId]||r.lessonId)}</small><h3>${r.type==='dictation'?ui('받아쓰기 · '+r.score+'점','Dictation · '+r.score+' / 100'):ui('내 문장 교정','Sentence correction')}</h3>${details}<a class="back" href="#course/${encodeURIComponent(r.lessonId)}">${ui("다시 연습하기 →", "Practice again")}</a></article>`;
      }).join(''):'<div class="panel empty">'+ ui("아직 제출한 수업이 없어요.", "You haven’t submitted any practice yet.") +'<p><a class="btn" href="#courses">'+ ui("수업 시작하기", "Start a lesson") +'</a></p></div>';
    }catch(e){host.textContent=e.message;}
  }
  return {home,page,history};
})();
