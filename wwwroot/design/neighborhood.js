/* K-Lingo's neighborhood shell; learning and storage remain in their modules. */
(() => {
  const mast=document.querySelector('.mast');
  document.querySelector('.wordmark').innerHTML='<span class="logo-stamp" aria-hidden="true">ㅎ</span><span>K-Lingo<small>YOUR KOREAN NEIGHBORHOOD</small></span>';
  document.querySelector('#app').insertAdjacentHTML('afterend',`<footer class="kl-footer"><a class="kl-footer-brand" href="#home">K-Lingo<span>조금씩, 일상이 되는 한국어.</span></a><div><a href="#guide/letters">한글 첫걸음</a><a href="#courses">수준별 수업</a><a href="#record">나의 학습 기록</a></div><small>© K-Lingo · Learn a little. Live a little more.</small></footer>`);
  const activate=Studio.activate;
  Studio.activate=key=>{activate(key);document.getElementById('app').dataset.page=key;document.body.classList.toggle('kl-home',key==='home');mast.classList.toggle('kl-mast-home',key==='home');};
  const motifs={
    letters:'<span class="kl-letter-art"><b>ㄱ</b><i>ㅏ</i><strong>가</strong></span>',
    courses:'<span class="kl-book-art"><b>한 문장</b><small>나의 이야기</small></span>',
    phone:'<span class="kl-talk-art"><b>안녕!</b><i>Hello.</i></span>',
    daily:'<span class="kl-word-art"><b>마음</b><small>maeum · heart</small><i>오늘의 작은 발견</i></span>'
  };
  const places=[['letters','한글 서가','가나다부터, 소리의 원리까지.','HANGUL LIBRARY','guide/letters'],['courses','문장 교실','한 문장이 나의 이야기가 되는 곳.','YOUR CLASSROOM','courses'],['phone','이야기 카페','듣고 따라 말하며 가까워지는 한국어.','CONVERSATION CAFÉ','phone'],['daily','단어 상점','매일 다섯 단어를 차곡차곡.','LITTLE WORD SHOP','daily']];
  const grammar=[
    ['오늘은','오늘 + 은','‘은’은 이야기의 화제를 꺼내거나 다른 것과 비교할 때 써요. ‘오늘은’은 오늘을 이야기의 중심으로 잡는 표현이에요.','As for today…','guide/grammar/topic'],
    ['한국어를','한국어 + 를','‘를’은 배우는 대상을 알려 주는 목적격 조사예요. 받침이 없는 ‘한국어’ 뒤에는 ‘를’을 붙여요.','Korean, the object of learning','guide/grammar/particles'],
    ['배워요.','배우다 + -어요','‘배우다’가 공손한 대화체 ‘배워요’로 바뀌었어요. 한국어에서는 서술어가 보통 문장 끝에 와요.','learn · polite conversational form','guide/word-order']
  ];
  Lessons.home=()=>{
    const image=window.studyMedia?.['design/korean-neighborhood.png']||'design/korean-neighborhood.png';
    const words=DailyWords.forDay(DailyWords.dateKey());
    root.innerHTML=`<section class="kl-hero" aria-labelledby="kl-home-title"><div class="kl-hero-inner"><div class="kl-hero-copy"><p class="kl-eyebrow"><span aria-hidden="true">✦</span> A LITTLE KOREAN, EVERY DAY</p><h1 id="kl-home-title">안녕,<br>나의 <em>한국어.</em></h1><p class="kl-hero-desc">낯선 글자가 익숙한 말이 되는 곳.<br>듣고, 말하고, 써 보며 나만의 한국어를 만나요.</p><div class="kl-hero-actions"><a class="btn kl-button-light" href="#courses">나에게 맞는 수업 찾기</a><a class="kl-text-light" href="#guide/letters">한글이 처음이라면</a></div><p class="kl-guest-note">${Account.user?'어서 오세요, '+esc(Account.user.displayName)+'님. 오늘의 이야기를 이어가요.':'회원가입 없이 시작하세요. 배운 기록은 이 브라우저에 남아요.'}</p></div><figure class="kl-town"><img src="${image}" width="1536" height="1024" alt="불 켜진 한글 서가와 카페, 단어 상점이 모인 작은 한국 동네 일러스트" fetchpriority="high"><figcaption><span>WELCOME TO YOUR</span><strong>Korean neighborhood</strong><span>우리 동네에 오신 걸 환영해요</span></figcaption></figure><span class="kl-hero-star" aria-hidden="true">✧</span></div><div class="kl-welcome-strip"><span>천천히 읽어도 괜찮아요.</span><span aria-hidden="true">✦</span><span>틀려도, 다시 말하면 돼요.</span><span aria-hidden="true">✦</span><span>오늘도 한 문장만큼 가까이.</span></div></section>
    <div class="kl-content"><section class="kl-places" aria-labelledby="kl-places-title"><div class="kl-section-head"><div><p class="kl-eyebrow">EXPLORE THE NEIGHBORHOOD</p><h2 id="kl-places-title">어디부터 시작할까요?</h2></div><p>처음이어도, 오랜만이어도.<br>지금 마음이 가는 곳으로.</p></div><div class="kl-place-grid">${places.map(([key,title,desc,en,path])=>`<a class="kl-place kl-place-${key}" href="#${path}"><div class="kl-place-art" aria-hidden="true">${motifs[key]}</div><div class="kl-place-copy"><span lang="en">${en}</span><h3>${title}</h3><p>${desc}</p><b>둘러보기</b></div></a>`).join('')}</div></section>
    <section class="kl-courses" aria-labelledby="kl-courses-title"><div class="kl-section-head"><div><p class="kl-eyebrow">ONE SENTENCE AT A TIME</p><h2 id="kl-courses-title">작은 문장부터, 나의 이야기까지.</h2></div><a class="kl-outline-link" href="#courses">모든 수업 보기</a></div><div class="kl-level-picks" id="kl-course-picks"><p>수업을 불러오는 중이에요.</p></div><p class="kl-catalog-note" id="kl-catalog-note"></p></section>
    <section class="kl-language" aria-labelledby="kl-language-title"><div class="kl-language-copy"><p class="kl-eyebrow">A CLOSER LOOK AT KOREAN</p><h2 id="kl-language-title">뜻을 알면,<br>문장이 보여요.</h2><p>조사 하나에도 이야기가 있어요.<br>문장 속 단어를 눌러 그 이유를 알아보세요.</p><a class="kl-outline-link" href="#guide/grammar">문법 서가 둘러보기</a></div><div class="kl-sentence-board"><p class="kl-board-caption">TODAY’S LITTLE SENTENCE</p><div class="kl-sentence-chips" role="group" aria-label="문장 조각 살펴보기">${grammar.map(([label],i)=>`<button type="button" data-grammar-piece="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}</div><p class="kl-sentence-translation" lang="en">Today, I’m learning Korean.</p><div id="kl-grammar-explanation" aria-live="polite"></div></div></section>
    <section class="kl-daily" aria-labelledby="kl-daily-title"><div class="kl-section-head"><div><p class="kl-eyebrow">FIVE LITTLE DISCOVERIES</p><h2 id="kl-daily-title">오늘, 내 것이 될 다섯 단어.</h2></div><a class="kl-outline-link" href="#daily">오늘의 단어 학습</a></div><div class="kl-daily-words">${words.map(([word,meaning,example])=>`<a href="#daily" class="kl-mini-word"><span lang="en">${esc(meaning)}</span><strong>${esc(word)}</strong><p>${esc(example)}</p></a>`).join('')}</div></section>
    <section class="kl-more" aria-label="더 깊이 배우는 한국어"><div><p class="kl-eyebrow">KEEP YOUR CURIOSITY</p><h2>궁금했던 한국어,<br>여기서 찾아보세요.</h2></div><div class="kl-reference-links">${[['liaison','글자와 소리가 다를 때','받침·연음·소리 변화'],['register','친구에게, 선생님께','반말과 존댓말'],['pronouns','‘나’와 ‘너’는 어디에?','주어 생략과 대화 맥락'],['intonation','말에도 표정이 있어요','강세·리듬·억양'],['loan','커피, 버스, 스테이크','외래어와 콩글리시'],['songs','노래로 기억하는 한국어','우리 동요 교실']].map(([id,title,desc])=>`<a href="#guide/${id}"><strong>${title}</strong><span>${desc}</span></a>`).join('')}</div></section>
    <section class="kl-closing"><span aria-hidden="true">한</span><div><p class="kl-eyebrow">YOUR STORY STARTS HERE</p><h2>오늘의 한 문장이<br>내일의 대화가 될 거예요.</h2></div><a class="btn" href="#courses">한국어 배우러 가기</a></section></div>`;
    const explain=index=>{
      const [,title,detail,en,path]=grammar[index];
      root.querySelectorAll('[data-grammar-piece]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.grammarPiece)===index));
      root.querySelector('#kl-grammar-explanation').innerHTML=`<h3>${title}</h3><p>${detail}</p><p lang="en">${en}</p><a href="#${path}">이 표현 더 배우기</a>`;
    };
    root.querySelectorAll('[data-grammar-piece]').forEach(button=>button.onclick=()=>explain(Number(button.dataset.grammarPiece)));explain(0);
    const host=root.querySelector('#kl-course-picks'),note=root.querySelector('#kl-catalog-note');
    const promise=window.offlinePractice?window.offlinePractice('course'):Account.request('course');
    promise.then(list=>{
      if(!host.isConnected)return;
      const picks=['초급','중급','고급'].map(level=>list.find(course=>course.level===level)).filter(Boolean);
      host.innerHTML=picks.map((course,i)=>`<a href="#course/${encodeURIComponent(course.id)}" class="kl-level-card kl-level-${i}"><div class="kl-level-top"><span>${esc(course.level)}</span><b>${['처음 꺼내는 한 문장','이어지는 두 문장','생각을 담은 세 문장'][i]}</b></div><h3>${esc(course.title)}</h3><p>${esc(course.objective)}</p><div class="kl-level-meta"><span>받아쓰기 ${course.items.length}개 · 작문 ${course.sentenceCount}문장</span><strong>수업 시작</strong></div></a>`).join('');
      note.textContent=`초급부터 고급까지 ${list.length}개 수업 · 듣기, 문법 설명, 작문을 한 번에 연습해요.`;
    }).catch(error=>{if(host.isConnected){host.textContent=error.message;note.innerHTML='<a href="#courses">수업 목록 다시 열기</a>';}});
  };
})();
