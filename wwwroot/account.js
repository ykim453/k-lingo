const Account = (() => {
  let user=null, csrfToken='', version=0, syncTicket=0, returnTo='#home', changing=false, mailPreview=false, emailDraft='', notice='';
  const actionTokens={'verify-email':'','reset-password':''};
  const routes=['login','register','account','check-email','forgot-password','resend-verification','verify-email','reset-password','mail-preview'];
  function routeHash() {
    const hash=location.hash||'#home', separator=hash.indexOf('?');
    const path=(separator<0?hash:hash.slice(0,separator)).slice(1);
    if(Object.hasOwn(actionTokens,path)) {
      if(separator>=0) {
        const token=new URLSearchParams(hash.slice(separator+1)).get('token')||'';
        actionTokens[path]=/^[a-f0-9]{64}$/i.test(token)?token:'';
        history.replaceState(null,'',location.pathname+location.search+'#'+path);
      }
    } else for(const purpose of Object.keys(actionTokens))actionTokens[purpose]='';
    return separator<0?hash:'#'+path;
  }
  routeHash();
  function hashForLanguage() {
    const hash = location.hash;
    const purpose = hash.slice(1);
    const token = Object.hasOwn(actionTokens,purpose) ? actionTokens[purpose] : '';
    return token ? hash+'?token='+token : hash;
  }
  const signalKey='klingo.account.changed.v1';
  const preview=()=>Boolean(window.phonePreview);
  const identity=()=>user?.id||'';
  function announce() {
    version++;
    document.dispatchEvent(new CustomEvent('klingo:account-changed'));
  }
  function paint() {
    document.querySelectorAll('[data-account-link]').forEach(link=>{
      link.href=preview()?'#account':user?'#account':'#login';
      link.textContent=preview()?ui("체험판", "Preview"):user?ui("내 계정", "My account"):ui("로그인", "Log in");
      link.setAttribute('aria-label',preview()?ui("오프라인 체험 안내", "About this preview"):user?ui('내 계정 · ','My account · ')+user.displayName:ui('로그인 · 선택','Log in (optional)'));
    });
  }
  async function refresh() {
    if(preview()){paint();return;}
    const ticket=++syncTicket;
    const response=await fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Error('로그인 상태를 확인하지 못했어요. 연결을 확인해 주세요.');
    const data=await response.json();
    if(ticket!==syncTicket)return;
    const before=identity();
    user=data.user||null; csrfToken=data.csrfToken||''; mailPreview=data.mailPreview===true;
    paint(); if(before!==identity())announce();
  }
  async function request(path,method='GET',body) {
    if((preview()||!user)&&GuestStudy.handles(path))return GuestStudy.request(path,method,body);
    return serverRequest(path,method,body);
  }
  async function serverRequest(path,method='GET',body) {
    if(preview())throw Error('이 체험판에서는 회원 기능을 사용할 수 없어요.');
    if(changing&&!path.startsWith('auth/'))throw Error('계정 상태를 변경하고 있어요. 잠시 후 다시 시도하세요.');
    if(method!=='GET'&&!path.startsWith('auth/')) {
      const before=identity();
      await refresh();
      if(before!==identity())throw Error('로그인 계정이 변경되었어요. 현재 계정에서 다시 시도해 주세요.');
    }
    if(method!=='GET'&&!csrfToken)await refresh();
    const revision=version;
    const response=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-KLingo':'1',...(method==='GET'?{}:{'X-CSRF-TOKEN':csrfToken})},
      body:body===undefined?undefined:JSON.stringify(body)});
    if(revision!==version&&!path.startsWith('auth/'))throw Error('계정이 변경되어 이전 요청 결과를 표시하지 않았어요.');
    if(!response.ok){
      let data;try{data=await response.json();}catch{}
      if(response.status===401&&!path.startsWith('auth/')) {
        await refresh();
        throw Error('로그인이 만료됐어요. 비회원으로 계속 학습할 수 있으니 현재 화면에서 다시 시도해 주세요.');
      }
      if(response.status===400||response.status===403)await refresh().catch(()=>{});
      const failure=Error(data?.error||(response.status===429?'요청이 많아요. 잠시 후 다시 시도하세요.':'요청을 처리하지 못했어요. 연결을 확인해 주세요.'));
      failure.code=data?.code;failure.status=response.status;throw failure;
    }
    const result=response.headers.get('content-type')?.includes('json')?await response.json():null;
    if(revision!==version&&!path.startsWith('auth/'))throw Error('계정이 변경되어 이전 요청 결과를 표시하지 않았어요.');
    return result;
  }
  function requireLearning() {
    if(changing){toast(ui('저장 공간을 전환하고 있어요. 잠시 후 다시 시도해 주세요.','Study storage is switching. Try again shortly.'));return false;}
    return true;
  }
  function storageNote() {
    return user?'<p class="study-note">'+ui("로그인한 계정에 기록을 저장해요. 비회원 브라우저 기록은 별도로 남아 있어요.", "Your progress is saved to your account. Guest activity stays in this browser.")+'</p>':'<p class="study-note">'+ui("로그인 없이 학습할 수 있어요. 기록은 이 브라우저에 저장되며, 브라우저 데이터를 지우면 사라져요.", "You can study as a guest. Your progress is stored in this browser and is removed if you clear its data.")+'</p>';
  }
  function broadcast() {try{localStorage.setItem(signalKey,crypto.randomUUID());}catch{}}
  function go(hash){if(location.hash===hash)route();else location.hash=hash;}
  function previewNotice() {
    return mailPreview?'<p class="account-dev-note"><b>개발용 메일함 · 실제 이메일 미발송</b><br>인증·재설정 링크는 <a href="#mail-preview">개발용 메일함</a>에서 확인하세요.</p>':'';
  }
  function flash(){return notice?'<p class="account-success" role="status">'+esc(notice)+'</p>':'';}
  function clearPassword(form){form.querySelectorAll('[name=password],[name=confirmation]').forEach(el=>el.value='');}
  function passwordFields() {
    return '<label for="account-password">새 비밀번호<input id="account-password" name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="128" aria-describedby="account-password-help"></label><p class="muted account-help" id="account-password-help">12~128자. 기억하기 쉬운 긴 문장을 사용해도 좋아요.</p><label for="account-confirm">새 비밀번호 확인<input id="account-confirm" name="confirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label><label class="account-show"><input type="checkbox" id="account-show"> '+ui('비밀번호 표시','Show password')+'</label>';
  }
  function showPasswords(form){form.querySelector('#account-show').onchange=e=>form.querySelectorAll('[name=password],[name=confirmation]').forEach(input=>input.type=e.target.checked?'text':'password');}
  function emailRequestPage(mode) {
    const reset=mode==='forgot-password';
    root.innerHTML=`<section class="panel account-card"><span class="studio-label">ACCOUNT HELP</span><h1>${reset?'비밀번호 재설정':'인증 메일 다시 받기'}</h1><p>${reset?'가입한 이메일을 입력하세요. 비밀번호를 새로 정할 수 있는 링크를 안내해 드려요.':'가입할 때 사용한 이메일을 입력하세요. 인증 메일이 보이지 않으면 스팸함도 확인해 주세요.'}</p>${flash()}<form id="account-mail-form"><label for="account-email">가입한 이메일<input id="account-email" name="email" type="email" autocomplete="username" required maxlength="254" autocapitalize="none" spellcheck="false" placeholder="name@example.com" value="${esc(emailDraft)}"></label><p class="account-error" id="account-error" role="alert" tabindex="-1"></p><button type="submit">${reset?'재설정 링크 요청':'인증 메일 요청'}</button><p id="account-mail-result" class="account-success" role="status"></p></form>${previewNotice()}<p class="account-switch"><a href="#login">로그인으로 돌아가기</a>${reset?' · <a href="#resend-verification">이메일 인증하기</a>':''}</p></section>`;
    const form=document.querySelector('#account-mail-form'),error=form.querySelector('#account-error'),result=form.querySelector('#account-mail-result');
    form.onsubmit=async event=>{
      event.preventDefault();const email=new FormData(form).get('email').trim();emailDraft=email;error.textContent='';result.textContent='';
      Array.from(form.elements).forEach(el=>el.disabled=true);
      try{const data=await request('auth/'+mode,'POST',{email});if(form.isConnected)result.textContent=data?.message||'해당 이메일로 진행할 수 있는 경우 안내 메일을 보냈어요. 메일함을 확인해 주세요.';}
      catch(failure){if(form.isConnected){error.textContent=failure.message;error.focus();}}
      finally{if(form.isConnected)Array.from(form.elements).forEach(el=>el.disabled=false);}
    };
  }
  function actionPage(mode) {
    const reset=mode==='reset-password',token=actionTokens[mode];
    if(!token) {
      root.innerHTML=`<section class="panel account-card"><h1>메일의 링크를 다시 열어 주세요</h1><p>이 화면에 사용할 링크가 없어요. 페이지를 새로 고쳤다면 메일에서 링크를 다시 눌러 주세요. 링크가 만료됐다면 새 메일을 요청할 수 있어요.</p><a class="btn" href="#${reset?'forgot-password':'resend-verification'}">새 링크 요청</a>${previewNotice()}<p><a class="back" href="#login">로그인으로 돌아가기</a></p></section>`;return;
    }
    root.innerHTML=`<section class="panel account-card"><span class="studio-label">${reset?'RESET PASSWORD':'VERIFY EMAIL'}</span><h1>${reset?'새 비밀번호 설정':'이메일 인증'}</h1><p>${reset?'새 비밀번호를 저장하면 이 계정의 모든 기기에서 로그아웃됩니다. 학습 기록은 그대로 유지돼요.':'아래 버튼을 눌러 이메일 주소를 인증하세요. 인증 후에는 이메일과 비밀번호로 로그인할 수 있어요.'}</p><form id="account-action-form">${reset?passwordFields():''}<p class="account-error" id="account-error" role="alert" tabindex="-1"></p><button type="submit">${reset?'새 비밀번호 저장':'이메일 인증 완료하기'}</button></form><p class="account-switch"><a href="#${reset?'forgot-password':'resend-verification'}">링크가 만료됐나요? 새로 요청하기</a></p>${previewNotice()}</section>`;
    const form=document.querySelector('#account-action-form'),error=form.querySelector('#account-error');if(reset)showPasswords(form);
    form.onsubmit=async event=>{
      event.preventDefault();const fields=new FormData(form);error.textContent='';
      if(reset&&fields.get('password')!==fields.get('confirmation')){error.textContent='두 비밀번호가 같지 않아요.';error.focus();return;}
      Array.from(form.elements).forEach(el=>el.disabled=true);changing=true;
      try {
        await request('auth/'+mode,'POST',reset?{token,password:fields.get('password')}:{token});
        actionTokens[mode]='';clearPassword(form);
        await refresh();broadcast();changing=false;
        notice=reset?'비밀번호를 변경했어요. 새 비밀번호로 다시 로그인해 주세요.':'이메일 인증을 완료했어요. 이메일과 비밀번호로 로그인해 주세요.';
        go('#login');
      }catch(failure){if(form.isConnected){error.textContent=failure.message;error.focus();}}
      finally{changing=false;if(form.isConnected)Array.from(form.elements).forEach(el=>el.disabled=false);}
    };
  }
  async function mailboxPage() {
    if(!mailPreview){root.innerHTML='<section class="panel account-card"><h1>메일함을 사용할 수 없어요</h1><p>인증 메일은 가입한 이메일의 받은편지함에서 확인해 주세요.</p><a class="btn" href="#login">로그인으로 돌아가기</a></section>';return;}
    root.innerHTML='<section class="mail-preview"><span class="studio-label">LOCAL DEVELOPMENT</span><h1>개발용 메일함</h1><p class="account-dev-note"><b>실제 이메일 미발송</b><br>이 컴퓨터에서 인증·재설정을 시험하기 위한 메일함입니다. 실제 수신함으로 전송된 메일이 아니에요.</p><button type="button" class="secondary" id="mail-refresh">새로고침</button><div id="mail-messages" aria-live="polite"><p>메일을 불러오는 중…</p></div><a class="back" href="#login">로그인으로 돌아가기</a></section>';
    const host=document.querySelector('#mail-messages');document.querySelector('#mail-refresh').onclick=mailboxPage;
    try {
      const messages=await request('dev/mail');if(!host.isConnected)return;
      host.innerHTML=Array.isArray(messages)&&messages.length?messages.map(message=>{
        let href='';try{const url=new URL(message.actionUrl,location.origin);if(url.origin===location.origin&&/^#(verify-email|reset-password)\?token=[a-f0-9]{64}$/i.test(url.hash))href=url.href;}catch{}
        return `<article class="panel guide-unit"><p class="muted">받는 주소 · ${esc(message.to)}<br>${esc(new Date(message.createdAt).toLocaleString())}</p><h2>${esc(message.subject)}</h2><p class="mail-body">${esc(String(message.text||'').replace(/https?:\/\/\S+/g,'[아래 버튼으로 링크 열기]'))}</p>${href?`<a class="btn" href="${esc(href)}" referrerpolicy="no-referrer">메일의 보안 링크 열기</a>`:'<p>이 메일의 링크 주소를 확인할 수 없어요.</p>'}</article>`;
      }).join(''):'<p class="empty">아직 메일이 없어요. 회원가입 또는 링크 요청을 먼저 진행해 주세요.</p>';
    }catch(failure){if(host.isConnected)host.textContent=failure.message;}
  }
  function page(mode='login') {
    if(preview()) {
      root.innerHTML='<section class="panel account-card"><span class="studio-label">OFFLINE PREVIEW</span><h1>'+ ui("오프라인 체험판", "Browser preview") +'</h1><p>'+ ui("이 파일에서는 회원가입과 로그인을 제공하지 않아요. 연습 기록은 현재 브라우저에만 저장되며 회원 계정과 연결되지 않습니다.", "Your practice is saved in this browser. You can start any lesson as a guest.") +'</p><a class="btn" href="#home">'+ ui("학습 둘러보기", "Browse lessons") +'</a></section>';return;
    }
    if(mode==='mail-preview'){mailboxPage();return;}
    if(mode==='verify-email'||mode==='reset-password'){actionPage(mode);return;}
    if(mode==='forgot-password'||mode==='resend-verification'){emailRequestPage(mode);return;}
    if(mode==='check-email') {
      root.innerHTML=`<section class="panel account-card"><span class="studio-label">CHECK YOUR EMAIL</span><h1>인증 메일을 확인해 주세요</h1><p class="account-email">${esc(emailDraft)}</p><p>${esc(notice||'메일의 링크에서 이메일을 인증한 후 로그인해 주세요.')}</p><p>메일이 보이지 않으면 스팸함도 확인해 주세요.</p><div class="quick-links"><a href="#login">인증 후 로그인 →</a><a href="#resend-verification">인증 메일 다시 받기 →</a></div>${previewNotice()}</section>`;return;
    }
    if(user) {
      root.innerHTML=`<section class="panel account-card"><span class="studio-label" lang="en">MY ACCOUNT</span><h1>${esc(user.displayName)}님의 학습 공간</h1>${flash()}<p class="account-email">${esc(user.email)}</p><p>받아쓰기·작문 기록, 영상 진도, 표현장, 외운 단어를 이 계정에 저장해요.</p><div class="quick-links"><a href="#record">내 수업 기록 →</a><a href="#daily">오늘의 단어 →</a></div><p class="account-switch"><a href="#forgot-password">비밀번호 재설정</a></p><button type="button" class="secondary" id="account-logout">로그아웃</button><p role="alert" id="account-error"></p></section>`;
      document.querySelector('#account-logout').onclick=async event=>{
        const button=event.currentTarget;button.disabled=true;changing=true;
        try {
          await request('auth/logout','POST',{});
          Vocabulary.clearAccountReminder();
          await refresh();broadcast();
          notice='';changing=false;go('#home');toast('로그아웃했어요. 브라우저 기록으로 계속 학습할 수 있어요.');
        }catch(error){if(button.isConnected){document.querySelector('#account-error').textContent=error.message;button.disabled=false;}}
        finally{changing=false;}
      };return;
    }
    const register=mode==='register';
    root.innerHTML=`<div class="account-layout"><section class="account-intro"><span class="studio-label" lang="en">YOUR KOREAN, EVERY DAY</span><h1>${ui("로그인은 선택이에요", "Logging in is optional")}</h1><p>${ui("모든 학습 기능은 로그인 없이 사용할 수 있어요.<br>로그인하면 다른 기기에서도 계정 기록을 불러와요.", "You can start any lesson as a guest. Log in to use your account history across devices.")}</p><a class="btn" href="${esc(returnTo)}">${ui("로그인 없이 계속 학습하기 →", "Continue as a guest")}</a><p class="muted">${ui("비회원 기록은 이 브라우저에 남으며, 계정 기록과 자동으로 합쳐지지 않아요.", "Guest progress stays in this browser. Your account has a separate study history.")}</p><ul><li>${ui("받아쓰기와 문장 교정 기록", "Dictation and writing history")}</li><li>${ui("나만의 표현장과 수업 진도", "Saved phrases and class progress")}</li><li>${ui("오늘의 단어 5개 학습 기록", "Daily vocabulary progress")}</li></ul></section>
      <section class="panel account-card"><h2>${register?ui("회원가입", "Sign up"):ui("로그인", "Log in")}</h2>${flash()}${register?'<p>'+ ui("가입 후 이메일 인증을 마치면 로그인할 수 있어요.", "Verify your email before logging in.") +'</p>':'<p class="muted">'+ ui("ID는 가입한 이메일, PW는 직접 정한 비밀번호예요.", "Use your email address and the password you created.") +'</p>'}<form id="account-form">
        ${register?'<label for="account-name">닉네임<input id="account-name" name="displayName" autocomplete="nickname" required minlength="2" maxlength="40" placeholder="2~40자"></label>':''}
        <label for="account-email">${ui('이메일','Email')}<input id="account-email" name="email" type="email" autocomplete="username" required maxlength="254" autocapitalize="none" spellcheck="false" placeholder="name@example.com" value="${esc(emailDraft)}"></label>
        <label for="account-password">${ui('비밀번호','Password')}<input id="account-password" name="password" type="password" autocomplete="${register?'new-password':'current-password'}" required ${register?'minlength="12"':''} maxlength="128" ${register?'aria-describedby="account-password-help"':''}></label>
        ${register?'<p class="muted account-help" id="account-password-help">12~128자. 기억하기 쉬운 긴 문장을 사용해도 좋아요.</p><label for="account-confirm">비밀번호 확인<input id="account-confirm" name="confirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label>':''}
        <label class="account-show"><input type="checkbox" id="account-show"> ${ui('비밀번호 표시','Show password')}</label>
        <p class="account-error" id="account-error" role="alert" tabindex="-1"></p><button type="submit">${register?ui("가입하고 인증 메일 받기", "Sign up and verify email"):ui("로그인", "Log in")}</button>
      </form>${!register?'<div class="account-help-links"><a href="#forgot-password">'+ ui("비밀번호를 잊으셨나요?", "Forgot password?") +'</a><a href="#resend-verification">이메일 인증하기</a></div>':''}${previewNotice()}<p class="account-switch">${register?''+ ui("이미 계정이 있나요? ", "Already have an account? ") +'<a href="#login">'+ui('로그인','Log in')+'</a>':''+ ui("처음 오셨나요? ", "New here? ") +'<a href="#register">'+ui('회원가입','Sign up')+'</a>'}</p><a class="back" href="#home">${ui("가입 전에 수업 둘러보기 →", "Browse lessons first")}</a></section></div>`;
    const form=document.querySelector('#account-form'),error=document.querySelector('#account-error');
    form.querySelector('#account-show').onchange=e=>form.querySelectorAll('[name=password],[name=confirmation]').forEach(input=>input.type=e.target.checked?'text':'password');
    form.oninput=()=>{error.textContent='';};
    form.onsubmit=async e=>{
      e.preventDefault(); const fields=new FormData(form);
      if(register&&fields.get('password')!==fields.get('confirmation')){error.textContent='두 비밀번호가 같지 않아요.';error.focus();return;}
      const body={email:fields.get('email').trim(),password:fields.get('password'),...(register?{displayName:fields.get('displayName').trim()}:{})};
      if(register&&body.displayName.length<2){error.textContent='닉네임을 2자 이상 입력하세요.';error.focus();return;}
      Array.from(form.elements).forEach(el=>el.disabled=true);changing=true;
      try {
        const result=await request('auth/'+(register?'register':'login'),'POST',body);
        emailDraft=body.email;clearPassword(form);
        if(register){notice=result?.message||'메일의 링크에서 이메일을 인증한 후 로그인해 주세요.';changing=false;go('#check-email');return;}
        await refresh();broadcast();changing=false;await loadState();
        notice='';
        const destination=returnTo;returnTo='#home';
        if(location.hash===destination)route();else location.hash=destination;
        toast('로그인했어요.');
      }catch(failure){emailDraft=body.email;if(form.isConnected){error.textContent=failure.message;error.focus();}}
      finally{changing=false;Array.from(form.elements).forEach(el=>el.disabled=false);}
    };
  }
  window.addEventListener('storage',event=>{
    if(event.key!==signalKey||preview())return;
    // Clear existing views immediately; the server decides the new identity.
    changing=true;user=null;csrfToken='';paint();announce();
    refresh().catch(()=>{}).finally(()=>{changing=false;announce();});
  });
  document.addEventListener('click',event=>{
    if(user||preview()||!event.target.closest('a[href="#login"],a[href="#register"]'))return;
    const hash=location.hash||'#home';
    if(!routes.includes(hash.slice(1))&&/^#[a-z0-9/-]+$/i.test(hash))returnTo=hash;
  });
  window.addEventListener('focus',()=>{if(!preview()&&!changing)refresh().catch(()=>{});});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!preview()&&!changing)refresh().catch(()=>{});});
  return {get user(){return user;},get version(){return version;},get changing(){return changing;},get preview(){return preview();},get local(){return preview()||!user;},routes,routeHash,hashForLanguage,refresh,request,serverRequest,storageNote,require:requireLearning,page,paint};
})();
