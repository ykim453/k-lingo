const root=document.querySelector('#app');
let lessons=[],state={saved:[],progress:[]},dbError='',current=null,selected=0,repeat=false,english=true,rate=1,video=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;
function toast(s){document.querySelector('#message').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>document.querySelector('#message').textContent='',4500)}
async function api(path,method='GET',body){return Account.request(path,method,body);}
async function loadState(){const revision=Account.version;try{const next=await api('state');if(revision===Account.version){state=next;dbError='';}}catch(e){if(revision===Account.version){state={saved:[],progress:[]};dbError=e.message;}}}
const warning=()=>dbError?`<p class="error">${esc(dbError)}</p>`:Account.storageNote();
function card(l){const done=state.progress.find(p=>p.contentId===l.id);return `<a class="card" href="#learn/${l.id}"><div class="cover c${l.id}"><em>초급 · A1</em>${l.icon}<small>문장 5개</small></div><div class="card-body"><span class="tag">일상 한국어 · ${l.topic}</span><h3>${l.title}</h3><p>${l.description}</p><div class="card-bottom"><span>${done?'✓ 학습 완료 · '+done.score+'점':'자막 · 표현 · 퀴즈'}</span><span>학습하기 ↗</span></div></div></a>`}
function stats(){return `<div class="stats"><div class="stat"><span>완료한 클래스</span><strong>${state.progress.length} <small>/ 3개</small></strong></div><div class="stat"><span>저장한 표현</span><strong>${state.saved.length} <small>문장</small></strong></div><div class="stat"><span>최근 퀴즈 평균</span><strong>${state.progress.length?Math.round(state.progress.reduce((a,p)=>a+p.score,0)/state.progress.length):0} <small>점</small></strong></div></div>`}
function home() { Lessons.home(); }
function library(){root.innerHTML=`<h1>모든 클래스</h1><div class="muted">지금 나에게 필요한 일상의 표현을 찾아보세요.</div><div class="toolbar"><input id="search" aria-label="클래스 검색" placeholder="어떤 한국어를 배우고 싶나요?"><select id="topic" aria-label="주제"><option value="">모든 주제</option>${lessons.map(l=>`<option>${l.topic}</option>`).join('')}</select></div><div id="cards" class="grid"></div>`;const filter=()=>{let q=document.querySelector('#search').value.trim();let t=document.querySelector('#topic').value;document.querySelector('#cards').innerHTML=lessons.filter(l=>(l.title+l.description).includes(q)&&(!t||l.topic===t)).map(card).join('')||'<p class="empty">검색 결과가 없어요.</p>'};document.querySelector('#search').oninput=filter;document.querySelector('#topic').onchange=filter;filter()}
function learn(id){current=lessons.find(l=>l.id===id);if(!current){root.innerHTML='<p>클래스를 찾을 수 없어요.</p>';return}selected=0;repeat=false;const l=current;root.innerHTML=`<a href="#library" class="back">← 클래스 목록</a><h1>${l.title}</h1><div class="muted">초급 A1 · ${l.topic} · 5개 문장</div>${warning()}<div class="learn-grid"><section><video id="video" controls playsinline preload="metadata" hidden><source src="${Guide.asset('videos/lesson-'+l.id+'.mp4')}" type="video/mp4"></video><div id="stage" class="stage"><span class="emoji">${l.icon}</span><strong id="spoken"></strong><small id="translation"></small><p><small>문장 연습 모드 · 실제 영상은 아직 등록되지 않았어요.</small></p></div><div id="current-caption" class="note" style="margin-top:12px"></div><div class="controls"><button id="play">▶ 문장 듣기</button><button id="repeat" class="secondary" aria-pressed="false">↻ 반복 끔</button><button id="english" class="secondary">영어 자막 숨기기</button><select id="speed" aria-label="재생 속도"><option value="0.75">0.75×</option><option value="1" selected>1× 속도</option><option value="1.25">1.25×</option></select></div><div class="note" id="note"></div><div class="tip">쉐도잉 연습<br>문장을 들어 보세요 → 잠시 멈추세요 → 소리 내어 따라 하세요.</div><div class="section-title"><span>표현을 충분히 익혔나요?</span><a class="btn" href="#quiz/${l.id}">퀴즈 풀기 →</a></div></section><section class="panel"><h2>문장으로 배우기</h2><p class="muted">문장을 누르면 해당 구간을 들어요.</p><div id="segments"></div></section></div>`;
video=document.querySelector('#video');const player=video;player.onloadedmetadata=()=>{if(player!==video)return;player.hidden=false;document.querySelector('#stage').style.display='none';player.playbackRate=rate;};
video.ontimeupdate=()=>{if(player!==video)return;const s=l.segments[selected];if(repeat&&video.currentTime>=s.end){video.currentTime=s.start;video.play().catch(()=>{})}else if(!repeat){const i=l.segments.findIndex(s=>video.currentTime>=s.start&&video.currentTime<s.end);if(i>=0&&i!==selected){selected=i;paintSegments()}}};
document.querySelector('#play').onclick=()=>playSegment();document.querySelector('#repeat').onclick=e=>{repeat=!repeat;e.target.textContent='↻ 반복 '+(repeat?'켬':'끔');e.target.setAttribute('aria-pressed',repeat);if(repeat)playSegment()};document.querySelector('#english').onclick=e=>{english=!english;e.target.textContent=english?'영어 자막 숨기기':'영어 자막 보기';paintSegments()};document.querySelector('#speed').value=rate;document.querySelector('#speed').onchange=e=>{rate=+e.target.value;video.playbackRate=rate};paintSegments()}
function paintSegments(){const s=current.segments[selected];document.querySelector('#current-caption').textContent=s.ko+(english?' / '+s.en:'');document.querySelector('#spoken').textContent=s.ko;document.querySelector('#translation').textContent=english?s.en:'';document.querySelector('#note').textContent='표현 노트 · '+s.note;document.querySelector('#segments').innerHTML=current.segments.map((s,i)=>`<div class="segment ${i===selected?'selected':''}"><button data-segment="${i}"><small>0:${String(s.start).padStart(2,'0')}</small>${s.ko}${english?`<small>${s.en}</small>`:''}</button><button class="save" data-save="${s.id}">${state.saved.includes(s.id)?'♥ 저장됨 · 삭제':'♡ 표현 저장'}</button></div>`).join('');document.querySelectorAll('[data-segment]').forEach(b=>b.onclick=()=>{selected=+b.dataset.segment;paintSegments();playSegment()});document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>toggleSave(+b.dataset.save))}
function playSegment(){if(video&&!video.hidden){video.currentTime=current.segments[selected].start;video.playbackRate=rate;video.play().catch(()=>toast('재생 버튼을 눌러주세요.'));return}if(!('speechSynthesis'in window)){toast('이 브라우저는 음성 읽기를 지원하지 않아요.');return}speechSynthesis.cancel();const text=current.segments[selected].ko;const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=rate;u.onend=()=>{if(repeat&&location.hash.startsWith('#learn/'))setTimeout(()=>{if(repeat)playSegment()},500)};u.onerror=()=>toast('한국어 음성을 사용할 수 없어요. 운영체제 음성 설정을 확인해 주세요.');speechSynthesis.speak(u)}
async function toggleSave(id){if(!Account.require())return;const expected=location.hash;try{const exists=state.saved.includes(id);await api('saved/'+id,exists?'DELETE':'POST');await loadState();if(location.hash!==expected)return;toast(exists?'표현을 삭제했어요.':'표현장에 저장했어요.');if(location.hash.startsWith('#learn'))paintSegments();else saved()}catch(e){toast(e.message)}}
function saved(){const segments=lessons.flatMap(l=>l.segments.map(s=>({...s,lesson:l}))).filter(s=>state.saved.includes(s.id));root.innerHTML=`<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>나의 표현장</h1><p>클래스에서 저장한 문장을 다시 들어 보세요.</p></div>${Studio.recordTabs('saved')}${warning()}${segments.length?segments.map(s=>`<article class="panel saved-row"><div><span class="tag">${s.lesson.title}</span><h3>${s.ko}</h3><p class="muted">${s.en}</p><p>${s.note}</p><a class="back" href="#learn/${s.lesson.id}">원래 클래스에서 듣기 →</a></div><button class="secondary" data-delete="${s.id}">삭제</button></article>`).join(''):'<div class="empty">아직 저장한 표현이 없어요.<p>클래스에서 ♡ 표현 저장을 눌러보세요.</p><a class="btn" href="#library">클래스 둘러보기</a></div>'}`;document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>toggleSave(+b.dataset.delete))}
function progressPage() {
  const done=id=>state.progress.find(p=>p.contentId===id);
  const next=lessons.find(l=>!done(l.id))||lessons[0];
  const count=lessons.filter(l=>done(l.id)).length;
  const average=state.progress.length?Math.round(state.progress.reduce((n,p)=>n+p.score,0)/state.progress.length):null;
  const metric=(label,value,unit)=>'<div><dt>'+label+'</dt><dd>'+value+' <small>'+unit+'</small></dd></div>';
  const rows=lessons.map((l,i)=>'<a class="class-line" href="#learn/'+l.id+'"><span class="class-marker" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><span><strong>'+esc(l.title)+'</strong><small>'+(done(l.id)?'학습 완료 · '+done(l.id).score+'점':'아직 퀴즈를 풀지 않았어요')+'</small></span>'+Studio.icon('next')+'</a>').join('');
  root.innerHTML='<div class="log-header"><span class="studio-label" lang="en">STUDY LOG</span><h1>나의 학습 기록</h1><p>영상 클래스에서 어디까지 배웠는지 확인해 보세요.</p></div>'+
    Studio.recordTabs('progress')+warning()+
    (next?'<section class="next-class"><div><small>'+(count===lessons.length?'다시 보는 영상 클래스':'다음 영상 클래스')+'</small><h2>'+esc(next.title)+'</h2><a class="btn" href="#learn/'+next.id+'">'+(count===lessons.length?'클래스 복습':'클래스 시작')+Studio.icon('arrow')+'</a></div>'+Studio.notebook+'</section>':'')+
    '<dl class="log-stats">'+metric('완료한 클래스',count,'/ '+lessons.length)+metric('저장한 표현',state.saved.length,'개')+metric('퀴즈 평균',average===null?'—':average,average===null?'':'점')+'</dl>'+
    '<div class="log-list-head"><h2>영상 클래스 진도</h2><span>전체 '+lessons.length+'개</span></div><div class="class-list">'+rows+'</div>';
}
function quiz(id){const l=lessons.find(l=>l.id===id);if(!l){root.innerHTML='클래스를 찾을 수 없어요.';return}root.innerHTML=`<a class="back" href="#learn/${l.id}">← 학습으로 돌아가기</a><h1>배운 표현을 확인해 볼까요?</h1><div class="muted">${l.title} · 3문제</div>${warning()}<form id="quiz">${l.questions.map((q,i)=>`<section class="quiz-question"><h3>${i+1}. ${q.text}</h3>${q.choices.map((c,j)=>`<label class="choice"><input required type="radio" name="q${i}" value="${j}">${c}</label>`).join('')}<div id="feedback-${i}"></div></section>`).join('')}<button id="submit">정답 확인하기</button></form><div id="result"></div>`;document.querySelector('#quiz').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,b=form.querySelector('#submit');b.disabled=true;try{const f=new FormData(form);const result=await api('quiz/'+id,'POST',{answers:l.questions.map((q,i)=>+f.get('q'+i))});if(!form.isConnected)return;result.results.forEach((r,i)=>document.querySelector('#feedback-'+i).innerHTML=`<div class="feedback">${r.correct?'✓ 정답이에요!':'다시 기억해 봐요. 정답: '+esc(l.questions[i].choices[r.answer])}<br>${esc(r.explanation)}</div>`);document.querySelector('#result').innerHTML=`<div class="panel" style="margin-top:24px"><h2>${result.score}점 · 학습 기록을 저장했어요!</h2><p>틀린 표현을 다시 듣고 한 번 더 도전해 보세요.</p><a class="btn" href="#progress">학습 현황 보기 →</a></div>`;await loadState();b.textContent='다시 채점하기'}catch(e){toast(e.message)}finally{b.disabled=false}}}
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
(async()=>{root.innerHTML='<p class="muted">학습실을 불러오는 중…</p>';try{await Account.refresh();lessons=await api('lessons');await loadState();appReady=true;route()}catch(e){root.innerHTML=`<h1>K-Lingo</h1><p class="error">${esc(e.message)}</p><p>앱 서버가 실행 중인지 확인한 뒤 새로고침해 주세요.</p>`}})();
