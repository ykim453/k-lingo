const WordOrder = (() => {
  const roles = {S:ui("주어", "Subject"), V:ui("동사", "Verb"), O:ui("목적어", "Object"),T:ui("시간", "Time"),L:ui("장소", "Place"),M:ui("꾸미는 말", "Modifier"),N:ui("명사", "Noun"),P:ui("서술어", "Predicate")};
  const units = [
    {
      label:ui("동사의 자리", "Verb position"), title:ui("무엇을 읽는지, 언제 알 수 있을까요?", "When do you find out what Minji is reading?"),
      examples:[{
        en:[['Minji','S'],['reads','V'],['a book.','O']],
        ko:[['민지가','S'],['책을','O'],['읽어요.','V']],
        why:ui("영어에서는 Minji 다음에 행동(reads)이 나와요. 한국어에서는 민지가 무엇을 읽는지(책을) 먼저 말하고, 마지막에 행동(읽어요)을 말해요.", "In English, the action “reads” comes after “Minji.” Korean gives the object 책을 (a book) first and ends with 읽어요 (reads).")
      }],
      drill:{kind:'build', en:'Sua drinks juice.', prompt:ui("수아가 무엇을 마시는지 말해 보세요.", "Say what Sua is drinking."),
        bank:['마셔요','주스를','수아가'], basic:[2,1,0], other:[1,2,0],
        ok:ui("‘수아가’는 마시는 사람, ‘주스를’은 마시는 대상이에요. 행동인 ‘마셔요’가 마지막에 왔어요.", "수아가 identifies the person drinking. 주스를 is the object, juice. 마셔요 (drinks) comes last."),
        alt:ui("‘주스를 수아가 마셔요’도 가능해요. 주스를 먼저 꺼내 말한 순서예요. 기본 어순은 ‘수아가 주스를 마셔요’예요.", "주스를 수아가 마셔요 also works when you bring up the juice first. The basic order is 수아가 주스를 마셔요. Both mean “Sua drinks juice.”")}
    },
    {
      label:ui("조사와 어순", "Particles and word order"), title:ui("누가 누구를 도와요?", "Who helps whom?"),
      examples:[
        {label:ui("기본 문장", "Basic order"), en:[['Yuna','S'],['helps','V'],['Minho.','O']],
          ko:[['유나가','S'],['민호를','O'],['도와요.','V']],
          why:ui("‘유나가’의 가는 돕는 사람을, ‘민호를’의 를은 도움을 받는 사람을 표시해요.", "가 in 유나가 marks the person helping. 를 in 민호를 marks the person receiving help.")},
        {label:ui("자리 바꾸기", "Change the order"), en:[['Yuna','S'],['helps','V'],['Minho.','O']],
          ko:[['민호를','O'],['유나가','S'],['도와요.','V']],
          why:ui("‘그럼 민호는 누가 도와요?’에 이렇게 답할 수 있어요. 민호를 앞에 두어도 ‘를’이 그대로 붙어 있으니 돕는 사람은 여전히 유나예요.", "This can answer 그럼 민호는 누가 도와요? (Then who helps Minho?) Moving 민호를 to the front keeps 를 attached, so Yuna is still the one helping.")},
        {label:ui("조사 바꾸기", "Change the particles"), en:[['Minho','S'],['helps','V'],['Yuna.','O']],
          ko:[['유나를','O'],['민호가','S'],['도와요.','V']],
          why:ui("기본 문장과 이름 순서는 같은데, 이번에는 유나에 ‘를’, 민호에 ‘가’가 붙었어요. 돕는 사람이 민호로 바뀌어서 영어에서도 두 이름의 자리를 바꿔요.", "The names are in the same order as in the basic example. Now 를 is attached to Yuna and 가 to Minho, so Minho is the one helping. The English names switch positions to express this.")}
      ],
      drill:{kind:'choose', prompt:ui("“지수를 준호가 도와요.” 도움을 받는 사람은 누구예요?", "In 지수를 준호가 도와요. (Junho helps Jisu.), who receives help?"), choices:[ui("지수", "지수 (Jisu)"),ui("준호", "준호 (Junho)")],
        ok:ui("맞아요. ‘지수’에 ‘를’이 붙어서 도움을 받는 사람이에요. 영어로는 “Junho helps Jisu.”예요.", "Correct. 를 marks Jisu as the person receiving help."),
        retry:ui("‘준호가’의 ‘가’는 돕는 사람을 표시해요. 도움을 받는 사람에게는 어떤 조사가 붙었나요?", "가 in 준호가 marks the person helping. Which particle marks the person receiving help?")}
    },
    {
      label:ui("목적어 없는 문장", "Sentences without an object"), title:ui("주어 다음에 바로 동사가 올 때도 있어요", "A verb can follow the subject directly"),
      examples:[{en:[['The baby','S'],['sleeps.','V']], ko:[['아기가','S'],['자요.','V']],
        why:ui("‘자다’는 무엇을 자는지 말할 필요가 없는 동사예요. 두 언어 모두 이 문장에서는 주어 다음에 바로 동사가 와요.", "자다 (to sleep) takes no object here. In both languages, the verb follows the subject directly.")}],
      drill:{kind:'build', en:'The child laughs.', prompt:ui("누가 웃는지 두 낱말로 말해 보세요.", "Use two words to say who is laughing."),
        bank:['웃어요','아이가'], basic:[1,0], ok:ui("‘아이가 웃어요.’는 주어와 동사만으로 뜻이 통해요. 목적어를 더할 필요가 없어요.", "아이가 웃어요. (The child laughs.) is complete with a subject and a verb.")}
    }
  ];
  units.push(
    {label:ui("시간과 장소", "Time and place"),title:ui("언제, 어디서 하는지도 붙여요", "Add when and where an action happens"),examples:[
      {en:[['I','S'],['study','V'],['Korean','O'],['at the library','L'],['today.','T']],ko:[['저는','S'],['오늘','T'],['도서관에서','L'],['한국어를','O'],['공부해요.','V']],why:ui("시간과 장소를 동사 앞에 두면 자연스럽게 문장을 넓힐 수 있어요. “오늘 저는 도서관에서 한국어를 공부해요”도 가능해요. 시간·장소의 순서는 문맥에 따라 바뀌지만 서술어는 보통 끝에 와요.", "Add time and place before the verb. 오늘 저는 도서관에서 한국어를 공부해요. (Today I study Korean at the library.) is also possible. Time and place can move with context, and the predicate usually stays last.")}
    ],drill:{kind:'build',en:'I read a book at home.',prompt:ui("사람, 장소, 대상, 행동 순서로 만들어 보세요.", "Build the sentence in this order: person, place, object, action."),bank:['읽어요','집에서','저는','책을'],basic:[2,1,3,0],other:[1,2,3,0],ok:ui("저는 / 집에서 / 책을 / 읽어요. 영어의 at home과 달리 한국어는 명사 ‘집’ 뒤에 ‘에서’를 붙여요.", "저는 / 집에서 / 책을 / 읽어요. (I read a book at home.) In Korean, attach 에서 after 집 (home) to mark the place."),alt:ui("집에서 / 저는 / 책을 / 읽어요도 가능해요. 장소를 먼저 꺼내 말했고, 동사는 끝에 있어요.", "집에서 / 저는 / 책을 / 읽어요. (I read a book at home.) also works. The place comes first and the verb stays last.")}},
    {label:ui("꾸미는 말의 자리", "Modifier position"),title:ui("어떤 책인지 먼저 말해요", "Say which book before naming it"),examples:[
      {label:ui("문장으로 꾸미기", "Modify with a clause"),en:[['the book','N'],['that I bought yesterday','M']],ko:[['제가 어제 산','M'],['책','N']],why:ui("한국어의 꾸미는 말은 명사 앞에 와요. ‘산’은 사다에 -ㄴ이 붙어 과거에 구입한 책을 가리켜요. 여기 두 줄은 완성된 문장이 아닌 명사구예요.", "A Korean modifier comes before the noun. 산 comes from 사다 (to buy) with -ㄴ, describing a purchase in the past. Both rows show noun phrases.")},
      {label:ui("짧은 꾸밈", "A short modifier"),en:[['a quiet','M'],['room','N']],ko:[['조용한','M'],['방','N']],why:ui("짧은 형용사 수식어는 영어에서도 명사 앞에 오는 경우가 많아요. 한국어와 영어의 모든 낱말 순서가 항상 반대인 것은 아니에요.", "Short adjective modifiers often come before the noun in English, too. In this example, the modifier comes first in both languages.")}
    ],drill:{kind:'build',en:'This is the book I bought yesterday.',prompt:ui("꾸미는 말을 ‘책’ 앞에 놓아 보세요.", "Put the description before 책 (book)."),bank:['책이에요','산','어제'],basic:[2,1,0],ok:ui("‘어제 산’이 뒤의 ‘책’을 꾸며요. “어제 산 책이에요.”처럼 주어를 생략해도 상황이 분명하면 자연스러워요.", "어제 산 (bought yesterday) describes the following 책 (book). You can omit the subject when it is clear: 어제 산 책이에요. (This is the book I bought yesterday.)")}},
    {label:ui("형용사로 끝내기", "Ending with an adjective"),title:ui("한국어 형용사도 문장을 끝낼 수 있어요", "A Korean adjective can end a sentence"),examples:[
      {label:ui("형용사 문장", "Adjective as predicate"),en:[['The room','S'],['is quiet.','P']],ko:[['방이','S'],['조용해요.','P']],why:ui("영어는 be 동사 is와 형용사 quiet를 함께 써요. 한국어는 형용사 조용하다가 조용해요로 바뀌어 서술어가 돼요. ‘조용한이에요’라고 만들지 않아요.", "English uses “is” with the adjective “quiet.” Korean conjugates 조용하다 to 조용해요, which functions as the predicate on its own.")},
      {label:ui("명사와 비교", "Compare a noun"),en:[['I','S'],['am a student.','P']],ko:[['저는','S'],['학생이에요.','P']],why:ui("학생은 명사이므로 이에요를 붙여 신분을 말해요. 조용해요처럼 형용사가 끝나는 방식과 구별해요. 명사 뒤에는 받침에 따라 이에요/예요를 골라요.", "학생 (student) is a noun. Add 이에요 after a final consonant, or 예요 after a vowel, to say what someone is. Adjectives such as 조용해요 take their own endings.")}
    ],drill:{kind:'choose',prompt:ui("‘The coffee is hot.’에 맞는 한국어는?", "Which Korean sentence means “The coffee is hot”?"),choices:['커피가 뜨거워요.','커피가 뜨거운이에요.'],ok:ui("맞아요. 형용사 뜨겁다가 뜨거워요로 활용해 문장을 끝내요.", "Correct. 뜨겁다 (to be hot) conjugates to 뜨거워요 at the end of the sentence."),retry:ui("형용사 뒤에 이에요를 기계적으로 붙이지 않아요. ‘뜨거워요’ 자체가 서술어예요.", "뜨거워요 already works as the predicate. 이에요 is used after a noun.")}},
    {label:ui("질문의 어순", "Question word order"),title:ui("물어볼 때도 서술어는 보통 마지막에", "The predicate usually comes last in questions too"),examples:[
      {en:[['What','O'],['do you eat?','P']],ko:[['무엇을','O'],['먹어요?','P']],why:ui("한국어는 질문이라고 영어의 do처럼 새로운 조동사를 앞에 넣지 않아요. 목적어 자리에 무엇을을 놓고, 말끝과 억양으로 물어요. 여기서는 상대가 분명해 주어를 생략했어요.", "In Korean, 무엇을 (what) takes the object position. The ending and intonation make it a question. English adds “do” in this example. The Korean subject is omitted because the listener is clear.")}
    ],drill:{kind:'build',en:'Where are you going?',prompt:ui("행선지를 먼저, 행동을 마지막에 놓아 보세요.", "Put the destination first and the action last."),bank:['가요','어디에'],basic:[1,0],punctuation:'?',ok:ui("어디에 가요? 질문에서도 가요가 마지막이에요. 대화에서는 ‘어디 가요?’처럼 조사를 생략하기도 해요.", "어디에 가요? (Where are you going?) ends in 가요. In conversation, you may also hear 어디 가요? with the particle omitted.")}}
  );

  function row(lang, words) {
    const label=lang==='en'?ui("영어", "English"):ui("한국어", "Korean");
    return `<div class="wo-row"><div class="wo-lang"><b>${label}</b><small>${words.map(w=>w[1]).join(' · ')}</small></div>
      <div class="wo-words">${words.map(([word,role])=>`<span class="wo-word wo-${role}"><strong lang="${lang}">${word}</strong><small>${roles[role]} · ${role}</small></span>`).join('')}</div></div>`;
  }

  function render(panel) {
    panel.innerHTML=`<div class="study-intro"><h2>${ui("영어와 한국어, 동사는 어디에 올까요?", "Compare verb placement in English and Korean")}</h2>
      <p>${ui("목적어가 있는 기본 문장에서 영어는 <b>주어 → 동사 → 목적어</b>, 한국어는 <b>주어 → 목적어 → 동사</b> 순서예요. 두 줄에서 같은 역할을 찾아보세요.","In a basic sentence with an object, English often uses <b>subject → verb → object</b>. Korean often uses <b>subject → object → verb</b>. Compare words with the same role in each row.")}</p><p lang="en" class="muted">A basic Korean sentence often puts the predicate last. Particles mark roles, so some earlier phrases can move without changing who does what.</p></div>
      <div class="study-nav" role="group" aria-label="${ui("어순 수업 선택", "Word order topics")}">${units.map((u,i)=>`<button type="button" data-unit="${i}">${i+1}. ${u.label}</button>`).join('')}</div>
      <section class="panel guide-unit wo-example"><h3 id="wo-title"></h3><div id="wo-variants"></div>
        <div id="wo-pair" aria-live="polite"></div></section>
      <section class="panel guide-unit" id="wo-practice"></section>
      <div class="quick-links"><a href="#guide/grammar/particles">${ui("을·를 더 알아보기 →", "Learn about 을 and 를")}</a><a href="#guide/pronouns">${ui("주어를 생략하면 어떻게 될까요? →", "See when you can omit the subject")}</a></div>`;
    const $=s=>panel.querySelector(s);
    const steps=Array.from(panel.querySelectorAll('[data-unit]'));
    function show(i) {
      const u=units[i];
      steps.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
      $('#wo-title').textContent=u.title;
      const variants=$('#wo-variants');
      variants.innerHTML=u.examples.length===1?'':`<div class="study-nav" role="group" aria-label="${ui("비교할 문장", "Sentences to compare")}">${u.examples.map((e,n)=>`<button type="button" data-variant="${n}">${e.label}</button>`).join('')}</div>`;
      const buttons=Array.from(variants.querySelectorAll('button'));
      function compare(n) {
        const e=u.examples[n];
        buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(n===j)));
        $('#wo-pair').innerHTML=row('en',e.en)+row('ko',e.ko)+`<p class="wo-why">${e.why}</p>`;
      }
      buttons.forEach((b,n)=>b.onclick=()=>compare(n));
      compare(0);
      practice($('#wo-practice'),u.drill);
    }
    steps.forEach((b,i)=>b.onclick=()=>show(i)); show(0);
  }

  function practice(box,d) {
    if(d.kind==='choose') {
      box.innerHTML=`<h3>${ui("문장 이해 확인", "Check your understanding")}</h3><p>${d.prompt}</p>
        <div class="token-list" role="group" aria-label="${ui("어순 연습 답 선택", "Choose an answer")}">${d.choices.map(w=>`<button type="button">${w}</button>`).join('')}</div>
        <p role="status" class="wo-feedback"></p>`;
      const choices=box.querySelectorAll('button');
      choices.forEach((b,i)=>b.onclick=()=>{
        choices.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
        box.querySelector('[role=status]').textContent=i===0?d.ok:d.retry;
      });
      return;
    }
    box.innerHTML=`<h3>${ui("낱말을 눌러 문장 만들기", "Build a sentence")}</h3><p><b lang="en">${d.en}</b><br>${d.prompt}</p>
      <div class="wo-answer" aria-live="polite" aria-label="${ui("만든 문장", "Your sentence")}"></div>
      <div class="token-list" role="group" aria-label="${ui("사용할 낱말", "Words to use")}">${d.bank.map(w=>`<button type="button">${w}</button>`).join('')}</div>
      <div class="wo-actions"><button type="button" data-check>${ui("답 확인", "Check answer")}</button><button type="button" class="secondary" data-undo>${ui("한 낱말 지우기", "Undo last word")}</button></div>
      <p role="status" class="wo-feedback"></p>`;
    const picked=[], buttons=box.querySelectorAll('.token-list button');
    const answer=box.querySelector('.wo-answer'), check=box.querySelector('[data-check]'), undo=box.querySelector('[data-undo]'), status=box.querySelector('[role=status]');
    function update() {
      const complete=picked.length===d.bank.length;
      answer.textContent=picked.length ? picked.map(i=>d.bank[i]).join(' ')+(complete?(d.punctuation||'.'):' …') : ui("아래 낱말을 차례로 선택하세요.", "Select the words below in order.");
      answer.classList.toggle('wo-empty',!picked.length);
      buttons.forEach((b,i)=>b.disabled=picked.includes(i));
      undo.disabled=!picked.length; check.disabled=!complete; status.textContent='';
    }
    buttons.forEach((b,i)=>b.onclick=()=>{
      picked.push(i); update();
      (Array.from(buttons).find(c=>!c.disabled)||check).focus({preventScroll:true});
    });
    undo.onclick=()=>{const last=picked.pop();update();buttons[last].focus({preventScroll:true});};
    check.onclick=()=>{
      const matches=seq=>seq&&seq.every((v,i)=>v===picked[i]);
      status.textContent=matches(d.basic)?ui("맞아요. ", "Correct. ")+d.ok:matches(d.other)?d.alt:
        ui(`이번에는 기본 어순으로 말해 봐요. ‘${d.bank[d.basic[d.basic.length-1]]}’를 문장 맨 끝에 놓아 보세요.`,`Try the basic word order. Put ${d.bank[d.basic[d.basic.length-1]]} at the end of the sentence.`);
    };
    update();
  }
  return {render};
})();
