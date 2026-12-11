const Studio = (() => {
  const paths = {
    home:'M3 10 12 3l9 7v10h-6v-7H9v7H3z',
    courses:'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1z M12 6v13',
    guide:'M4 4h16v16H4z M7 8h6m-3 0v7m4-4h3',
    daily:'M5 3h14v18l-7-4-7 4z M9 8h6',
    record:'M4 20V4m0 16h16 M8 16v-4m5 4V7m5 9v-6',
    library:'M3 5h18v14H3z M10 9l5 3-5 3z',
    phone:'M7 3 4 5c0 7 8 15 15 15l2-4-5-2-2 2c-3-2-5-4-6-6l2-2z',
    correct:'M4 20l4-1L20 7l-3-3L5 16z M14 7l3 3',
    watch:'M3 5h18v13H3z M8 21h8 M10 9l4 3-4 2z',
    saved:'M5 4h14v17l-7-4-7 4z',
    progress:'M4 19h16 M5 15l5-5 3 3 6-8',
    arrow:'M5 12h14m-6-6 6 6-6 6',
    next:'m9 6 6 6-6 6'
  };
  const icon = name => '<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
  const pages = {
    home:[ui('홈', 'Home'),ui('학습 홈', 'Home')], courses:[ui('수업', 'Lessons'),ui('수준별 수업', 'Lessons by level')], guide:[ui('참고 학습', 'Guide'),ui('한국어 참고 학습', 'Korean guide'),'guide/letters'], daily:[ui('단어', 'Words'),ui('오늘의 단어 5개', 'Five daily words')], record:[ui('기록', 'Records'),ui('내 수업 기록', 'Study history')],
    library:[ui("영상 클래스", "Video classes")], phone:[ui("한국어 통화 연습", "Call practice")], correct:[ui("내 문장 교정", "Sentence correction")], watch:[ui("넷플릭스 학습", "Study with Netflix")], saved:[ui("나의 표현장", "Saved phrases")], progress:[ui("클래스별 진도", "Class progress")]
  };
  const menuGroups = [[ui("학습", "Learn"),['home','courses','guide','daily']],[ui("더 연습하기", "Practice"),['library','phone','correct','watch']],[ui("나의 기록", "Your records"),['record','progress','saved']]];
  const primary=['home','courses','guide','daily','record'];
  const link=(key,where) => {
    const [short,long,path]=pages[key];
    const title=where==='dock'? short : where==='top'? (LingoUI.en ? short : ({home:'학습 홈',courses:'수준별 수업',guide:'참고 학습',daily:'오늘의 단어',record:'학습 기록'})[key]) : long||short;
    return '<a data-section="'+key+'" href="#'+(path||key)+'">'+(where==='top'?'':icon(key))+'<span>'+title+'</span></a>';
  };
  document.getElementById('top-links').innerHTML=primary.map(k=>link(k,'top')).join('');
  document.getElementById('dock').innerHTML=primary.filter(k=>k!=='guide').map(k=>link(k,'dock')).join('');
  document.getElementById('menu-groups').innerHTML=menuGroups.map(([title,keys])=>'<section><h3>'+title+'</h3><div>'+keys.map(k=>link(k,'menu')).join('')+'</div></section>').join('');
  document.getElementById('menu-groups').insertAdjacentHTML('beforeend','<section><h3>'+ui('계정', 'Account')+'</h3><div><a href="#login" data-account-link>'+ui('로그인', 'Log in')+'</a></div></section>');
  const modal=document.getElementById('site-menu'), open=document.getElementById('open-menu');
  open.onclick=()=>{modal.showModal();open.setAttribute('aria-expanded','true');};
  const close=()=>{if(modal.open)modal.close();};
  modal.addEventListener('close',()=>open.setAttribute('aria-expanded','false'));
  modal.addEventListener('click',e=>{if(e.target.closest('a')){close();return;}if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();}});
  document.getElementById('close-menu').onclick=close;
  function activate(key) {
    close();
    const parent=({progress:'record',saved:'record',library:'courses',phone:'courses',correct:'courses',watch:'courses'})[key]||key;
    document.querySelectorAll('[data-section]').forEach(a=>{
      const active=a.dataset.section===(a.closest('.menu-groups')?key:parent);
      if(active)a.setAttribute('aria-current',a.dataset.section===key?'page':'location');else a.removeAttribute('aria-current');
    });
    document.title=({login:ui("로그인", "Log in"),register:ui("회원가입", "Sign up"),account:ui("내 계정", "My account"),'check-email':ui("인증 메일 확인", "Check your email"),'forgot-password':ui("비밀번호 재설정", "Reset password"),'resend-verification':ui("인증 메일 다시 받기", "Resend verification email"),'verify-email':ui("이메일 인증", "Verify email"),'reset-password':ui("새 비밀번호 설정", "Set a new password"),'mail-preview':ui("개발용 메일함", "Development inbox")}[key]||pages[key]?.[1]||pages[key]?.[0]||'학습 홈')+' · K-Lingo';
  }
  function recordTabs(key) {
    return '<nav aria-label="'+ui('학습 기록 종류', 'Study record categories')+'" class="record-tabs">'+[['record',ui("수업 기록", "Study history")],['progress',ui("클래스별 진도", "Class progress")],['saved',ui("표현장", "Saved phrases")]].map(([k,t])=>'<a href="#'+k+'"'+(k===key?' aria-current="page"':'')+'>'+t+'</a>').join('')+'</nav>';
  }
  // An original illustration of a Hangul exercise book; decorative, with no instructional content.
  const notebook='<svg class="notebook" viewBox="0 0 240 160" fill="none" aria-hidden="true"><g transform="rotate(-9 126 84)"><rect x="38" y="22" width="165" height="119" rx="9" fill="#123c32"/><rect x="33" y="16" width="165" height="119" rx="9" fill="#a7c9a7"/><path d="M44 23h140a8 8 0 0 1 8 8v93H44z" fill="#f4ecce"/><path d="M52 22v102" stroke="#cd9377" stroke-width="2"/><path d="M61 52h119M61 72h119M61 92h119M61 112h119" stroke="#bdc5a7"/><text x="68" y="90" fill="#28513f" font-family="Malgun Gothic,sans-serif" font-weight="700" font-size="41">한글</text><path d="M135 102q14 5 30-2" stroke="#d47445" stroke-width="3" stroke-linecap="round"/></g><g transform="rotate(30 185 87)"><path d="M181 41h9v78l-4.5 12L181 119z" fill="#efba64"/><path d="m181 119 4.5 12 4.5-12" fill="#f6e1b6"/><path d="m184 127 1.5 4 1.5-4" fill="#273d30"/><path d="M181 41h9v9h-9z" fill="#df916b"/></g></svg>';
  return {icon,activate,recordTabs,notebook};
})();
