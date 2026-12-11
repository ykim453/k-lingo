const KoreanCorrection = (() => {
  let recognition = null;
  const nouns = '객실|호텔|방|자리|예약|식당|시간|금요일|저녁|약속|내일|친구|학교|한국어|영어|이름|학생|사람|선생님|커피|물|밥|책|사과|지하철역|버스|카페|날씨';
  const particlePattern = new RegExp('(?<![가-힣])(' + nouns + ')(을|를|은|는|이|가)(?=$|[\\s.,?!~])', 'gu');
  const endings = {을:['를','을'],를:['를','을'],은:['는','은'],는:['는','은'],이:['가','이'],가:['가','이']};
  const spelling = [
    [/되요(?=$|[\s.!?~])/gu, '돼요', '‘되어요’의 준말은 ‘돼요’예요.'],
    [/됬/gu, '됐', '‘되었’은 ‘됐’으로 줄여요.'],
    [/할께요/gu, '할게요', '약속을 나타내는 어미는 ‘-ㄹ게요’로 적어요.'],
    [/갈께요/gu, '갈게요', '약속을 나타내는 어미는 ‘-ㄹ게요’로 적어요.'],
    [/갈꺼예요/gu, '갈 거예요', '예정을 말할 때 ‘갈 거예요’처럼 ‘거’를 띄어 써요.'],
    [/거에요(?=$|[\s.!?~])/gu, '거예요', '받침이 없는 ‘거’에는 ‘예요’를 붙여요.'],
    [/아니예요/gu, '아니에요', '‘아니다’의 공손한 표현은 ‘아니에요’예요.'],
    [/([가-힣]+고)(싶(?:어요|습니다|어|다))/gu, '$1 $2', '희망을 나타내는 ‘-고 싶다’는 띄어 써요.'],
    [/([갈올할볼될쉴])거예요/gu, '$1 거예요', '의존 명사 ‘거’는 앞말과 띄어 써요.'],
    [/할수(?=\s*있|\s*없)/gu, '할 수', '가능을 나타내는 ‘수’는 앞말과 띄어 써요.'],
    [/수(있어요|없어요)/gu, '수 $1', '‘수 있어요’, ‘수 없어요’처럼 띄어 써요.'],
    [/몇일/gu, '며칠', '날짜나 날의 수를 물을 때 ‘며칠’이라고 써요.']
  ];

  const englishReasons = {
    "‘되어요’의 준말은 ‘돼요’예요.": "The short form of 되어요 is 돼요.",
    "‘되었’은 ‘됐’으로 줄여요.": "되었 contracts to 됐.",
    "약속을 나타내는 어미는 ‘-ㄹ게요’로 적어요.": "Write -ㄹ게요 when you are saying what you will do.",
    "예정을 말할 때 ‘갈 거예요’처럼 ‘거’를 띄어 써요.": "Leave a space before 거 when expressing a plan, as in 갈 거예요.",
    "받침이 없는 ‘거’에는 ‘예요’를 붙여요.": "Attach 예요 to 거 because 거 ends in a vowel.",
    "‘아니다’의 공손한 표현은 ‘아니에요’예요.": "The polite form of 아니다 is 아니에요.",
    "희망을 나타내는 ‘-고 싶다’는 띄어 써요.": "Leave a space before 싶다 when saying what you want to do.",
    "의존 명사 ‘거’는 앞말과 띄어 써요.": "Leave a space between 거 and the word before it.",
    "가능을 나타내는 ‘수’는 앞말과 띄어 써요.": "Leave a space before 수 when talking about ability.",
    "‘수 있어요’, ‘수 없어요’처럼 띄어 써요.": "Separate 수 from 있어요 or 없어요 with a space.",
    "날짜나 날의 수를 물을 때 ‘며칠’이라고 써요.": "Write 며칠 when asking about a date or number of days."
  };
  Object.assign(englishReasons, {
    '‘되어요’를 줄이면 ‘돼요’예요.': 'The short form of 되어요 is 돼요.',
    '‘되었’의 준말은 ‘됐’이에요.': '되었 contracts to 됐.',
    '약속을 나타내는 어미는 ‘-ㄹ게요’로 써요.': 'Write -ㄹ게요 to say what you will do.',
    '예정을 나타내는 ‘거’는 앞말과 띄어 써요.': 'Leave a space before 거 when expressing a plan.',
    '‘아니다’의 공손한 말은 ‘아니에요’예요.': 'The polite form of 아니다 is 아니에요.'
  });
  function modeLabel(mode) {
    if (mode === 'AI 교정 제안') return ui(mode,'AI writing suggestion');
    if (mode === '기본 교정 · 서버 연결 불가') return ui(mode,'Basic check · Correction server unavailable');
    return ui(mode,'Basic check');
  }
  function explain(reason) {
    if (!LingoUI.en) return reason;
    const particle = /^‘(.+)’(?:은 받침이 있어요\. 여기서 쓸 조사는 |는 받침이 없어요\. 여기서 쓸 조사는 |의 받침 유무에 맞는 조사는 )‘(.+)’입니다\.$/u.exec(reason);
    if (particle) return 'Use the particle '+particle[2]+' after '+particle[1]+'. Its final sound determines the form.';
    return englishReasons[reason] || reason;
  }

  function basic(input) {
    const reasons = [];
    let corrected = input.trim().normalize('NFC');
    for (const [pattern, replacement, reason] of spelling) {
      const next = corrected.replace(pattern, replacement);
      if (next !== corrected) reasons.push(reason);
      corrected = next;
    }
    corrected = corrected.replace(particlePattern, (original, noun, particle) => {
      const hasFinal = (noun.charCodeAt(noun.length - 1) - 0xAC00) % 28 !== 0;
      const right = endings[particle][Number(hasFinal)];
      if (particle === right) return original;
      reasons.push(`‘${noun}’${hasFinal ? '은 받침이 있어요.' : '는 받침이 없어요.'} 여기서 쓸 조사는 ‘${right}’입니다.`);
      return noun + right;
    });
    return { corrected, reasons:[...new Set(reasons)] };
  }

  function stopDictation() {
    const prior = recognition;
    recognition = null;
    if (prior) prior.abort();
  }

  function mount(host, question = '', beforeDictation = () => {}) {
    const speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    host.innerHTML = `<form class="sentence-form">
      <label><strong>${ui("내가 말하고 싶은 문장", "Your Korean sentence")}</strong>
      <textarea maxlength="360" required rows="3" placeholder="${ui('예: 객실를 예약하고싶어요.','Type a Korean sentence, e.g. 객실를 예약하고싶어요.')}"></textarea></label>
      <div class="controls"><button type="submit">${ui("문장 교정받기", "Check my sentence")}</button>
      ${speech ? '<button type="button" class="secondary dictate">'+ui("한국어 음성 입력", "Korean voice input")+'</button>' : ''}</div>
      <small class="muted">${speech ? ui("음성 입력을 누르면 브라우저의 음성 인식 서비스를 사용해요. 인식된 문장을 고친 뒤 제출할 수 있어요.", "Voice input uses your browser’s speech recognition. You can edit the transcript before submitting.") : ui("한국어 문장을 직접 입력하세요.", "Type a Korean sentence.")}</small>
      <div class="correction-result" aria-live="polite"></div></form>`;
    const form = host.querySelector('form');
    const input = form.querySelector('textarea');
    const output = form.querySelector('.correction-result');
    const button = form.querySelector('[type=submit]');
    LingoUI.required(input,'교정할 한국어 문장을 입력해 주세요.','Enter a Korean sentence to check.');
    input.oninput = () => { output.textContent = ''; };
    const mic = form.querySelector('.dictate');
    if (mic) mic.onclick = () => {
      if (recognition) { stopDictation(); return; }
      if (root.querySelector('#advance')?.disabled) { toast(ui("내 답변 녹음을 마친 뒤 음성 입력을 눌러 주세요.", "Finish recording your answer before starting voice input.")); return; }
      beforeDictation();
      const listen = new speech();
      listen.lang = 'ko-KR';
      listen.onresult = event => {
        if (!host.isConnected || listen !== recognition) return;
        input.value = (input.value.trim() + ' ' + event.results[0][0].transcript).trim().slice(0,360);
        output.textContent = ui("인식한 문장을 확인한 뒤 교정받기를 누르세요.", "Review the transcript, then choose Check my sentence.");
      };
      listen.onerror = e => { if (e.error !== 'aborted' && host.isConnected) output.textContent = ui("음성 인식을 사용할 수 없어요. 문장을 직접 입력해 주세요.", "Speech recognition is unavailable. Type your sentence instead."); };
      listen.onend = () => { if (listen === recognition) recognition = null; mic.textContent = ui("한국어 음성 입력", "Korean voice input"); };
      try { recognition = listen; listen.start(); mic.textContent = ui("음성 입력 중지", "Stop voice input"); }
      catch { recognition = null; output.textContent = ui("음성 입력을 시작하지 못했어요. 문장을 직접 입력해 주세요.", "Voice input could not start. Type your sentence instead."); }
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!Account.require()) return;
      stopDictation();
      const text = input.value.trim();
      if (!/[가-힣]/u.test(text)) { output.textContent = ui("교정할 한국어 문장을 입력해 주세요.", "Enter a Korean sentence to check."); return; }
      button.disabled = true;
      output.textContent = ui("문장을 확인하고 있어요…", "Checking your sentence…");
      let result = basic(text), mode = '기본 교정';
      try {
        if (!window.phonePreview && location.protocol !== 'file:') {
          const answer = await Account.request('correction','POST',{text,question,language:ui('ko','en')});
          if (answer) {
            if (typeof answer.corrected === 'string' && Array.isArray(answer.reasons)) {
              result = answer;
              mode = 'AI 교정 제안';
            }
          }
        }
      } catch { mode = '기본 교정 · 서버 연결 불가'; }
      finally { button.disabled = false; }
      if (!host.isConnected || input.value.trim() !== text) return;
      const changed = result.corrected !== text;
      output.innerHTML = `<article class="note"><small>${esc(modeLabel(mode))}</small>
        ${changed ? `<p>${ui('내 문장','Your sentence')}<br><strong lang="ko">${esc(text)}</strong></p><p>${ui('교정문','Suggested correction')}<br><strong lang="ko">${esc(result.corrected)}</strong></p>` : `<p>${mode.startsWith('기본') ? ui("기본 규칙에서 고칠 부분을 찾지 못했어요.", "No corrections found by the basic check.") : ui("이 문장은 그대로 쓸 수 있어요.", "You can use this sentence as written.")}</p>`}
        ${result.reasons.map(reason => '<p>' + esc(explain(reason)) + '</p>').join('')}</article>`;
    };
  }

  function page() {
    root.innerHTML = '<h1>'+ui("내 문장 교정", "Sentence correction")+'</h1><p class="muted">'+ui("내가 쓴 한국어를 확인하고, 고친 표현으로 다시 말해 보세요.", "Check a Korean sentence you wrote, then try saying the revised version aloud.")+'</p><section class="panel" id="sentence-editor"></section>';
    mount(root.querySelector('#sentence-editor'));
  }

  window.addEventListener('pagehide', stopDictation);
  return { basic, explain, modeLabel, mount, page, stopDictation };
})();
