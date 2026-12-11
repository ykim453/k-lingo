const Pronouns = (() => {
  const scenes = [
    {
      title: '밥 먹었어?',
      setting: ui("점심시간에 지우가 친구 민수에게 말을 걸어요.", "Jiwoo talks to their friend Minsu at lunch."),
      lines: [
        ['지우', '밥 먹었어?', 'Did you eat?', 'meal-1'],
        ['민수', '응, 먹었어.', 'Yes, I ate.', 'meal-2']
      ],
      why: ui("질문에서 밥을 먹은 사람은 말을 듣는 민수예요. 대답에서도 민수가 자기 얘기를 하고 있어요. 서로 누구 얘기인지 알아서 ‘너’와 ‘나’를 빼고 말할 수 있어요.", "Minsu is the listener and the person Jiwoo is asking about. In the reply, Minsu is talking about himself. Both speakers know who ate, so they can leave out 너 (you) and 나 (I)."),
      question: ui("“응, 먹었어.”에서 밥을 먹은 사람은 누구예요?", "Who ate in the reply 응, 먹었어. (Yes, I ate.)?"),
      choices: [ui("질문한 지우", "Jiwoo, who asked"), ui("대답한 민수", "Minsu, who answered")], answer: 1,
      retry: ui("지우는 친구가 밥을 먹었는지 물었어요. 누가 자기 일에 대해 대답했는지 다시 보세요.", "Jiwoo asked whether their friend had eaten. Look at who answered about themselves."),
      feedback: ui("맞아요. 민수가 “응, (나) 먹었어.”라고 대답한 거예요.", "Correct. Minsu is saying 응, (나) 먹었어. (Yes, I ate.)"),
      compare: ui("“나는 벌써 먹었어. 너는 밥 먹었어?”도 자연스러워요. 이번에는 ‘나는’과 ‘너는’을 말해서 두 사람의 상황을 나란히 놓아요.", "나는 벌써 먹었어. 너는 밥 먹었어? (I already ate. Did you eat?) also sounds natural. Saying 나는 and 너는 puts the two people’s situations side by side.")
    },
    {
      title: '어디 가요?',
      setting: ui("수업이 끝난 뒤 선생님과 학생이 인사를 나눠요.", "A teacher and student say goodbye after class."),
      lines: [
        ['선생님', '어디 가요?', 'Where are you going?', 'home-1'],
        ['학생', '집에 가요.', 'I’m going home.', 'home-2']
      ],
      why: ui("두 문장의 ‘가요’는 똑같아요. 선생님이 학생에게 직접 물었고 학생이 자기 행선지를 답했기 때문에, 누구를 뜻하는지 대화에서 알 수 있어요.", "Both lines use 가요 (go). The teacher asks the student directly, and the student replies about their own destination. The situation tells you who is going."),
      question: ui("이번에는 학생이 선생님의 행선지를 궁금해해요. 공손하게 되묻는 말은 어느 쪽이에요?", "Now the student wants to ask where the teacher is going. Which reply is polite?"),
      choices: [ui("선생님은 어디 가세요?", "선생님은 어디 가세요? (Where are you going, teacher?)"), ui("너는 어디 가?", "너는 어디 가? (Where are you going? Casual.)")], answer: 0,
      retry: ui("‘너’와 반말은 가까운 친구 사이에서 자연스러워요. 선생님을 부르는 말과 공손한 말끝을 찾아보세요.", "너 and casual speech are natural between close friends. Look for a title and a polite ending you can use with a teacher."),
      feedback: ui("맞아요. ‘선생님’이라는 호칭으로 이제 누구의 행선지를 묻는지 분명히 했어요.", "Correct. The title 선생님 makes it clear you are now asking about the teacher’s destination."),
      compare: ui("서로 마주 보고 있고 상대가 분명하면 “어디 가세요?”라고만 물어도 자연스러워요. ‘선생님은’을 넣으면 화제가 선생님 쪽으로 옮겨가요.", "If you’re face to face and the listener is clear, 어디 가세요? (Where are you going?) is enough. Adding 선생님은 explicitly shifts the topic to the teacher.")
    },
    {
      title: '제가 할게요',
      setting: ui("카페에서 일행 중 한 명이 주문하러 가야 해요.", "At a café, one person in the group needs to go order."),
      lines: [
        ['지우', '누가 주문할까요?', 'Who will order?', 'cafe-1'],
        ['민수', '제가 할게요.', 'I’ll do it.', 'cafe-2']
      ],
      why: ui("이번 질문에서 알고 싶은 건 주문할 사람이에요. 민수가 ‘제가’를 말하면 여러 사람 가운데 자신이 하겠다는 뜻이 또렷해져요.", "The question asks who will order. Minsu says 제가 (I, politely) to single himself out from the group."),
      question: ui("민수가 자기가 주문하겠다고 나섰어요. 주문할 사람을 직접 짚는 대답은 어느 쪽이에요?", "Minsu volunteers to order. Which reply says who will do it?"),
      choices: [ui('제가 할게요.', '제가 할게요. (I’ll do it.)'), ui('뭘 주문할까요?', '뭘 주문할까요? (What should we order?)')], answer: 0,
      retry: ui("“뭘 주문할까요?”는 메뉴를 묻는 말이에요. 주문할 사람을 알려 주는 답을 골라 보세요.", "뭘 주문할까요? (What should we order?) asks about the menu. Choose the reply that identifies the person who will order."),
      feedback: ui("맞아요. ‘제가’가 주문할 사람을 알려 줘요.", "Correct. 제가 (I) identifies the person who will order."),
      compare: ui("이 자리에서는 “할게요!”도 자연스러워요. 직접 나서는 상황이 의미를 채워 줘요. “제가 할게요!”는 ‘제가’라는 정보를 말로도 짚어 줘요.", "할게요! (I’ll do it!) also works here. The act of volunteering makes the subject clear. 제가 할게요! explicitly says who will do it.")
    },
    {
      title: '누가 먼저 갔어?',
      setting: ui("민수와 유나 두 사람의 이야기가 나오고 있어요.", "The speakers are talking about two people, Minsu and Yuna."),
      lines: [
        ['지우', '민수랑 유나는 어디 있어?', 'Where are Minsu and Yuna?', 'who-1'],
        ['수진', '한 명은 먼저 갔어.', 'One of them already left.', 'who-2'],
        ['지우', '누가 먼저 갔어?', 'Who left first?', 'who-3'],
        ['수진', '유나가 먼저 갔어.', 'Yuna left first.', 'who-4']
      ],
      why: ui("‘한 명’만으로는 민수인지 유나인지 알 수 없어요. 그래서 지우가 ‘누가?’라고 다시 묻고, 수진이 이름을 밝혀요.", "한 명 (one person) could mean either Minsu or Yuna. Jiwoo asks 누가? (Who?) and Sujin gives the name."),
      question: ui("“한 명은 먼저 갔어.”까지만 들었어요. 먼저 간 사람이 누구인지 알 수 있나요?", "You heard 한 명은 먼저 갔어. (One of them left first.) Can you tell who left?"),
      choices: [ui("민수라고 알 수 있어요.", "Yes, it was Minsu."), ui("아직 몰라서 다시 물어요.", "You can’t tell yet, so ask.")], answer: 1,
      retry: ui("대화에는 민수와 유나가 모두 나왔어요. ‘한 명’이라는 말에는 이름이 들어 있지 않아요.", "Both Minsu and Yuna were mentioned. 한 명 just means one person."),
      feedback: ui("맞아요. 짐작하기 어려우면 “누가 먼저 갔어?”라고 확인하면 돼요.", "Correct. Ask 누가 먼저 갔어? (Who left first?) when the identity is unclear."),
      compare: ui("유나 이야기만 하던 중이라면 “먼저 갔어.”만으로도 통할 수 있어요. 같은 말이라도 바로 앞에서 누구 이야기를 했는지에 따라 달라져요.", "If you were only talking about Yuna, 먼저 갔어. (She left first.) might be clear by itself. What you can leave out depends on who was just mentioned.")
    }
  ];
  scenes.push(
    {
      title:ui("무엇을 생략했을까?", "What was left out?"), setting:ui("친구가 읽고 있는 책을 가리키며 물어요. · 읽기 연습", "A friend points to the book being read and asks a question. · Reading practice"),
      lines:[['민수','이 책 읽었어?','Have you read this book?'],['지우','응, 읽었어. 재미있더라.','Yes, I have. It was interesting.']],
      why:ui("대답의 “읽었어”에는 ‘나’뿐 아니라 ‘이 책을’도 나오지 않아요. 바로 앞 질문과 눈앞의 책이 정보를 채워 줘요. 한국어는 문맥이 분명하면 목적어도 생략할 수 있어요.", "In the reply 읽었어 (read), both 나 (I) and 이 책을 (this book) are omitted. The previous question and the book itself supply them. Korean can leave out an object when the context makes it clear."),
      question:ui("지우의 “읽었어”에서 문맥으로 알 수 있는 내용은?", "What can you infer from Jiwoo’s reply 읽었어 (read)?"),choices:[ui("지우가 이 책을 읽었어요.", "Jiwoo has read this book."),ui("민수가 모든 책을 읽었어요.", "Minsu has read all the books.")],answer:0,
      retry:ui("누가 대답하고 있고, 바로 앞에서 어떤 책을 물었는지 살펴보세요.", "Look at who answers and which book the preceding question is about."),feedback:ui("맞아요. “(나는 이 책을) 읽었어.”라는 뜻을 문맥이 채워 줘요.", "Correct. The context fills in “I” and “this book” in (나는 이 책을) 읽었어."),
      compare:ui("새로운 책으로 화제를 바꾸면 “그 책 말고 이 책은 읽었어?”처럼 대상을 다시 밝혀요. Omitted words must still be recoverable from context.", "If you switch to another book, name it again: 그 책 말고 이 책은 읽었어? (How about this book instead? Have you read it?) Listeners need to be able to infer omitted information.")
    },
    {
      title:ui("‘당신’이면 공손할까?", "Is 당신 a polite way to say you?"),setting:ui("처음 만난 사람에게 연락처를 물어요. · 읽기 연습", "A staff member asks a visitor for their contact information. · Reading practice"),
      lines:[['직원','성함이 어떻게 되세요?','May I have your name?'],['손님','김민수예요.','I am Kim Minsu.'],['직원','연락처도 알려 주시겠어요?','Could you also give me your contact number?']],
      why:ui("영어의 your를 매번 ‘당신의’로 옮기지 않아도 누구의 이름과 연락처인지 알아요. ‘당신’은 처음 만난 사람에게 두루 쓰는 공손한 호칭이 아니며, 관계와 말투에 따라 거리감이나 대립감을 줄 수 있어요.", "The context tells you whose name and number are being requested. A literal translation of every “your” as 당신의 can sound distant or confrontational, especially with strangers."),
      question:ui("처음 만난 선생님의 이름을 공손히 확인하려면?", "How would you politely ask the name of a teacher you just met?"),choices:[ui("선생님, 성함이 어떻게 되세요?", "선생님, 성함이 어떻게 되세요? (May I have your name, teacher?)"),ui("너 이름이 뭐야?", "너 이름이 뭐야? (What’s your name? Casual.)")],answer:0,
      retry:ui("처음 만난 선생님에게 맞는 호칭과 말끝을 함께 골라 보세요.", "Choose a title and ending appropriate for a teacher you just met."),feedback:ui("맞아요. ‘선생님’이라는 호칭과 높임 표현으로 상대를 공손하게 대할 수 있어요.", "Correct. The title 선생님 and the respectful wording make the question polite."),
      compare:ui("‘당신’은 부부 사이, 문학, 광고 등에서 다른 느낌으로 쓰일 수 있어요. 항상 나쁜 말이라고 외우기보다 실제 관계와 문맥을 보세요. English you has no single all-purpose Korean equivalent.", "당신 can sound different between spouses, in literature or in ads. The relationship and context matter. English “you” has several possible equivalents in Korean.")
    },
    {
      title:ui("다른 사람 이야기로 바꾸기", "Switching to another person"),setting:ui("내 일정에서 친구의 일정으로 화제가 바뀌어요. · 읽기 연습", "The conversation moves from one person’s schedule to a friend’s. · Reading practice"),
      lines:[['지우','저는 내일 쉬어요.','I am off tomorrow.'],['민수','수진 씨는요?','What about Sujin?'],['지우','수진 씨는 일해요.','Sujin is working.']],
      why:ui("주어를 생략할 수 있어도 화제가 바뀌는 순간에는 이름을 말하면 혼동이 줄어요. ‘수진 씨는요?’는 ‘수진 씨는 내일 어떻게 해요?’를 짧게 물은 말이에요.", "Naming someone can prevent confusion when the topic changes. 수진 씨는요? (What about Sujin?) is short for 수진 씨는 내일 어떻게 해요? (What is Sujin doing tomorrow?)"),
      question:ui("‘수진 씨는요?’에서 이름을 다시 말한 주된 이유는?", "Why does the speaker say Sujin’s name in 수진 씨는요? (What about Sujin?)?"),choices:[ui("이제 수진의 일정을 물어서", "The question is now about Sujin’s plans."),ui("한국어는 모든 문장에 이름이 꼭 필요해서", "Every Korean sentence requires a name.")],answer:0,
      retry:ui("앞 문장은 지우의 일정이었고, 다음 질문은 다른 사람의 일정이에요.", "The previous sentence was about Jiwoo’s schedule. The next question is about someone else."),feedback:ui("맞아요. 새 화제를 명확히 소개하기 위해 이름을 다시 말했어요.", "Correct. The speaker names Sujin to introduce the new topic."),
      compare:ui("“저는 쉬어요. 수진 씨는 일해요.”의 두 ‘는’은 서로 다른 상황을 나란히 보여 줘요. State the person again when the topic changes.", "저는 쉬어요. 수진 씨는 일해요. (I’m off. Sujin is working.) The two uses of 는 put the two situations side by side. Say who you mean when the topic changes.")
    }
  );

  const speakers = {'지우':'Jiwoo','민수':'Minsu','선생님':'Teacher','학생':'Student','수진':'Sujin','직원':'Staff member','손님':'Visitor'};
  function render(panel, {listen, stop}) {
    panel.innerHTML = `
      <div class="study-intro"><h2>${ui("‘나’와 ‘너’, 언제 생략할까요?", "When can you leave out I and you?")}</h2>
        <p>${ui("영어에서는 보통 “Did <b lang=\"en\">you</b> eat?”처럼 주어를 말해요. 한국어에서는 상대가 누구 이야기인지 알 수 있으면 “밥 먹었어?”만으로 충분해요. 이렇게 주어를 말하지 않는 것을 <b>주어 생략</b>이라고 해요.", "English usually states the subject, as in “Did <b>you</b> eat?” In Korean, <span lang='ko'>밥 먹었어?</span> (Did you eat?) is enough if the listener already knows who you mean. This is called <b>subject omission</b>.")}</p>
        <p lang="en" class="muted">Korean often omits subjects and objects that listeners can recover from context. It does not mean that Korean never uses pronouns.</p>
      </div>
      <div class="study-nav" role="group" aria-label="${ui("대화 상황", "Conversation scenarios")}">${scenes.map((scene,index)=>
        `<button type="button" data-scene="${index}">${scene.title}${LingoUI.en&&index<4?`<small class="guide-tab-gloss" lang="en">${scene.lines[index===3?2:index===2?1:0][2]}</small>`:""}</button>`).join('')}</div>
      <section class="panel guide-unit" aria-label="${ui("대화와 뜻", "Dialogue and translation")}">
        <h3 id="omission-setting"></h3>
        <div class="pronoun-dialogue" aria-live="polite"></div>
        <p class="study-note" id="omission-why"></p>
        <details id="omission-compare"><summary>${ui("다르게 말하면 어떤 느낌일까요?", "How does the meaning change with different wording?")}</summary><p></p></details>
      </section>
      <section class="panel guide-unit"><h3>${ui("대화 이해하기", "Check your understanding")}</h3><p id="omission-question"></p>
        <div class="token-list" role="group" aria-labelledby="omission-question"></div>
        <p class="pronoun-feedback" role="status"></p>
      </section>
      <div class="quick-links"><a href="#guide/grammar/topic">${ui("‘는’으로 두 사람 비교하기 →", "Compare two people with 는")}</a>
        <a href="#guide/register">${ui("존댓말과 반말 연습 →", "Practice polite and casual speech")}</a></div>
      <small>${ui('참고 · ','References: ')}<a href="https://web.mit.edu/pennjam/korean/college_korean/lesson_04.pdf" target="_blank" rel="noopener" lang="en">College Korean, Lesson 4: Omission of pronouns</a> · <a href="https://krdict.korean.go.kr/eng/dicMarinerSearch/search?mainSearchWord=%EB%8B%B9%EC%8B%A0" target="_blank" rel="noopener">${ui("한국어기초사전 — 당신의 쓰임", "Korean-English Learners’ Dictionary: 당신")}</a></small>`;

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
        <div class="pronoun-line"><strong>${ui(speaker,speakers[speaker])}</strong><div><span lang="ko">${line}</span><small lang="en">${translation}</small></div>
        ${clip?`<button type="button" class="secondary" data-clip="${clip}" aria-label="${ui(speaker+'의 말 듣기: '+line,'Listen to '+speakers[speaker]+': '+translation)}">${ui('듣기','Listen')}</button>`:''}</div>`).join('');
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
