const Intonation = (() => {
  const units = [
    {
      title: ui("알려 주기와 물어보기", "Making a statement or asking a question"),
      intro: ui("친구에게 지금 출발한다고 알리거나, 친구가 지금 출발하는지 물어보세요.", "Tell a friend you’re leaving now, or ask whether they’re leaving now."),
      examples: [
        {id:'tell', translation:'I’m going now.', text:'지금 가요.', cue:ui("끝을 내려서 ↘", "Let your pitch fall at the end ↘"), meaning:ui("지금 간다는 소식을 알려 줘요.", "You are telling someone you are going now."), focus:'가요', shape:[45,54,50,36,17]},
        {id:'ask', translation:'Are you going now?', text:'지금 가요?', cue:ui("끝을 올려서 ↗", "Let your pitch rise at the end ↗"), meaning:ui("지금 가는지 상대에게 확인해요.", "You are asking someone if they are going now."), focus:'가요', shape:[38,45,38,54,80]}
      ],
      note:ui("여기서는 같은 “-요” 문장의 끝만 바꿔 연습해요. 질문의 억양은 질문 종류와 말하는 태도에 따라 달라져요. 모든 질문의 끝이 올라가는 것은 아니에요.", "Practice changing the pitch at the end of the same -요 sentence. Question intonation varies with the kind of question and the speaker’s attitude."),
      quiz:{clip:'ask', question:ui("이 소리는 어떤 뜻으로 들리나요?", "What does the speaker mean?"), choices:[ui("지금 가는지 물어봐요.", "They are asking whether someone is going now."),ui("지금 간다고 알려 줘요.", "They are saying they are going now.")], answer:0,
        reason:ui("끝을 올린 “지금 가요?”로, 상대가 지금 가는지 확인하는 예시예요.", "The rising ending in 지금 가요? (Are you going now?) checks whether the listener is leaving.")}
    },
    {
      title: ui("누가, 무엇을 강조할까?", "Emphasizing who or what"),
      intro: ui("같은 문장이라도 알고 싶은 정보에 맞춰 두드러지게 말하는 부분이 달라질 수 있어요.", "In the same sentence, you can emphasize different words depending on which information matters."),
      examples:[
        {id:'person',translation:'I ordered tea.',text:'제가 차를 주문했어요.',cue:ui("‘제가’를 두드러지게", "Emphasize 제가 (I)"),meaning:ui("“누가 차를 주문했어요?”에 답해요.", "This answers 누가 차를 주문했어요? (Who ordered tea?)"),focus:'제가',shape:[80,68,42,37,22]},
        {id:'object',translation:'I ordered tea.',text:'제가 차를 주문했어요.',cue:ui("‘차를’을 두드러지게", "Emphasize 차를 (tea)"),meaning:ui("“뭘 주문했어요?”에 답해요.", "This answers 뭘 주문했어요? (What did you order?)"),focus:'차를',shape:[36,40,82,54,22]}
      ],
      note:ui("강조할 때는 높낮이, 길이, 소리의 세기가 함께 달라질 수 있어요. 단어에 항상 붙어 있는 고정 강세와 구별해서, 이 대화에서 무엇을 짚는지 생각해 보세요.", "Emphasis can change pitch, duration and loudness. Listen for which information this conversation highlights, as distinct from fixed word stress."),
      quiz:{clip:'object',question:ui("두드러진 부분과 어울리는 질문을 골라 보세요.", "Choose the question that fits the emphasized words."),choices:[ui("누가 주문했어요?", "누가 주문했어요? (Who ordered?)"),ui("무엇을 주문했어요?", "무엇을 주문했어요? (What did you order?)")],answer:1,
        reason:ui("이 예시는 ‘차를’을 두드러지게 말해요. 무엇을 주문했는지 알려 주는 답이에요.", "This speaker emphasizes 차를 (tea), answering what was ordered.")}
    },
    {
      title: ui("뜻이 이어지는 덩어리", "Grouping words into phrases"),
      intro: ui("긴 문장을 뜻이 이어지는 부분으로 나누어 말해 보세요.", "Break a long sentence into groups of words that make sense together."),
      examples:[
        {id:'chunks',translation:'Today, I’m studying at home.',text:'오늘은 / 집에서 / 공부해요.',cue:ui("세 덩어리로 연습", "Practice in three groups"),meaning:ui("오늘의 상황 → 장소 → 하는 일을 차례로 말해요.", "Say the time, then the place, then the action."),focus:'집에서',shape:[48,63,40,57,22]},
        {id:'smooth',translation:'I’m studying at home today.',text:'오늘은 집에서 공부해요.',cue:ui("조금 더 자연스럽게 이어서", "Connect the groups more smoothly"),meaning:ui("익숙해지면 덩어리 사이의 멈춤을 줄여 말해요.", "Shorten the pauses between the groups as the sentence becomes familiar."),focus:'공부해요',shape:[44,56,40,50,20]}
      ],
      note:ui("빗금은 연습할 때 잠깐 쉬는 자리예요. 실제 글에는 넣지 않아요. 문장 길이와 말하는 속도에 따라 묶는 위치도 바뀔 수 있어요.", "Slashes show where to pause in practice. Omit them when writing the sentence. Grouping can change with sentence length and speaking speed."),
      quiz:{clip:'chunks',question:ui("빗금으로 나눈 부분은 무엇을 연습하기 위한 걸까요?", "What are the groups separated by slashes for?"),choices:[ui("뜻이 이어지는 부분끼리 묶어 말하기", "Say related words together."),ui("모든 단어의 첫 음절을 세게 말하기", "Stress the first syllable of every word.")],answer:0,
        reason:ui("단어마다 힘을 주기보다 뜻이 이어지는 덩어리를 소리 내어 읽는 연습이에요.", "Read each group as one unit of meaning.")}
    }
  ];

  function render(panel,{listen,stop}) {
    panel.innerHTML = `
      <div class="study-intro"><h2>${ui("한국어의 강세와 억양", "Korean stress and intonation")}</h2>
        <p>${ui("현대 서울말에서는 영어처럼 단어마다 정해진 강세 위치를 외우기보다 <b>문장 끝의 높낮이, 강조하는 말, 뜻을 묶는 리듬</b>을 익혀 보세요. 일부 지역 방언에는 단어를 구별하는 높낮이가 있어요.", "In modern Seoul Korean, listen for <b>pitch at the end of a sentence, emphasis and the rhythm of meaningful groups</b>. In some regional varieties, pitch can distinguish words.")}</p>
      </div>
      <div class="study-nav" role="group" aria-label="${ui("억양 연습 주제", "Intonation topics")}">${units.map((unit,index)=>
        `<button type="button" data-unit="${index}">${unit.title}</button>`).join('')}</div>
      <p id="tone-intro"></p><div id="tone-examples" class="tone-examples"></div>
      <p class="study-note" id="tone-note"></p>
      <section class="panel guide-unit"><h3>${ui("듣고 뜻 고르기", "Listen and choose the meaning")}</h3><p id="tone-question"></p>
        <button type="button" class="secondary" id="tone-play">${ui("▷ 문제 듣기", "▷ Listen")}</button>
        <div class="token-list" id="tone-choices" role="group" aria-labelledby="tone-question"></div>
        <p role="status" id="tone-result"></p>
      </section>
      <section class="panel guide-unit"><h3>${ui("따라 말하기", "Repeat after the audio")}</h3>
        <p>${ui("예시를 듣고, 숨을 편하게 내쉬며 같은 문장을 말해 보세요. 끝소리가 올라가는지 내려가는지, 어떤 말이 두드러지는지 비교해 보세요.", "Listen and say the sentence on an easy breath. Compare whether the pitch rises or falls at the end and which words stand out.")}</p>
        <p>${ui("높낮이 표시는 이해를 돕는 개략도예요. 음원은 차이를 쉽게 듣도록 조절한 합성 연습 음성이에요.", "The diagrams show approximate pitch movement. The practice audio uses synthetic voices adjusted to make the differences easier to hear.")}</p>
      </section>
      <section class="panel guide-unit"><h3>${ui("악센트·강조·억양을 구별해요", "Distinguish word stress, emphasis and intonation")}</h3>
        <p lang="en" class="muted">A word’s fixed stress pattern, emphasis in a conversation, and a sentence’s pitch movement are different things.</p>
        <details><summary>${ui("단어의 고정 강세와 문장의 강조", "Fixed word stress and sentence emphasis")}</summary><p>${ui("영어 단어의 특정 음절을 외우듯 한국어 단어마다 한 음절에 큰 힘을 주는 방식으로 연습하지 않아도 돼요. 현대 서울말을 배울 때는 문장 안에서 어떤 정보가 중요한지, 말끝을 어떻게 맺는지 먼저 들어 보세요.", "English learners often memorize which syllable to stress in each word. In modern Seoul Korean, start by listening for which information stands out and how the sentence ends.")}</p><p>${ui("“제가 주문했어요”에서 제가를 두드러지게 말하면 주문한 사람이 나라는 점을 짚어요. 어떤 상황에서도 제가를 항상 같은 세기로 읽는 규칙은 아니에요.", "In <span lang='ko'>제가 주문했어요.</span> (I placed the order.), emphasize 제가 to identify yourself as the one who ordered. Whether to emphasize it depends on the conversation.")}</p></details>
        <details><summary>${ui("물음표가 있다고 항상 올리지는 않아요", "Questions can rise or fall")}</summary><p>${ui("“지금 가요?”처럼 맞는지 확인하는 질문은 끝을 올려 연습하기 좋아요. “어디 가요?” 같은 의문사 질문은 말하는 상황과 태도에 따라 끝이 내려갈 수도 있어요. 억양 하나만으로 뜻을 단정하지 말고 말끝과 문맥도 함께 들어요.", "Practice rising pitch with a yes/no question such as <span lang='ko'>지금 가요?</span> (Are you going now?). A question with a question word, such as <span lang='ko'>어디 가요?</span> (Where are you going?), can end with falling pitch. Consider the ending and context together.")}</p><p lang="en" class="muted">A yes/no question often rises, but questions with who, what or where do not always rise.</p></details>
        <details><summary>${ui("끊어 읽으면 뜻을 따라가기 쉬워요", "Read in meaningful groups")}</summary><p>${ui("“저는 / 내일 오후에 / 친구와 / 도서관에서 공부할 거예요.”처럼 처음에는 의미 단위로 연습해요. “도서관 / 에서”처럼 명사와 조사를 따로 떼기보다 “도서관에서”를 한 덩어리로 말해 보세요.", "Practice in groups: <span lang='ko'>저는 / 내일 오후에 / 친구와 / 도서관에서 공부할 거예요.</span> (Tomorrow afternoon I’m going to study at the library with a friend.) Keep 도서관 and its particle 에서 together.")}</p><p lang="en" class="muted">Keep particles with their nouns; shorten the pauses as the sentence becomes familiar.</p></details>
        <details><summary>${ui("지역에 따라 들리는 높낮이가 달라요", "Pitch patterns vary by region")}</summary><p>${ui("경상도 일부 지역어 등에는 단어를 구별하는 높낮이 체계가 있어요. 이를 현대 서울말과 같은 방식으로만 설명할 수는 없어요. 지역과 화자의 말투를 잘못된 발음으로 단정하지 말고, 지금 연습하는 발음 모델이 무엇인지 구별해요.", "In some Gyeongsang varieties, pitch patterns can distinguish words. Those systems differ from modern Seoul Korean, the variety modeled in this lesson.")}</p><p lang="en" class="muted">Regional varieties have their own sound patterns; this lesson focuses on modern Seoul Korean.</p></details>
      </section>
      <div class="quick-links"><a href="#guide/liaison">${ui("받침 이어 읽기 →", "Connected pronunciation")}</a><a href="#guide/pronouns">${ui("주어를 생략하는 대화 →", "Omitting subjects in conversation")}</a></div>
      <small>${ui('참고 · ','References: ')}<a href="https://www.korean.go.kr/nkview/nknews/200404/69_5.html" target="_blank" rel="noopener">${ui("국립국어원 서울말의 억양", "National Institute of Korean Language: Seoul intonation")}</a> ·
        <a href="https://linguistics.ucla.edu/people/jun/Jun_JPR.pdf" target="_blank" rel="noopener">${ui("Jun 한국어 운율 연구", "Jun: Korean prosody research")}</a></small>`;
    const buttons=panel.querySelectorAll('[data-unit]');
    const choices=panel.querySelector('#tone-choices');
    const result=panel.querySelector('#tone-result');
    function show(index) {
      stop();
      const unit=units[index];
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      panel.querySelector('#tone-intro').textContent=unit.intro;
      panel.querySelector('#tone-note').textContent=unit.note;
      panel.querySelector('#tone-question').textContent=unit.quiz.question;
      panel.querySelector('#tone-examples').innerHTML=unit.examples.map(example=>{
        const [before,after]=example.text.split(example.focus);
        return `<article class="panel"><h3>${example.cue}</h3>
          <p class="tone-sentence" lang="ko">${before}<mark>${example.focus}</mark>${after}</p>${LingoUI.en?`<p class="muted" lang="en">${example.translation}</p>`:""}
          <div class="tone-chart" aria-hidden="true">${example.shape.map(height=>`<span style="--tone-height:${height}%"></span>`).join('')}</div>
          <p>${example.meaning}</p><button type="button" data-voice="${example.id}">${ui("▷ 예시 듣기", "▷ Listen to the example")}</button></article>`;
      }).join('');
      panel.querySelectorAll('[data-voice]').forEach(button=>{
        button.onclick=()=>listen('study/audio/tone-'+button.dataset.voice+'.wav');
      });
      choices.replaceChildren();
      result.textContent='';
      unit.quiz.choices.forEach((text,i)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=text;
        button.disabled=true;
        button.onclick=()=>{
          for(const option of choices.children)option.setAttribute('aria-pressed',String(option===button));
          result.textContent=i===unit.quiz.answer?ui("맞아요. ", "Correct. ")+unit.quiz.reason:ui("다시 들어 보세요. ", "Listen again. ")+unit.quiz.reason;
        };
        choices.append(button);
      });
      panel.querySelector('#tone-play').onclick=()=>{
        listen('study/audio/tone-'+unit.quiz.clip+'.wav');
        for(const button of choices.children)button.disabled=false;
      };
    }
    buttons.forEach((button,i)=>button.onclick=()=>show(i));
    show(0);
  }
  return {render};
})();
