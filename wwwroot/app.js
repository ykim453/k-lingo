const root=document.querySelector('#app');
let lessons=[],state={saved:[],progress:[]},dbError='',current=null,selected=0,repeat=false,english=true,rate=1,video=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;
function toast(s){document.querySelector('#message').textContent=LingoUI.error(s);clearTimeout(toastTimer);toastTimer=setTimeout(()=>document.querySelector('#message').textContent='',4500)}
async function api(path,method='GET',body){return Account.request(path,method,body);}
async function loadState(){const revision=Account.version;try{const next=await api('state');if(revision===Account.version){state=next;dbError='';}}catch(e){if(revision===Account.version){state={saved:[],progress:[]};dbError=e.message;}}}
const warning=()=>dbError?`<p class="error">${esc(dbError)}</p>`:Account.storageNote();
const classEnglish = {
  1: ['Ordering at a café', 'Café', 'Learn to greet a barista and order a drink in Korean.'],
  2: ['Meeting someone for the first time', 'Introductions', 'Introduce yourself and say where you’re from.'],
  3: ['Asking for directions in the subway', 'Transport', 'Ask for help and understand directions.']
};
const classTitle = lesson => ui(lesson.title, classEnglish[lesson.id]?.[0] || lesson.title);
const classTopic = lesson => ui(lesson.topic, classEnglish[lesson.id]?.[1] || lesson.topic);
const classDescription = lesson => ui(lesson.description, classEnglish[lesson.id]?.[2] || lesson.description);
const classNotes = {
  "101": "A polite greeting you can use when you meet someone.",
  "102": "Add 주세요 after a noun to ask politely for something.",
  "103": "Use this to say you plan to drink it in the café.",
  "104": "Use this expression to ask the price.",
  "105": "A polite way to thank someone.",
  "201": "Start with this polite greeting.",
  "202": "Introduce yourself with 저는 (I), your name and 이에요 or 예요.",
  "203": "Use a place name followed by 에서 왔어요 to say where you are from.",
  "204": "Attach -고 있어요 to a verb stem to say an action is in progress.",
  "205": "Use this phrase when meeting someone for the first time.",
  "301": "Use this to get someone’s attention politely.",
  "302": "Say the place, attach 이 or 가, then ask 어디에 있어요? (Where is it?).",
  "303": "쭉 tells the listener to keep going straight ahead.",
  "304": "Use a direction followed by (으)로 가세요 when giving directions.",
  "305": "정말 means “really” and makes the thanks more emphatic."
};
const quizEnglish = {
  "1": [
    [
      "Which expression politely orders a drink?",
      "주세요 is a polite way to ask for something.",
      [
        "One cup, please.",
        "Where is it?",
        "Nice to meet you."
      ]
    ],
    [
      "What does 여기서 마실게요 mean?",
      "여기서 means at this place, the café where you are now."
    ],
    [
      "Which expression asks the price?",
      "얼마예요? is how you ask how much something costs.",
      [
        "Hello.",
        "Thank you.",
        "How much is it?"
      ]
    ]
  ],
  "2": [
    [
      "Which expression introduces your name?",
      "Say 저는 followed by your name to introduce yourself.",
      [
        "How much is it?",
        "I’m Alex.",
        "I’ll have it here."
      ]
    ],
    [
      "What does 미국에서 왔어요 mean?",
      "A place name with 에서 왔어요 tells people where you are from."
    ],
    [
      "Which expression can you use when meeting someone for the first time?",
      "반갑다 expresses that you are pleased to meet someone.",
      [
        "One cup, please.",
        "Where is it?",
        "Nice to meet you."
      ]
    ]
  ],
  "3": [
    [
      "Which expression asks where something is?",
      "어디 asks where.",
      [
        "Where is it?",
        "One cup, please.",
        "Nice to meet you."
      ]
    ],
    [
      "What does 쭉 가세요 mean?",
      "쭉 가세요 means to keep going straight."
    ],
    [
      "What does 오른쪽 mean in English?",
      "오른쪽 is right. 왼쪽 is left."
    ]
  ]
};
const expressionNote = segment => ui(segment.note, classNotes[segment.id] || segment.note);
function card(l){const done=state.progress.find(p=>p.contentId===l.id);return `<a class="card" href="#learn/${l.id}"><div class="cover c${l.id}"><em>${ui("초급 · A1", "Beginner · A1")}</em>${l.icon}<small>${ui("문장 5개", "5 sentences")}</small></div><div class="card-body"><span class="tag">${ui("일상 한국어 · ", "Everyday Korean · ")}${esc(classTopic(l))}</span><h3>${esc(classTitle(l))}</h3><p>${esc(classDescription(l))}</p><div class="card-bottom"><span>${done?ui('✓ 학습 완료 · '+done.score+'점','✓ Complete · '+done.score+' / 100'):ui("자막 · 표현 · 퀴즈", "Captions · Expressions · Quiz")}</span><span>${ui("학습하기 ↗", "Open class")}</span></div></div></a>`}
function stats(){return `<div class="stats"><div class="stat"><span>완료한 클래스</span><strong>${state.progress.length} <small>/ 3개</small></strong></div><div class="stat"><span>저장한 표현</span><strong>${state.saved.length} <small>문장</small></strong></div><div class="stat"><span>최근 퀴즈 평균</span><strong>${state.progress.length?Math.round(state.progress.reduce((a,p)=>a+p.score,0)/state.progress.length):0} <small>점</small></strong></div></div>`}
function home() { Lessons.home(); }
function library(){root.innerHTML=`<h1>${ui("모든 클래스", "Video classes")}</h1><div class="muted">${ui("지금 나에게 필요한 일상의 표현을 찾아보세요.", "Find useful expressions for everyday situations.")}</div><div class="toolbar"><input id="search" aria-label="${ui("클래스 검색", "Search classes")}" placeholder="${ui("어떤 한국어를 배우고 싶나요?", "What would you like to learn?")}"><select id="topic" aria-label="${ui("주제", "Topic")}"><option value="">${ui("모든 주제", "All topics")}</option>${lessons.map(l=>`<option value="${esc(l.topic)}">${esc(classTopic(l))}</option>`).join('')}</select></div><div id="cards" class="grid"></div>`;const filter=()=>{let q=document.querySelector('#search').value.trim();let t=document.querySelector('#topic').value;document.querySelector('#cards').innerHTML=lessons.filter(l=>[l.title,l.description,classTitle(l),classDescription(l)].some(text=>text.toLowerCase().includes(q.toLowerCase()))&&(!t||l.topic===t)).map(card).join('')||ui("<p class=\"empty\">검색 결과가 없어요.</p>", "<p>No classes found.</p>")};document.querySelector('#search').oninput=filter;document.querySelector('#topic').onchange=filter;filter()}
function learn(id){current=lessons.find(l=>l.id===id);if(!current){root.innerHTML=ui("<p>클래스를 찾을 수 없어요.</p>", "<p>Class not found.</p>");return}selected=0;repeat=false;const l=current;root.innerHTML=`<a href="#library" class="back">${ui("← 클래스 목록", "Back to classes")}</a><h1>${esc(classTitle(l))}</h1><div class="muted">${ui("초급 A1 · ", "Beginner A1 · ")}${esc(classTopic(l))}${ui(" · 5개 문장", " · 5 sentences")}</div>${warning()}<div class="learn-grid"><section><video id="video" controls playsinline preload="metadata" hidden><source src="${Guide.asset('videos/lesson-'+l.id+'.mp4')}" type="video/mp4"></video><div id="stage" class="stage"><span class="emoji">${l.icon}</span><strong id="spoken"></strong><small id="translation"></small><p><small>${ui("문장 연습 모드 · 실제 영상은 아직 등록되지 않았어요.", "Sentence practice mode")}</small></p></div><div id="current-caption" class="note" style="margin-top:12px"></div><div class="controls"><button id="play">${ui("▶ 문장 듣기", "▶ Listen")}</button><button id="repeat" class="secondary" aria-pressed="false">${ui("↻ 반복 끔", "↻ Repeat off")}</button><button id="english" class="secondary">${ui("영어 자막 숨기기", "Hide English captions")}</button><select id="speed" aria-label="${ui("재생 속도", "Playback speed")}"><option value="0.75">0.75×</option><option value="1" selected>${ui("1× 속도", "1× speed")}</option><option value="1.25">1.25×</option></select></div><div class="note" id="note"></div><div class="tip">${ui("쉐도잉 연습<br>문장을 들어 보세요 → 잠시 멈추세요 → 소리 내어 따라 하세요.", "Shadowing practice<br>Listen to the sentence, pause and repeat it aloud.")}</div><div class="section-title"><span>${ui("표현을 충분히 익혔나요?", "Ready to check what you learned?")}</span><a class="btn" href="#quiz/${l.id}">${ui("퀴즈 풀기 →", "Take the quiz")}</a></div></section><section class="panel"><h2>${ui("문장으로 배우기", "Practice sentences")}</h2><p class="muted">${ui("문장을 누르면 해당 구간을 들어요.", "Choose a sentence to listen to that part.")}</p><div id="segments"></div></section></div>`;
video=document.querySelector('#video');const player=video;player.onloadedmetadata=()=>{if(player!==video)return;player.hidden=false;document.querySelector('#stage').style.display='none';player.playbackRate=rate;};
video.ontimeupdate=()=>{if(player!==video)return;const s=l.segments[selected];if(repeat&&video.currentTime>=s.end){video.currentTime=s.start;video.play().catch(()=>{})}else if(!repeat){const i=l.segments.findIndex(s=>video.currentTime>=s.start&&video.currentTime<s.end);if(i>=0&&i!==selected){selected=i;paintSegments()}}};
document.querySelector('#play').onclick=()=>playSegment();document.querySelector('#repeat').onclick=e=>{repeat=!repeat;e.target.textContent=repeat?ui('↻ 반복 켬','↻ Repeat on'):ui('↻ 반복 끔','↻ Repeat off');e.target.setAttribute('aria-pressed',repeat);if(repeat)playSegment()};document.querySelector('#english').onclick=e=>{english=!english;e.target.textContent=english?ui("영어 자막 숨기기", "Hide English captions"):ui("영어 자막 보기", "Show English captions");paintSegments()};document.querySelector('#speed').value=rate;document.querySelector('#speed').onchange=e=>{rate=+e.target.value;video.playbackRate=rate};paintSegments()}
function paintSegments(){const s=current.segments[selected];document.querySelector('#current-caption').textContent=s.ko+(english?' / '+s.en:'');document.querySelector('#spoken').textContent=s.ko;document.querySelector('#translation').textContent=english?s.en:'';document.querySelector('#note').textContent=ui('표현 노트 · ','Expression note · ')+expressionNote(s);document.querySelector('#segments').innerHTML=current.segments.map((s,i)=>`<div class="segment ${i===selected?'selected':''}"><button data-segment="${i}"><small>0:${String(s.start).padStart(2,'0')}</small>${s.ko}${english?`<small>${s.en}</small>`:''}</button><button class="save" data-save="${s.id}">${state.saved.includes(s.id)?ui("♥ 저장됨 · 삭제", "♥ Saved · Remove"):ui("♡ 표현 저장", "♡ Save phrase")}</button></div>`).join('');document.querySelectorAll('[data-segment]').forEach(b=>b.onclick=()=>{selected=+b.dataset.segment;paintSegments();playSegment()});document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>toggleSave(+b.dataset.save))}
function playSegment(){if(video&&!video.hidden){video.currentTime=current.segments[selected].start;video.playbackRate=rate;video.play().catch(()=>toast(ui("재생 버튼을 눌러주세요.", "Press Play to listen.")));return}if(!('speechSynthesis'in window)){toast(ui("이 브라우저는 음성 읽기를 지원하지 않아요.", "This browser does not support speech playback."));return}speechSynthesis.cancel();const text=current.segments[selected].ko;const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=rate;u.onend=()=>{if(repeat&&location.hash.startsWith('#learn/'))setTimeout(()=>{if(repeat)playSegment()},500)};u.onerror=()=>toast(ui("한국어 음성을 사용할 수 없어요. 운영체제 음성 설정을 확인해 주세요.", "Korean voice playback is unavailable. Check your device’s voice settings."));speechSynthesis.speak(u)}
async function toggleSave(id){if(!Account.require())return;const expected=location.hash;try{const exists=state.saved.includes(id);await api('saved/'+id,exists?'DELETE':'POST');await loadState();if(location.hash!==expected)return;toast(exists?ui("표현을 삭제했어요.", "Phrase removed."):ui("표현장에 저장했어요.", "Phrase saved."));if(location.hash.startsWith('#learn'))paintSegments();else saved()}catch(e){toast(e.message)}}
function saved(){const segments=lessons.flatMap(l=>l.segments.map(s=>({...s,lesson:l}))).filter(s=>state.saved.includes(s.id));root.innerHTML=`<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>${ui("나의 표현장", "Saved phrases")}</h1><p>${ui("클래스에서 저장한 문장을 다시 들어 보세요.", "Listen again to phrases you saved from class.")}</p></div>${Studio.recordTabs('saved')}${warning()}${segments.length?segments.map(s=>`<article class="panel saved-row"><div><span class="tag">${esc(classTitle(s.lesson))}</span><h3>${s.ko}</h3><p class="muted">${s.en}</p><p>${expressionNote(s)}</p><a class="back" href="#learn/${s.lesson.id}">${ui("원래 클래스에서 듣기 →", "Listen in the original class")}</a></div><button class="secondary" data-delete="${s.id}">${ui("삭제", "Remove")}</button></article>`).join(''):ui("<div class=\"empty\">아직 저장한 표현이 없어요.<p>클래스에서 ♡ 표현 저장을 눌러보세요.</p><a class=\"btn\" href=\"#library\">클래스 둘러보기</a></div>", "<div class=\"empty\">No saved phrases yet.<p>Choose ♡ Save phrase in a video class.</p><a class=\"btn\" href=\"#library\">Browse classes</a></div>")}`;document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>toggleSave(+b.dataset.delete))}
function progressPage() {
  const done=id=>state.progress.find(p=>p.contentId===id);
  const next=lessons.find(l=>!done(l.id))||lessons[0];
  const count=lessons.filter(l=>done(l.id)).length;
  const average=state.progress.length?Math.round(state.progress.reduce((n,p)=>n+p.score,0)/state.progress.length):null;
  const metric=(label,value,unit)=>'<div><dt>'+label+'</dt><dd>'+value+' <small>'+unit+'</small></dd></div>';
  const rows=lessons.map((l,i)=>'<a class="class-line" href="#learn/'+l.id+'"><span class="class-marker" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><span><strong>'+esc(classTitle(l))+'</strong><small>'+(done(l.id)?'학습 완료 · '+done(l.id).score+'점':ui("아직 퀴즈를 풀지 않았어요", "Quiz pending"))+'</small></span>'+Studio.icon('next')+'</a>').join('');
  root.innerHTML='<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>'+ui('나의 학습 기록','Class progress')+'</h1><p>'+ui('영상 클래스에서 어디까지 배웠는지 확인해 보세요.','See how far you’ve come in your video classes.')+'</p></div>'+
    Studio.recordTabs('progress')+warning()+
    (next?'<section class="next-class"><div><small>'+(count===lessons.length?ui("다시 보는 영상 클래스", "Review a video class"):ui("다음 영상 클래스", "Next video class"))+'</small><h2>'+esc(classTitle(next))+'</h2><a class="btn" href="#learn/'+next.id+'">'+(count===lessons.length?ui("클래스 복습", "Review class"):ui("클래스 시작", "Start class"))+Studio.icon('arrow')+'</a></div>'+Studio.notebook+'</section>':'')+
    '<dl class="log-stats">'+metric(ui("완료한 클래스", "Completed classes"),count,'/ '+lessons.length)+metric(ui("저장한 표현", "Saved phrases"),state.saved.length,'개')+metric(ui("퀴즈 평균", "Quiz average"),average===null?'—':average,average===null?'':'점')+'</dl>'+
    '<div class="log-list-head"><h2>'+ui('영상 클래스 진도','Video classes')+'</h2><span>'+ui('전체 '+lessons.length+'개',lessons.length+' classes')+'</span></div><div class="class-list">'+rows+'</div>';
}
function quiz(id){const l=lessons.find(l=>l.id===id);if(!l){root.innerHTML=ui('클래스를 찾을 수 없어요.','Class not found.');return}root.innerHTML=`<a class="back" href="#learn/${l.id}">${ui("← 학습으로 돌아가기", "Back to class")}</a><h1>${ui("배운 표현을 확인해 볼까요?", "Check what you learned")}</h1><div class="muted">${esc(classTitle(l))}${ui(" · 3문제", " · 3 questions")}</div>${warning()}<form id="quiz">${l.questions.map((q,i)=>`<section class="quiz-question"><h3>${i+1}. ${ui(q.text,quizEnglish[id]?.[i]?.[0]||q.text)}</h3>${q.choices.map((c,j)=>`<label class="choice"><input required type="radio" name="q${i}" value="${j}">${esc(c)}${LingoUI.en&&quizEnglish[id]?.[i]?.[2]?.[j]?` <small lang="en">(${esc(quizEnglish[id][i][2][j])})</small>`:""}</label>`).join('')}<div id="feedback-${i}"></div></section>`).join('')}<button id="submit">${ui("정답 확인하기", "Check answers")}</button></form><div id="result"></div>`;document.querySelector('#quiz').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,b=form.querySelector('#submit');b.disabled=true;try{const f=new FormData(form);const result=await api('quiz/'+id,'POST',{answers:l.questions.map((q,i)=>+f.get('q'+i))});if(!form.isConnected)return;result.results.forEach((r,i)=>document.querySelector('#feedback-'+i).innerHTML=`<div class="feedback">${r.correct?ui("✓ 정답이에요!", "✓ Correct!"):ui("다시 기억해 봐요. 정답: ", "Try again. Answer: ")+esc(l.questions[i].choices[r.answer])}<br>${esc(ui(r.explanation,quizEnglish[id]?.[i]?.[1]||r.explanation))}</div>`);document.querySelector('#result').innerHTML=`<div class="panel" style="margin-top:24px"><h2>${ui(result.score+'점 · 학습 기록을 저장했어요!',result.score+' / 100 · Study progress saved')}</h2><p>${ui("틀린 표현을 다시 듣고 한 번 더 도전해 보세요.", "Listen again to the expressions you missed, then retry.")}</p><a class="btn" href="#progress">${ui("학습 현황 보기 →", "View progress")}</a></div>`;await loadState();b.textContent=ui("다시 채점하기", "Check again")}catch(e){toast(e.message)}finally{b.disabled=false}}}
function route() {
  KoreanCorrection.stopDictation();
  PhonePractice.close();
  Guide.stop();
  repeat = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (video) { video.pause(); video = null; }
  const [page, id, detail] = (Account.routeHash().slice(1) || 'home').split('/');
  if(['record','saved','progress','quiz'].includes(page)&&!Account.require())return;
  const menu = ['learn', 'quiz'].includes(page) ? 'library' : page==='course'?'courses':page;
  Studio.activate(menu);
  if (Account.routes.includes(page)) Account.page(page);
  else if (page === 'courses' || page === 'course') Lessons.page(id);
  else if (page === 'guide') Guide.page(id,detail);
  else if (page === 'record') Lessons.history();
  else if (page === 'daily') Vocabulary.page();
  else if (page === 'watch') watchPage();
  else if (page === 'correct') KoreanCorrection.page();
  else if (page === 'phone') PhonePractice.open();
  else if (page === 'library') library();
  else if (page === 'learn') learn(+id);
  else if (page === 'saved') saved();
  else if (page === 'progress') progressPage();
  else if (page === 'quiz') quiz(+id);
  else home();
  window.scrollTo(0, 0);
}
let appReady=false;
window.addEventListener('storage',async event=>{
  if(event.key!==GuestStudy.key||!Account.local||!appReady||Account.changing)return;
  const revision=Account.version;await loadState();
  if(revision===Account.version&&['#home','#saved','#progress','#record','#daily'].includes(location.hash||'#home'))route();
});
window.addEventListener('hashchange',()=>{if(appReady)route();});
document.addEventListener('klingo:account-changed',async()=>{
  state={saved:[],progress:[]};dbError='';Vocabulary.reset();
  if(!appReady)return;
  root.replaceChildren();Guide.stop();PhonePractice.close();KoreanCorrection.stopDictation();
  if(video){video.pause();video=null;}repeat=false;
  if(Account.changing)return;
  const revision=Account.version;await loadState();if(revision===Account.version)route();
});
(async()=>{root.innerHTML='<p class="muted">'+ui('학습실을 불러오는 중…','Loading K-Lingo…')+'</p>';try{await Account.refresh();lessons=await api('lessons');await loadState();appReady=true;route()}catch(e){root.innerHTML=`<h1>K-Lingo</h1><p class="error">${esc(e.message)}</p><p>${ui('앱 서버가 실행 중인지 확인한 뒤 새로고침해 주세요.','Check that the app server is running, then refresh.')}</p>`}})();
