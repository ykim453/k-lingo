const LingoUI = (() => {
  const key = 'klingo.ui.language';
  const supported = ['ko', 'en'];
  const requested = new URL(location.href).searchParams.get('lang');
  let stored;
  try { stored = localStorage.getItem(key); } catch {}
  const language = supported.includes(requested) ? requested :
    supported.includes(stored) ? stored : /^ko\b/i.test(navigator.language) ? 'ko' : 'en';
  const en = language === 'en';
  const text = (ko, english) => en ? english : ko;
  document.documentElement.lang = language;

  function save(value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  if (supported.includes(requested)) save(language);

  const levels = {'전체':'All levels', '초급':'Beginner', '중급':'Intermediate', '고급':'Advanced'};
  const level = value => en ? levels[value] || value : value;
  const englishErrors = {
    '이 브라우저에서 기록 저장소에 접근할 수 없어요. 브라우저의 사이트 저장 설정을 확인해 주세요.': 'This browser blocks access to study records. Check its site storage settings.',
    '브라우저 기록을 읽지 못했어요. 기존 기록은 덮어쓰지 않았습니다.': 'Could not read your saved progress. Your existing records are still stored.',
    '저장 공간이 바뀌었어요. 현재 화면에서 다시 시도해 주세요.': 'The study storage has changed. Try again on this page.',
    '브라우저에 기록을 저장하지 못했어요. 저장 공간과 사이트 저장 설정을 확인한 뒤 다시 시도해 주세요.': 'Could not save progress. Check available browser storage and site settings, then try again.',
    '학습 날짜를 확인해 주세요.': 'Check the study date.',
    '오늘의 단어를 확인해 주세요.': 'Check the selected daily word.',
    '올바른 날짜를 선택해 주세요.': 'Choose a valid date.',
    '단어와 학습 날짜를 확인해 주세요.': 'Check the word and study date.',
    'MySQL 연결과 database.sql 실행 여부를 확인하세요.': 'The study database is unavailable. Check the MySQL connection and setup.',
    '듣고 쓴 문장을 입력해 주세요.': 'Type the sentence you heard.',
    '들은 문장을 입력해 주세요.': 'Type the sentence you heard.',
    '받아쓰기 답안을 확인하세요.': 'Check your dictation answer.',
    '각 칸에 한국어 문장을 입력하세요.': 'Enter a Korean sentence in each box.',
    '이 브라우저에 결과를 저장할 수 없어요.': 'This browser could not save the result.',
    '수업을 찾을 수 없어요.': 'Lesson not found.',
    '표현을 찾을 수 없어요.': 'Phrase not found.',
    '모든 문제의 보기를 선택하세요.': 'Choose an answer for every question.',
    '요청이 많아요. 잠시 후 다시 시도하세요.': 'Too many requests. Try again shortly.',
    '로그인 상태를 확인하지 못했어요. 연결을 확인해 주세요.': 'Could not verify your sign-in status. Check your connection.',
    '로그인 계정이 변경되었어요. 현재 계정에서 다시 시도해 주세요.': 'The signed-in account changed. Try again with the current account.',
    '계정 상태를 변경하고 있어요. 잠시 후 다시 시도하세요.': 'The account is changing. Try again shortly.',
    '계정이 변경되어 이전 요청 결과를 표시하지 않았어요.': 'The account changed. Submit your request again.',
    '로그인이 만료됐어요. 비회원으로 계속 학습할 수 있으니 현재 화면에서 다시 시도해 주세요.': 'Your session expired. Try again to continue as a guest.',
    '저장 공간을 전환하고 있어요. 잠시 후 다시 시도해 주세요.': 'Study storage is switching. Try again shortly.'
  };
  function error(cause, fallback = 'Something went wrong. Please try again.') {
    const message = typeof cause === 'string' ? cause : cause?.message;
    if (!en) return message || '';
    if (!message) return fallback;
    return englishErrors[message] || (/[가-힣]/u.test(message) ? fallback : message);
  }
  function required(field, ko, english) {
    field.addEventListener('invalid', () => {
      if (field.validity.valueMissing) field.setCustomValidity(text(ko,english));
    });
    field.addEventListener('input', () => field.setCustomValidity(''));
  }
  const switcher = document.querySelector('.language-switch');
  switcher.setAttribute('aria-label', text('화면 언어', 'Display language'));
  switcher.querySelectorAll('button').forEach(button => {
    const value = button.dataset.language;
    button.setAttribute('aria-pressed', String(language === value));
    button.addEventListener('click', () => {
      if (language === value) return;
      save(value);
      const next = new URL(location.href);
      next.searchParams.set('lang', value);
      next.hash = Account.hashForLanguage();
      location.replace(next.href);
    });
  });

  document.querySelector('.skip-link').textContent = text('본문 바로가기', 'Skip to content');
  document.querySelector('.wordmark').setAttribute('aria-label', text('K-Lingo 학습 홈', 'K-Lingo home'));
  document.querySelector('#top-links').setAttribute('aria-label', text('주 메뉴', 'Main navigation'));
  document.querySelector('#dock').setAttribute('aria-label', text('빠른 이동', 'Quick navigation'));
  document.querySelector('#menu-groups').setAttribute('aria-label', text('전체 학습 메뉴', 'All learning pages'));
  document.querySelector('#close-menu').setAttribute('aria-label', text('전체 메뉴 닫기', 'Close menu'));
  document.querySelector('#menu-title').textContent = text('전체 메뉴', 'All pages');
  document.querySelector('#open-menu').lastChild.nodeValue = text('전체 메뉴', 'Menu');
  return {en, text, level, error, required, locale: en ? 'en-US' : 'ko-KR'};
})();
const ui = LingoUI.text;
