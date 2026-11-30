/* Manus visual design, integrated with K-Lingo's existing routes and live data.
   Account, media, practice submission and storage remain owned by their modules. */
(() => {
  const groups = [
    ['LEARN', [['home','학습 홈'],['courses','수준별 수업'],['library','영상 클래스'],['saved','나의 표현장'],['record','학습 기록']]],
    ['EXPLORE', [['guide','한글과 발음','guide/letters'],['phone','통화 연습'],['correct','문장 교정'],['daily','오늘의 단어'],['watch','넷플릭스 학습']]]
  ];
  const sidebar = document.createElement('aside');
  sidebar.className = 'design-sidebar';
  sidebar.setAttribute('aria-label','K-Lingo 학습 메뉴');
  sidebar.innerHTML = '<a class="wordmark" href="#home" aria-label="K-Lingo 학습 홈"><span class="logo-stamp" aria-hidden="true">ㅎ</span>K-Lingo<span class="design-brand-dot">.</span></a><p class="design-sidebar-intro">일상에서 만나는 한국어</p>' +
    groups.map(([title, links]) => '<nav class="design-nav" aria-label="'+(title==='LEARN'?'학습':'더 연습하기')+'"><p class="design-kicker">'+title+'</p>'+links.map(([key,label,path]) => '<a href="#'+(path||key)+'" data-design-section="'+key+'">'+Studio.icon(key)+'<span>'+label+'</span>'+(title==='EXPLORE'?'<span class="design-nav-arrow" aria-hidden="true">↗</span>':'')+'</a>').join('')+'</nav>').join('') +
    '<div class="design-sidebar-foot"><span aria-hidden="true">✳</span><p>조금씩, 매일의 한국어.<br><small>한 장면에서 시작해 보세요.</small></p></div>';
  document.querySelector('.mast').before(sidebar);
  document.querySelector('.mast-inner').insertAdjacentHTML('afterbegin','<span class="design-top-context"><i aria-hidden="true"></i>나의 한국어 학습 공간</span>');
  document.querySelector('#app').insertAdjacentHTML('afterend','<footer class="design-footer"><span>© K-Lingo · 하루 한 장면의 한국어</span><a href="#guide/letters">조금씩, 매일 배워요 ↗</a></footer>');

  const activate = Studio.activate;
  Studio.activate = key => {
    activate(key);
    document.getElementById('app').dataset.page = key;
    const parent = key==='progress' ? 'record' : key;
    sidebar.querySelectorAll('[data-design-section]').forEach(link => {
      if(link.dataset.designSection===parent) link.setAttribute('aria-current',key===parent?'page':'location');
      else link.removeAttribute('aria-current');
    });
  };

  // Retain the existing home loader and course cards; decorate with real lesson data.
  const home = Lessons.home;
  Lessons.home = () => {
    home();
    const next = lessons.find(lesson => !state.progress.some(p => p.contentId===lesson.id)) || lessons[0];
    const completed = next && state.progress.some(p => p.contentId===next.id);
    const href = next ? '#learn/'+next.id : '#courses';
    const scene = window.studyMedia?.['design/cafe-scene.png'] || 'design/cafe-scene.png';
    root.querySelector('.studio-banner').outerHTML = `
      <section class="design-hero" aria-labelledby="design-home-title">
        <div class="design-hero-copy"><p class="design-eyebrow"><span></span>EVERYDAY KOREAN, ONE SCENE AT A TIME</p>
          <h1 id="design-home-title">하루 한 장면,<br>한국어가 가까워져요<span>.</span></h1>
          <p>익숙한 일상의 장면을 듣고, 따라 말하고,<br>나만의 문장으로 만들어 보세요.</p>
          <a class="btn design-primary" href="${href}">${completed?'다시 학습하기':'오늘의 학습 시작'} ${Studio.icon('arrow')}</a>
          <p class="design-footnote">${Account.user?'나의 계정에 기록하며, 조금씩 매일 배워요.':'로그인 없이 바로 시작 · 기록은 이 브라우저에 저장돼요.'}</p>
        </div>
        <figure class="design-scene"><div class="design-scene-label"><span>SCENE 01</span><span>AT THE CAFÉ</span></div>
          <img src="${scene}" width="1536" height="1024" alt="따뜻한 햇살이 들어오는 한국의 동네 카페" fetchpriority="high">
          <figcaption><strong>커피 한 잔, 한국어 한 문장.</strong><span>일상에서 시작하는 한국어</span></figcaption>
        </figure>
      </section>
      <section class="design-next" aria-labelledby="design-next-title"><div class="design-section-heading"><div><p class="design-kicker">YOUR NEXT SCENE</p><h2 id="design-next-title">${completed?'한 번 더, 자연스럽게':'오늘 배워볼 장면'}</h2></div><a href="#library">영상 클래스 전체 보기 ↗</a></div>
        <a class="design-lesson-feature" href="${href}"><span class="design-lesson-number">${next?String(next.id).padStart(2,'0'):'01'}<small>SCENE</small></span><span class="design-lesson-info"><span class="design-tag">초급 A1</span><h3>${esc(next?.title||'수준별 한국어 수업')}</h3><p>${esc(next?.description||'내 수준에 맞는 수업부터 시작해 보세요.')}</p></span><span class="design-feature-action">${completed?'복습하기':'학습하기'} ${Studio.icon('arrow')}</span></a>
      </section>`;
    root.querySelector('#preview-courses').previousElementSibling.classList.add('design-course-heading');
    const words = DailyWords.forDay(DailyWords.dateKey());
    root.insertAdjacentHTML('beforeend',`
      <section class="design-steps" aria-label="한국어 학습 순서"><p class="design-kicker">MAKE IT YOUR KOREAN</p><h2>듣고, 말하고, 나의 문장으로.</h2><div class="design-step-grid">
        <a href="#library"><span>01</span><div><h3>장면 속에서 듣기</h3><p>이중 자막과 구간 반복으로<br>한 문장을 천천히 익혀요.</p></div>${Studio.icon('next')}</a>
        <a href="#phone"><span>02</span><div><h3>소리 내어 말하기</h3><p>통화 속 질문에 답하며<br>실제로 쓸 표현을 연습해요.</p></div>${Studio.icon('next')}</a>
        <a href="#courses"><span>03</span><div><h3>내 문장으로 쓰기</h3><p>받아쓰기와 문장 교정으로<br>배운 표현을 내 것으로 만들어요.</p></div>${Studio.icon('next')}</a>
      </div></section>
      <div class="design-home-bottom"><section><div class="design-section-heading"><div><p class="design-kicker">FIVE WORDS A DAY</p><h2>오늘의 단어 다섯</h2></div><a href="#daily">학습하기 ↗</a></div><ul class="design-word-list">${words.map(([word,meaning])=>'<li><strong>'+esc(word)+'</strong><span lang="en">'+esc(meaning)+'</span></li>').join('')}</ul></section>
      <section class="design-basics"><span aria-hidden="true">가 나 다</span><p class="design-kicker">START WITH HANGUL</p><h2>처음이어도 괜찮아요.</h2><p>글자의 소리부터 차근차근.<br>한글과 발음을 함께 배워요.</p><a href="#guide/letters">한글 첫걸음 ${Studio.icon('arrow')}</a></section></div>`);
  };
})();
