const Pronouns = (() => {
  const scenes = [
    {
      title: '밥 먹었어?',
      setting: '점심시간에 지우가 친구 민수에게 말을 걸어요.',
      lines: [
        ['지우', '밥 먹었어?', 'Did you eat?', 'meal-1'],
        ['민수', '응, 먹었어.', 'Yes, I ate.', 'meal-2']
      ],
      why: '질문에서 밥을 먹은 사람은 말을 듣는 민수예요. 대답에서도 민수가 자기 얘기를 하고 있어요. 서로 누구 얘기인지 알아서 ‘너’와 ‘나’를 빼고 말할 수 있어요.',
      question: '“응, 먹었어.”에서 밥을 먹은 사람은 누구예요?',
      choices: ['질문한 지우', '대답한 민수'], answer: 1,
      retry: '지우는 친구가 밥을 먹었는지 물었어요. 누가 자기 일에 대해 대답했는지 다시 보세요.',
      feedback: '맞아요. 민수가 “응, (나) 먹었어.”라고 대답한 거예요.',
      compare: '“나는 벌써 먹었어. 너는 밥 먹었어?”도 자연스러워요. 이번에는 ‘나는’과 ‘너는’을 말해서 두 사람의 상황을 나란히 놓아요.'
    },
    {
      title: '어디 가요?',
      setting: '수업이 끝난 뒤 선생님과 학생이 인사를 나눠요.',
      lines: [
        ['선생님', '어디 가요?', 'Where are you going?', 'home-1'],
        ['학생', '집에 가요.', 'I’m going home.', 'home-2']
      ],
      why: '두 문장의 ‘가요’는 똑같아요. 선생님이 학생에게 직접 물었고 학생이 자기 행선지를 답했기 때문에, 누구를 뜻하는지 대화에서 알 수 있어요.',
      question: '이번에는 학생이 선생님의 행선지를 궁금해해요. 공손하게 되묻는 말은 어느 쪽이에요?',
      choices: ['선생님은 어디 가세요?', '너는 어디 가?'], answer: 0,
      retry: '‘너’와 반말은 가까운 친구 사이에서 자연스러워요. 선생님을 부르는 말과 공손한 말끝을 찾아보세요.',
      feedback: '맞아요. ‘선생님’이라는 호칭으로 이제 누구의 행선지를 묻는지 분명히 했어요.',
      compare: '서로 마주 보고 있고 상대가 분명하면 “어디 가세요?”라고만 물어도 자연스러워요. ‘선생님은’을 넣으면 화제가 선생님 쪽으로 옮겨가요.'
    },
    {
      title: '제가 할게요',
      setting: '카페에서 일행 중 한 명이 주문하러 가야 해요.',
      lines: [
        ['지우', '누가 주문할까요?', 'Who will order?', 'cafe-1'],
        ['민수', '제가 할게요.', 'I’ll do it.', 'cafe-2']
      ],
      why: '이번 질문에서 알고 싶은 건 주문할 사람이에요. 민수가 ‘제가’를 말하면 여러 사람 가운데 자신이 하겠다는 뜻이 또렷해져요.',
      question: '민수가 자기가 주문하겠다고 나섰어요. 주문할 사람을 직접 짚는 대답은 어느 쪽이에요?',
      choices: ['제가 할게요.', '뭘 주문할까요?'], answer: 0,
      retry: '“뭘 주문할까요?”는 메뉴를 묻는 말이에요. 주문할 사람을 알려 주는 답을 골라 보세요.',
      feedback: '맞아요. ‘제가’가 주문할 사람을 알려 줘요.',
      compare: '이 자리에서는 “할게요!”도 자연스러워요. 직접 나서는 상황이 의미를 채워 줘요. “제가 할게요!”는 ‘제가’라는 정보를 말로도 짚어 줘요.'
    },
    {
      title: '누가 먼저 갔어?',
      setting: '민수와 유나 두 사람의 이야기가 나오고 있어요.',
      lines: [
        ['지우', '민수랑 유나는 어디 있어?', 'Where are Minsu and Yuna?', 'who-1'],
        ['수진', '한 명은 먼저 갔어.', 'One of them already left.', 'who-2'],
        ['지우', '누가 먼저 갔어?', 'Who left first?', 'who-3'],
        ['수진', '유나가 먼저 갔어.', 'Yuna left first.', 'who-4']
      ],
      why: '‘한 명’만으로는 민수인지 유나인지 알 수 없어요. 그래서 지우가 ‘누가?’라고 다시 묻고, 수진이 이름을 밝혀요.',
      question: '“한 명은 먼저 갔어.”까지만 들었어요. 먼저 간 사람이 누구인지 알 수 있나요?',
      choices: ['민수라고 알 수 있어요.', '아직 몰라서 다시 물어요.'], answer: 1,
      retry: '대화에는 민수와 유나가 모두 나왔어요. ‘한 명’이라는 말에는 이름이 들어 있지 않아요.',
      feedback: '맞아요. 짐작하기 어려우면 “누가 먼저 갔어?”라고 확인하면 돼요.',
      compare: '유나 이야기만 하던 중이라면 “먼저 갔어.”만으로도 통할 수 있어요. 같은 말이라도 바로 앞에서 누구 이야기를 했는지에 따라 달라져요.'
    }
  ];
  scenes.push(
    {
      title:'무엇을 생략했을까?', setting:'친구가 읽고 있는 책을 가리키며 물어요. · 읽기 연습',
      lines:[['민수','이 책 읽었어?','Have you read this book?'],['지우','응, 읽었어. 재미있더라.','Yes, I have. It was interesting.']],
      why:'대답의 “읽었어”에는 ‘나’뿐 아니라 ‘이 책을’도 나오지 않아요. 바로 앞 질문과 눈앞의 책이 정보를 채워 줘요. 한국어는 문맥이 분명하면 목적어도 생략할 수 있어요.',
      question:'지우의 “읽었어”에서 문맥으로 알 수 있는 내용은?',choices:['지우가 이 책을 읽었어요.','민수가 모든 책을 읽었어요.'],answer:0,
      retry:'누가 대답하고 있고, 바로 앞에서 어떤 책을 물었는지 살펴보세요.',feedback:'맞아요. “(나는 이 책을) 읽었어.”라는 뜻을 문맥이 채워 줘요.',
      compare:'새로운 책으로 화제를 바꾸면 “그 책 말고 이 책은 읽었어?”처럼 대상을 다시 밝혀요. Omitted words must still be recoverable from context.'
    },
    {
      title:'‘당신’이면 공손할까?',setting:'처음 만난 사람에게 연락처를 물어요. · 읽기 연습',
      lines:[['직원','성함이 어떻게 되세요?','May I have your name?'],['손님','김민수예요.','I am Kim Minsu.'],['직원','연락처도 알려 주시겠어요?','Could you also give me your contact number?']],
      why:'영어의 your를 매번 ‘당신의’로 옮기지 않아도 누구의 이름과 연락처인지 알아요. ‘당신’은 처음 만난 사람에게 두루 쓰는 공손한 호칭이 아니며, 관계와 말투에 따라 거리감이나 대립감을 줄 수 있어요.',
      question:'처음 만난 선생님의 이름을 공손히 확인하려면?',choices:['선생님, 성함이 어떻게 되세요?','너 이름이 뭐야?'],answer:0,
      retry:'처음 만난 선생님에게 맞는 호칭과 말끝을 함께 골라 보세요.',feedback:'맞아요. ‘선생님’이라는 호칭과 높임 표현으로 상대를 공손하게 대할 수 있어요.',
      compare:'‘당신’은 부부 사이, 문학, 광고 등에서 다른 느낌으로 쓰일 수 있어요. 항상 나쁜 말이라고 외우기보다 실제 관계와 문맥을 보세요. English you has no single all-purpose Korean equivalent.'
    },
    {
      title:'다른 사람 이야기로 바꾸기',setting:'내 일정에서 친구의 일정으로 화제가 바뀌어요. · 읽기 연습',
      lines:[['지우','저는 내일 쉬어요.','I am off tomorrow.'],['민수','수진 씨는요?','What about Sujin?'],['지우','수진 씨는 일해요.','Sujin is working.']],
      why:'주어를 생략할 수 있어도 화제가 바뀌는 순간에는 이름을 말하면 혼동이 줄어요. ‘수진 씨는요?’는 ‘수진 씨는 내일 어떻게 해요?’를 짧게 물은 말이에요.',
      question:'‘수진 씨는요?’에서 이름을 다시 말한 주된 이유는?',choices:['이제 수진의 일정을 물어서','한국어는 모든 문장에 이름이 꼭 필요해서'],answer:0,
      retry:'앞 문장은 지우의 일정이었고, 다음 질문은 다른 사람의 일정이에요.',feedback:'맞아요. 새 화제를 명확히 소개하기 위해 이름을 다시 말했어요.',
      compare:'“저는 쉬어요. 수진 씨는 일해요.”의 두 ‘는’은 서로 다른 상황을 나란히 보여 줘요. State the person again when the topic changes.'
    }
  );

  function render(panel, {listen, stop}) {
    panel.innerHTML = `
      <div class="study-intro"><h2>‘나’와 ‘너’, 언제 생략할까요?</h2>
        <p>영어에서는 보통 “Did <b lang="en">you</b> eat?”처럼 주어를 말해요. 한국어에서는 상대가 누구 이야기인지 알 수 있으면 “밥 먹었어?”만으로 충분해요. 이렇게 주어를 말하지 않는 것을 <b>주어 생략</b>이라고 해요.</p>
        <p lang="en" class="muted">Korean often omits subjects and objects that listeners can recover from context. It does not mean that Korean never uses pronouns.</p>
      </div>
      <div class="study-nav" role="group" aria-label="대화 상황">${scenes.map((scene,index)=>
        `<button type="button" data-scene="${index}">${scene.title}</button>`).join('')}</div>
      <section class="panel guide-unit" aria-label="대화와 뜻">
        <h3 id="omission-setting"></h3>
        <div class="pronoun-dialogue" aria-live="polite"></div>
        <p class="study-note" id="omission-why"></p>
        <details id="omission-compare"><summary>다르게 말하면 어떤 느낌일까요?</summary><p></p></details>
      </section>
      <section class="panel guide-unit"><h3>대화 이해하기</h3><p id="omission-question"></p>
        <div class="token-list" role="group" aria-labelledby="omission-question"></div>
        <p class="pronoun-feedback" role="status"></p>
      </section>
      <div class="quick-links"><a href="#guide/grammar/topic">‘는’으로 두 사람 비교하기 →</a>
        <a href="#guide/register">존댓말과 반말 연습 →</a></div>
      <small>참고 · <a href="https://web.mit.edu/pennjam/korean/college_korean/lesson_04.pdf" target="_blank" rel="noopener" lang="en">College Korean, Lesson 4: Omission of pronouns</a> · <a href="https://krdict.korean.go.kr/eng/dicMarinerSearch/search?mainSearchWord=%EB%8B%B9%EC%8B%A0" target="_blank" rel="noopener">한국어기초사전 — 당신의 쓰임</a></small>`;

    const buttons = panel.querySelectorAll('[data-scene]');
    const dialogue = panel.querySelector('.pronoun-dialogue');
    const choices = panel.querySelector('.token-list');
    const feedback = panel.querySelector('.pronoun-feedback');
    const comparison = panel.querySelector('#omission-compare');
    function selectScene(index) {
      stop();
      const scene = scenes[index];
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      panel.querySelector('#omission-setting').textContent = scene.setting;
      dialogue.innerHTML = scene.lines.map(([speaker,line,translation,clip])=>`
        <div class="pronoun-line"><strong>${speaker}</strong><div>${line}<small lang="en">${translation}</small></div>
        ${clip?`<button type="button" class="secondary" data-clip="${clip}" aria-label="${speaker}의 말 듣기: ${line}">듣기</button>`:''}</div>`).join('');
      dialogue.querySelectorAll('[data-clip]').forEach(button=>{
        button.onclick = ()=>listen('study/audio/omission-'+button.dataset.clip+'.wav');
      });
      panel.querySelector('#omission-why').textContent = scene.why;
      comparison.open = false;
      comparison.querySelector('p').textContent = scene.compare;
      panel.querySelector('#omission-question').textContent = scene.question;
      feedback.textContent = '';
      choices.replaceChildren();
      scene.choices.forEach((text,i)=>{
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.setAttribute('aria-pressed','false');
        button.onclick = ()=>{
          for (const option of choices.children) option.setAttribute('aria-pressed',String(option===button));
          feedback.textContent = i===scene.answer ? scene.feedback : scene.retry;
        };
        choices.append(button);
      });
    }
    buttons.forEach((button,i)=>button.onclick=()=>selectScene(i));
    selectScene(0);
  }
  return {render};
})();
