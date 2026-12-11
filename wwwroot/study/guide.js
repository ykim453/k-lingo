const Guide = (() => {
  let sound = null;
  function stop() {
    if (sound) { sound.pause(); sound = null; }
  }
  function asset(path) { return window.studyMedia?.[path] || path; }
  function listen(path) {
    stop();
    const player = sound = new Audio(asset(path));
    player.play().catch(() => { if (sound === player) toast(ui('음을 재생할 수 없어요. 다시 눌러 보세요.', 'Audio could not play. Try pressing the button again.')); });
  }
  const sections = [
    ['letters','한글 첫걸음'],['sounds','된소리와 거센소리'],['liaison','받침 이어 읽기'],['mouth','혀 위치 해부도'],
    ['intonation','강세와 억양'],['word-order','영어와 한국어 어순'],['pronouns','나·너, 언제 생략할까?'],['grammar','문장 속 문법'],['register','존댓말과 반말'],['loan','외래어와 콩글리시'],['songs','동요 교실']
  ];
  function page(section='letters', detail='') {
    if (!sections.some(([id])=>id===section)) section='letters';
    root.innerHTML = `<h1>${ui('한국어 참고 학습', 'Korean guide')}</h1><div class="study-nav" aria-label="${ui('학습 주제', 'Learning topics')}">
      ${sections.map(([id,label])=>`<a href="#guide/${id}" ${id===section?'aria-current="page"':''}>${ui(label, EnglishGuide.labels[id])}</a>`).join('')}
      </div><section id="guide-body"></section>`;
    const panel=root.querySelector('#guide-body');
    if (section === 'pronouns') Pronouns.render(panel, {listen, stop});
    else if (section === 'word-order') WordOrder.render(panel);
    else if (section === 'intonation') Intonation.render(panel, {listen, stop});
    else ({letters,sounds,liaison,mouth,grammar,register,loan,songs})[section](panel,detail);
    enrich(panel,section);
  }
  function soundButtons(words, folder='hangul/audio') {
    return words.map(word=>`<button class="hear" data-audio="${folder}/${word}.wav" aria-label="${ui(word+' 듣기','Listen to '+word)}">▷ <span lang="ko">${word}</span></button>`).join('');
  }
  function wire(panel) {
    panel.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>listen(b.dataset.audio));
  }
  function letters(panel) {
    const groups = [
      [ui('기본 자음', 'Basic consonants'), '가나다라마바사아자차카타파하', 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ', 'ga na da ra ma ba sa a ja cha ka ta pa ha'.split(' ')],
      [ui('기본 모음', 'Basic vowels'), '아야어여오요우유으이', 'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ', 'a ya eo yeo o yo u yu eu i'.split(' ')]
    ];
    panel.innerHTML=`<div class="study-intro"><h2>${ui('자음과 모음을 모아 한 글자', 'Read your first Hangul syllables')}</h2><p>${ui('글자를 눌러 소리를 듣고, 어떤 자모로 이루어졌는지 확인하세요.', 'Hangul groups letters into syllable blocks. Tap a Korean syllable to hear it and see how its letters fit together.')}</p></div>
      <div class="glyph-demo" aria-live="polite"><strong id="glyph" lang="ko">가</strong><div><b id="pieces">ㄱ + ㅏ</b><p id="glyph-tip">${ui('자음 오른쪽에 모음 ㅏ를 써요.', 'The vowel ㅏ goes to the right of the consonant.')}</p></div></div>
      ${groups.map(([name,syllables,jamo,readings],group)=>`<section class="panel guide-unit"><h3>${name}</h3><div class="letter-keys">${Array.from(syllables,(s,i)=>`<button data-letter="${s}" data-part="${jamo[i]}" data-group="${group}" aria-label="${ui(s+' 듣기', 'Listen to '+readings[i])}" aria-pressed="${group===0&&i===0}"><span lang="ko">${s}</span><small lang="ko">${jamo[i]}</small>${LingoUI.en?'<span class="letter-reading">'+readings[i]+'</span>':''}</button>`).join('')}</div></section>`).join('')}
      <div class="panel guide-unit"><h3>${ui('받침은 글자 아래에', 'Read the final consonant at the bottom')}</h3><p>${ui('<b>가</b>는 ㄱ + ㅏ, <b>각</b>은 ㄱ + ㅏ + ㄱ이에요. ‘아’의 첫소리 ㅇ은 소리가 없지만 ‘강’의 받침 ㅇ은 코로 울리는 소리가 나요.', '<b lang="ko">가</b> (ga) is ㄱ + ㅏ. <b lang="ko">각</b> (gak) adds ㄱ at the bottom. Initial ㅇ is silent in 아 (a). Final ㅇ sounds like ng in 강 (gang).')}</p>${LingoUI.en?'<p>Romanization is a reading hint. Listen to the Korean audio for the actual sound.</p><a href="#guide/sounds">Next: Compare consonant sounds</a>':''}</div>`;
    panel.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>{
      const {letter,part,group}=b.dataset;
      panel.querySelectorAll('[data-letter]').forEach(el=>el.setAttribute('aria-pressed',el===b));
      panel.querySelector('#glyph').textContent=letter;
      panel.querySelector('#pieces').textContent=group==='0'?part+' + ㅏ':'ㅇ + '+part;
      panel.querySelector('#glyph-tip').textContent=group==='0'?ui('자음 오른쪽에 모음 ㅏ를 써요.', 'The vowel ㅏ goes to the right of the consonant.'):
        'ㅗㅛㅜㅠㅡ'.includes(part)?ui('모음을 ㅇ 아래에 써요. 첫소리 ㅇ은 소리가 없어요.', 'This vowel goes below the silent initial ㅇ.'):ui('모음을 ㅇ 오른쪽에 써요. 첫소리 ㅇ은 소리가 없어요.', 'This vowel goes to the right of the silent initial ㅇ.');
      listen('hangul/audio/'+letter+'.wav');
    });
  }
  function sounds(panel) {
    const groups=[[ui("예사소리", "Plain consonants"),'ㄱ ㄷ ㅂ ㅅ ㅈ','달','moon',ui("혀끝을 윗잇몸에 댔다 떼면서 시작해요.", "For 달, touch the ridge behind your upper teeth with the tip of your tongue, then release.")],
      [ui("된소리", "Tense consonants"),'ㄲ ㄸ ㅃ ㅆ ㅉ','딸','daughter',ui("같은 자리에서 힘을 모아 짧게 시작해요.", "For 딸, use the same point of contact and start the sound with a short, firm release.")],
      [ui("거센소리", "Aspirated consonants"),'ㅋ ㅌ ㅍ ㅊ','탈','mask',ui("혀끝을 떼면서 숨을 세게 내보내요.", "For 탈, release your tongue tip with a burst of air.")]];
    panel.innerHTML=`<div class="study-intro"><h2>달 · 딸 · 탈</h2><p>${ui("혀가 닿는 자리는 비슷하지만 처음 소리가 달라지면 뜻도 달라져요.", "These words use a similar tongue position. Changing how the first consonant starts changes the meaning.")}</p></div>
      <div class="study-grid">${groups.map(([name,chars,word,meaning,tip])=>`<article class="panel"><small>${name} · ${chars}</small><h3>${word} <small lang="en">${meaning}</small></h3><p>${tip}</p>${soundButtons([word])}</article>`).join('')}</div>
      <section class="panel guide-unit"><h3>${ui("쓰는 글자와 실제 소리", "Spelling and pronunciation")}</h3><p><b>국밥 [국빱]</b>${ui(" · 받침 ㄱ 뒤에서 ㅂ이 된소리로 나요.", " (rice soup): ㅂ is pronounced as tense ㅃ after final ㄱ.")}</p><p><b>좋다 [조타]</b>${ui(" · 받침 ㅎ과 다음 ㄷ이 만나 거센소리 ㅌ으로 나요.", " (to be good): Final ㅎ and the following ㄷ combine into aspirated ㅌ.")}</p><p><b>옷이 [오시]</b>${ui(" · 모음으로 시작하는 조사 앞에서는 받침 ㅅ이 다음 음절의 첫소리로 이어져요.", " (clothes, marked as the subject): Final ㅅ becomes the first sound of the vowel-initial particle.")}</p>${soundButtons(['국밥','좋다','옷이'])}</section><a class="back" href="#guide/mouth">${ui("혀끝의 위치를 해부도로 보기 →", "See where the tongue touches")}</a>`;
    wire(panel);
    const drill = document.createElement('section');
    const related=document.createElement('a');
    related.className='back'; related.href='#guide/liaison'; related.textContent=ui("받침이 다음 음절로 이어지는 이유 →", "Why final consonants link to the next syllable");
    panel.append(related);
    drill.className='panel guide-unit';drill.innerHTML='<h3>'+ui("어떤 단어가 들리나요?", "Which word do you hear?")+'</h3><button class="secondary" data-play>'+ui("▷ 문제 듣기", "▷ Listen")+'</button><div class="token-list">'+['달','딸','탈'].map(w=>`<button data-choice="${w}" disabled>${w}</button>`).join('')+'</div><p role="status"></p><button data-next hidden>'+ui("다른 소리 듣기", "Listen to another word")+'</button>';
    panel.append(drill);
    let target='';
    function ask() {
      const options=['달','딸','탈'].filter(w=>w!==target);target=options[Math.floor(Math.random()*options.length)];
      drill.querySelector('[role=status]').textContent='';drill.querySelector('[data-next]').hidden=true;
      drill.querySelectorAll('[data-choice]').forEach(b=>b.disabled=false);listen('hangul/audio/'+target+'.wav');
    }
    drill.querySelector('[data-play]').onclick=()=>target?listen('hangul/audio/'+target+'.wav'):ask();
    drill.querySelector('[data-next]').onclick=ask;
    drill.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
      drill.querySelector('[role=status]').textContent=b.dataset.choice===target?ui('맞아요. 들은 단어는 ‘'+target+'’예요.', 'Correct. You heard '+target+' ('+groups.find(group=>group[2]===target)[3]+').'):ui("한 번 더 들어보세요. 첫 자음에 집중해 보세요.", "Listen again and focus on the first consonant.");
      drill.querySelector('[data-next]').hidden=b.dataset.choice!==target;
    });
  }
  function liaison(panel) {
    const examples = [
      { spelling:'했을 때', reading:'해쓸 때', pieces:'했- + -을　|　때', audio:'study/audio/liaison-did.wav',
        gloss:'when (someone) did it', sentence:'처음 운전했을 때 많이 떨렸어요.', meaning:'I was nervous the first time I drove.', sentenceAudio:'did',
        reason:ui("‘을’의 첫 글자 ㅇ은 소리가 없어요. ‘했’의 받침 ㅆ이 다음 음절의 첫소리가 되어 ‘을’이 [쓸]로 들려요.", "The initial ㅇ of 을 is silent. The final ㅆ of 했 links to the next syllable, so 을 sounds like [쓸]."),
        tip:ui("[해]에서 멈추지 말고 [쓸]까지 한 번에 말해 보세요. ‘때’의 ㄸ은 원래 적혀 있는 소리예요. 글로 쓸 때는 ‘했을 때’처럼 ‘때’를 띄어 써요.", "Say [해쓸] in one flow. The tense ㄸ of 때 is already in the spelling. In writing, leave a space before 때: 했을 때.") },
      { spelling:'옷이', reading:'오시', pieces:'옷 + 이', audio:'hangul/audio/옷이.wav',
        gloss:'clothes (subject)', sentence:'이 옷이 잘 어울려요.', meaning:'These clothes look good on you.', sentenceAudio:'clothes',
        reason:ui("‘옷’ 뒤에 모음으로 시작하는 조사 ‘이’가 붙었어요. 받침 ㅅ이 ‘이’의 첫소리로 이어져 [시]가 돼요.", "The vowel-initial subject particle 이 follows 옷. Final ㅅ links to 이, which then sounds like [시]."),
        tip:ui("‘옷’과 ‘이’를 끊지 말고 [오시]라고 읽어요. 옷을 가리키는 말이므로 쓸 때는 받침 ㅅ을 살려요.", "Say [오시] without a break between 옷 and 이. Keep the ㅅ in the written word 옷.") },
      { spelling:'먹어요', reading:'머거요', pieces:'먹- + -어요', audio:'study/audio/liaison-eat.wav',
        gloss:'eat / eats', sentence:'아침에 빵을 먹어요.', meaning:'I eat bread in the morning.', sentenceAudio:'eat',
        reason:ui("‘먹’ 뒤에 어미 ‘-어요’가 붙었어요. ‘어’가 모음으로 시작해서 받침 ㄱ을 다음 음절의 첫소리로 발음해요.", "The ending -어요 starts with a vowel, so final ㄱ in 먹 is pronounced at the start of the next syllable."),
        tip:ui("[머]를 말한 뒤 바로 [거요]로 이어 보세요. 같은 ‘먹-’이라도 뒤에 오는 첫소리에 따라 발음이 달라져요.", "Link [머] directly to [거요]. How 먹- sounds depends on what follows it.") },
      { spelling:'집에', reading:'지베', pieces:'집 + 에', audio:'study/audio/liaison-home.wav',
        gloss:'to / at home', sentence:'저는 집에 가요.', meaning:'I am going home.', sentenceAudio:'home',
        reason:ui("장소를 나타내는 조사 ‘에’가 모음으로 시작해요. ‘집’의 받침 ㅂ이 다음 음절의 첫소리로 이어져 ‘에’가 [베]로 들려요.", "The location particle 에 starts with a vowel. Final ㅂ in 집 links to it, so 에 sounds like [베]."),
        tip:ui("[지]에서 입술을 붙였다가 다음 모음과 함께 떼면서 [베]라고 말해 보세요.", "After [지], close your lips for ㅂ and release them into the next vowel to say [베].") },
      { spelling:'꽃이', reading:'꼬치', pieces:'꽃 + 이', audio:'study/audio/liaison-flower.wav',
        gloss:'flower (subject)', sentence:'봄이 되면 꽃이 피어요.', meaning:'Flowers bloom in spring.', sentenceAudio:'flower',
        reason:ui("‘꽃’을 혼자 읽으면 [꼳]이지만, 조사 ‘이’가 붙으면 원래 받침 ㅊ이 다음 음절로 이어져 [치]가 돼요.", "On its own, 꽃 is pronounced [꼳]. Before the particle 이, the original ㅊ links to the next vowel, producing [치]."),
        tip:ui("‘꽃’의 첫소리 ㄲ은 그대로예요. 뒤의 [치]에서 숨이 살짝 나오는지 느껴 보세요.", "Keep the initial ㄲ of 꽃. Feel the small release of air in [치].") },
      { spelling:'웃어요', reading:'우서요', pieces:'웃- + -어요', audio:'study/audio/liaison-smile.wav',
        gloss:'smile / smiles', sentence:'동생이 활짝 웃어요.', meaning:'My younger sibling smiles brightly.', sentenceAudio:'smile',
        reason:ui("어미 ‘-어요’가 모음으로 시작해서 ‘웃’의 받침 ㅅ을 다음 음절에서 발음해요. ‘어’가 [서]로 들려요.", "The ending -어요 starts with a vowel, so the final ㅅ of 웃 moves to the following syllable. 어 sounds like [서]."),
        tip:ui("‘웃다’의 받침은 ㅅ 하나예요. [우] 다음에 힘을 주지 않고 [서요]를 붙여 보세요.", "The stem of 웃다 ends in a single ㅅ. Link [서요] to [우] with a plain ㅅ sound.") },
      { spelling:'갔어요', reading:'가써요', pieces:'갔- + -어요', audio:'study/audio/liaison-went.wav',
        gloss:'went', sentence:'어제 시장에 갔어요.', meaning:'I went to the market yesterday.', sentenceAudio:'went',
        reason:ui("‘갔’의 받침은 ㅆ이에요. 뒤에 모음으로 시작하는 ‘-어요’가 붙으면 그 ㅆ이 다음 음절의 첫소리로 이어져 [써]가 돼요.", "Before the vowel-initial ending -어요, the final ㅆ of 갔 links to the next syllable, producing [써]."),
        tip:ui("‘웃어요 [우서요]’의 [서]와 ‘갔어요 [가써요]’의 [써]를 번갈아 들어 보세요.", "Compare plain [서] in 웃어요 [우서요] with tense [써] in 갔어요 [가써요].") },
      { spelling:'먹다', reading:'먹따', pieces:'먹- + -다', audio:'study/audio/liaison-dictionary.wav',
        gloss:'to eat (dictionary form)', sentence:'‘먹다’는 사전에 나오는 말이에요.', meaning:'“To eat” is the dictionary form.', sentenceAudio:'dictionary',
        reason:ui("이번에는 뒤 음절이 자음 ㄷ으로 시작해요. 받침 ㄱ은 ‘먹’에 남고, 그 뒤의 ㄷ이 된소리 [ㄸ]로 바뀌어요. 이 현상을 된소리되기라고 해요.", "The next syllable starts with ㄷ. Final ㄱ stays in 먹 and the following ㄷ becomes tense [ㄸ]. This sound change is called tensification."),
        tip:ui("‘먹어요’에서는 ㄱ이 다음 음절로 이어지고, ‘먹다’에서는 뒤의 ㄷ 소리가 바뀌어요. 두 예문을 번갈아 들어 보세요.", "In 먹어요, ㄱ links to the next syllable. In 먹다, the following ㄷ changes sound. Listen to both examples.") }
    ];
    panel.innerHTML = `
      <div class="study-intro"><h2>${ui("받침은 언제 다음 음절로 이어질까요?", "When does a final consonant link to the next syllable?")}</h2>
        <p>${ui("받침 소리가 뒤 음절의 첫소리로 이어지는 것을 <b>연음</b>이라고 해요. 여기서는 홑받침이나 쌍받침 뒤에 모음으로 시작하는 조사나 어미가 붙는 예를 들어 봐요.", "In <b>liaison</b> (연음), a final consonant is pronounced at the start of the next syllable. Listen to what happens when a vowel-initial particle or ending follows a single or doubled final consonant.")}</p></div>
      <div class="study-nav" role="group" aria-label="${ui("비교할 낱말", "Words to compare")}">
        ${examples.map((item,index)=>`<button type="button" data-example="${index}">${item.spelling}</button>`).join('')}
      </div>
      <section class="panel guide-unit" aria-label="${ui("표기와 발음", "Spelling and pronunciation")}"><div id="liaison-example" aria-live="polite"></div>
        <button type="button" class="secondary" id="hear-example">${ui("▷ 발음 듣기", "▷ Listen to the pronunciation")}</button>
        <div class="liaison-sentence"><h3>${ui("문장에서 듣기", "Listen in a sentence")}</h3><p id="liaison-line" lang="ko"></p><p lang="en" class="muted" id="liaison-meaning"></p>
          <button type="button" class="secondary" id="hear-sentence">${ui("▷ 문장 듣기", "▷ Listen to the sentence")}</button></div>
      </section>
      <section class="panel guide-unit"><h3>${ui("듣고 표기 고르기", "Listen and choose the spelling")}</h3>
        <p>${ui("음식 이름과 조사를 이어서 읽은 소리예요. 듣고 나서 글로 쓸 때 알맞은 표기를 골라 보세요.", "You will hear a food word followed by a particle. Listen, then choose its written form.")}</p>
        <button type="button" class="secondary" data-audio="study/audio/liaison-rice.wav">${ui("▷ 두 음절 듣기", "▷ Listen to both syllables")}</button>
        <div class="token-list" role="group" aria-label="${ui("표기 선택", "Choose the written form")}"><button type="button" data-answer="sound">바블</button><button type="button" data-answer="spelling">밥을</button></div>
        <p role="status" id="liaison-result"></p>
      </section>
      <p><a class="back" href="#guide/grammar/time">${ui("‘때’의 뜻과 띄어쓰기 →", "How to use and space 때")}</a></p>
      <small>${ui("발음 기준 · ", "Pronunciation reference: ")}<a href="https://www.korean.go.kr/front/onlineQna/onlineQnaView.do?mn_id=216&amp;qna_seq=323814" target="_blank" rel="noopener">${ui("국립국어원 표준 발음법 제13항·제23항", "National Institute of Korean Language, Standard Pronunciation Rules, Articles 13 and 23")}</a></small>`;
    const buttons=panel.querySelectorAll('[data-example]');
    function select(index) {
      stop();
      const item=examples[index];
      panel.querySelector('#liaison-example').innerHTML = `
        <dl class="liaison-pair"><div><dt>${ui("쓰는 글자", "Spelling")}</dt><dd lang="ko">${item.spelling}</dd></div>
          <div><dt>${ui("실제 발음", "Pronunciation")}</dt><dd lang="ko">[${item.reading}]</dd></div></dl>
        <p><b lang="ko">${item.pieces}</b>${LingoUI.en?` <span lang="en">· ${item.gloss}</span>`:""}</p><p>${item.reason}</p><p class="study-note">${item.tip}</p>`;
      panel.querySelector('#hear-example').onclick=()=>listen(item.audio);
      panel.querySelector('#liaison-line').textContent=item.sentence;
      panel.querySelector('#liaison-meaning').textContent=item.meaning;
      panel.querySelector('#hear-sentence').onclick=()=>listen('study/audio/liaison-line-'+item.sentenceAudio+'.wav');
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
    }
    buttons.forEach((button,index)=>button.onclick=()=>select(index));
    select(0);
    wire(panel);
    panel.querySelectorAll('[data-answer]').forEach(button=>button.onclick=()=>{
      const correct=button.dataset.answer==='spelling';
      panel.querySelector('#liaison-result').textContent=correct
        ? ui("맞아요. ‘밥’에 조사 ‘을’이 붙어요. 받침 ㅂ이 이어져 [바블]로 읽고, 글로는 ‘밥을’이라고 써요.", "Correct. 밥 means rice. When the particle 을 follows it, ㅂ links to the next syllable. Write 밥을 and pronounce it [바블].")
        : ui("‘바블’은 들리는 소리예요. 음식 이름 ‘밥’에 조사 ‘을’을 붙인 표기를 골라 보세요.", "[바블] is the sound you hear. Choose the spelling that joins 밥 (rice) and the particle 을.");
      panel.querySelectorAll('[data-answer]').forEach(option=>option.setAttribute('aria-pressed',String(option===button)));
    });
  }
  const places=[
    ['tip','ㄷ · ㄸ · ㅌ',ui("혀끝과 윗잇몸", "Tongue tip and gum ridge"),ui("혀끝을 윗앞니 바로 뒤의 도톰한 잇몸에 댔다 떼세요. ㄷ·ㄸ·ㅌ 모두 이 부근에서 시작해요.", "Touch the ridge just behind the upper front teeth with your tongue tip, then release it. ㄷ, ㄸ and ㅌ all start around this point."),['다','따','타']],
    ['back','ㄱ · ㄲ · ㅋ',ui("혀 뒤와 여린입천장", "Back of the tongue and soft palate"),ui("혀끝은 아래에 두고 혀 뒷부분을 올려 입천장 뒤쪽의 부드러운 부분에 댔다 떼세요.", "Keep the tongue tip down. Raise the back of your tongue to touch the soft part at the back of the roof of your mouth, then release."),['가','까','카']],
    ['front','ㅈ · ㅉ · ㅊ',ui("혀 앞과 센입천장", "Front of the tongue and hard palate"),ui("혀 앞부분으로 단단한 입천장의 앞쪽을 잠깐 막았다가 좁게 열어요. 막혔던 공기가 틈으로 나가요.", "Raise the front of the tongue to briefly block the airflow near the front of the hard palate. Release it into a narrow opening and let the air pass through."),['자','짜','차']],
    ['slit','ㅅ · ㅆ',ui("윗잇몸 가까이 좁은 틈", "Narrow gap near the gum ridge"),ui("혀 앞부분을 윗잇몸 가까이 올리되 공기가 지나갈 좁은 틈을 남겨요. ㄷ처럼 완전히 막지 않아요.", "Raise the front of the tongue near the gum ridge. Leave a narrow gap for air to flow through. For ㄷ, you close that gap."),['사','싸']],
    ['lips','ㅂ · ㅃ · ㅍ',ui("두 입술", "Both lips"),ui("그림의 두 점은 윗입술과 아랫입술이에요. 두 입술을 붙였다 떼세요. 혀가 입천장에 닿을 필요는 없어요.", "The two dots mark the upper and lower lips. Press your lips together, then open them. The tongue can rest away from the roof of the mouth."),['바','빠','파']],
    ['glottis','ㅎ',ui("목 안의 성문", "Glottis"),ui("성문은 두 성대 사이의 틈이에요. ‘하’의 첫소리는 목 안에서 숨이 지나가며 나요. 혀가 닿는 자리는 없어요.", "The glottis is the space between the vocal folds. The first sound of 하 comes from air passing through it. The tongue makes no contact."),['하']]
  ];
  function mouth(panel,initial) {
    panel.innerHTML=`<div class="study-intro"><h2>${ui("발음할 때 혀는 어디에 닿을까요?", "Where does the tongue touch?")}</h2><p>${ui("얼굴을 옆에서 본 단면이에요. 초록 표시는 조음 위치, 진한 분홍 윤곽은 혀가 올라가는 모양이에요.", "This is a side view of the mouth and throat. Green marks the place of articulation. The dark pink outline shows how the tongue moves.")}</p></div>
      <div class="study-nav" role="group" aria-label="${ui('발음 위치 선택','Articulation positions')}">${places.map(([id,chars,name])=>`<button type="button" data-place="${id}" aria-label="${chars} · ${name}"><span lang="ko">${chars}</span></button>`).join('')}</div>
      <div class="mouth-grid panel"><figure><img id="mouth-img" alt=""><figcaption>${ui("왼쪽이 입술, 오른쪽이 목이에요. 대표 발음 자세를 단순화한 도해입니다.", "The lips are on the left and the throat is on the right. The diagram simplifies a typical position for each group of sounds.")}</figcaption></figure><div id="mouth-explain"></div></div>
      <small class="art-credit">${ui("단면 원도: ", "Original cross-section: ")}Ish shwar · Rohieb, <a href="https://commons.wikimedia.org/wiki/File:Places_of_articulation.svg" target="_blank" rel="noopener">Places of articulation</a>.${ui(" 한국어 표기·혀 윤곽·접촉점 추가. 수정 도해 ", " Labels, tongue outlines and contact points added. Adaptation licensed under ")}<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</small>`;
    function show(id) {
      stop(); const [,chars,name,tip,words]=places.find(row=>row[0]===id);
      const img=panel.querySelector('#mouth-img');img.src=asset('hangul/'+id+ui('.svg','-en.svg'));img.alt=chars+ui(' 발음 단면도. ',' articulation diagram. ')+tip;
      const area=panel.querySelector('#mouth-explain');area.innerHTML=`<small>${chars}</small><h3>${name}</h3><p>${tip}</p>${soundButtons(words)}`;wire(area);
      panel.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===id));
    }
    panel.querySelectorAll('[data-place]').forEach(button=>button.onclick=()=>{
      const id=button.dataset.place;
      history.replaceState(null,'','#guide/mouth/'+id);
      show(id);
    });
    show(places.some(([id])=>id===initial)?initial:'tip');
  }
  const entries={
    particles:['을 / 를','객실을 예약해요.','I book a room.',[['객실','명사 · 예약하는 대상이에요.'],['을','목적격 조사 · 받침이 있는 ‘객실’ 뒤에는 을을 써요.'],['예약해요','행동을 공손하게 말해요.']],'자리를 예약해요. ‘자리’는 받침이 없어 를을 써요.'],
    topic:['은·는 / 두 가지 는','저는 책을 읽어요. / 읽는 책이에요.','As for me… / a book that someone reads',[['저 + 는','보조사 · ‘저’를 이야기의 화제로 삼아요. 비교하는 맥락에서는 대조를 나타내기도 해요.'],['읽- + -는','관형사형 어미 · 동사 ‘읽다’가 뒤의 명사 ‘책’을 꾸미게 해요.'],['책','앞말의 꾸밈을 받는 명사예요.']],'화제를 나타내는 조사는 받침 뒤에 은(학생은), 받침이 없으면 는(저는)을 붙여요. ‘읽는’의 -는은 동사를 바꾸는 어미라서 다르게 구별해요.'],
    past:['했어요','어제 예약했어요.','I made a reservation yesterday.',[['예약','어떤 행동을 했는지 나타내요.'],['하- + -였-','과거 · ‘하였-’이 ‘했-’으로 줄어요.'],['-어요','듣는 사람에게 공손하게 말하는 종결 어미예요.']],'지금 예약해요 ↔ 어제 예약했어요. ‘먹다’는 먹었어요, ‘가다’는 갔어요가 돼요.'],
    time:['때','집에 갈 때 전화해요.','I call when I go home.',[['가- + -ㄹ','동사가 뒤 명사 ‘때’를 꾸미게 해요.'],['때','명사 · 행동이 일어나는 시점이나 시기예요. 앞말과 띄어 써요.'],['전화해요','그때 하는 행동이에요.']],'‘학생 때’는 어떤 시기, ‘갈 때’는 가는 시점을 가리켜요.'],
    until:['때까지는','수업이 끝날 때까지는 기다려요.','I wait until the class ends.',[['끝날','끝나- + -ㄹ. 뒤의 ‘때’를 꾸며요.'],['때','시점을 가리키는 명사예요.'],['까지','보조사 · 기다리는 범위의 끝을 표시해요.'],['는','보조사 · 그 범위를 화제로 삼거나 다른 때와 대조해요.']],'‘끝날 때까지’는 끝나는 지점에, ‘끝날 때까지는’은 그 구간에 주목해요. 끝난 뒤 떠날지는 이 말만으로 정해지지 않아요.'],
    want:['-고 싶어요','커피를 마시고 싶어요.','I want to drink coffee.',[['마시-','동사 ‘마시다’의 어간이에요.'],['-고','뒤의 ‘싶다’와 이어줘요.'],['싶어요','하고 싶은 마음을 나타내요. ‘-고’와 띄어 써요.']],'‘예약하고싶어요’ 대신 ‘예약하고 싶어요’로 써요.'],
    request:['주세요','물 한 잔 주세요.','One glass of water, please.',[['물','원하는 물건이에요.'],['한 잔','음료의 수량을 세요.'],['주세요','상대에게 정중하게 요청하는 말이에요.']],'‘물 줘.’는 가까운 사이의 말투예요. 처음 만난 사람에게는 ‘물 주세요.’가 자연스러워요.']
  };
  Object.assign(entries,{
    subject:['이 / 가','친구가 와요.','My friend is coming.',[['친구','문장에서 오는 사람이에요. The person who comes.'],['가','주격 조사 · 받침 없는 명사 뒤에 붙어요.'],['와요','오다 → 와요. 행동을 말하는 서술어예요.']],'학생이 와요 / 친구가 와요. 받침이 있으면 이, 없으면 가예요. “누가 와요?”에 “친구가 와요.”로 답해 사람을 밝혀요. “친구는 와요.”는 친구를 화제로 삼거나 다른 사람과 대비할 수 있어요. 이·가와 은·는의 선택은 문맥에 따라 달라져요.'],
    place:['에 / 에서','도서관에서 공부해요.','I study at the library.',[['도서관','장소를 나타내는 명사예요.'],['에서','여기서는 행동이 일어나는 장소를 표시해요. Place of an action.'],['공부해요','그곳에서 하는 행동이에요.']],'도서관에 있어요 = 그곳에 존재해요. 도서관에서 공부해요 = 그곳에서 행동해요. ‘에’와 ‘에서’는 영어 at 하나로 모두 바꿀 수 없어요.'],
    destination:['에 / (으)로','학교로 가요.','I am heading toward school.',[['학교','가는 방향이에요.'],['로','방향을 나타내요. 받침이 없거나 ㄹ 받침이면 로예요.'],['가요','가다의 공손한 현재형이에요.']],'학교에 가요는 도착할 곳에, 학교로 가요는 향하는 방향에 초점을 둘 수 있어요. 집으로 가요 / 서울로 가요. ‘로’는 버스로처럼 수단도 나타내요.'],
    range:['부터 / 까지','아홉 시부터 다섯 시까지 일해요.','I work from nine to five.',[['아홉 시 + 부터','시간 범위가 시작되는 지점이에요. From nine.'],['다섯 시 + 까지','시간 범위가 끝나는 지점이에요. Until five.'],['일해요','그 시간 동안 하는 일이에요.']],'월요일부터 금요일까지 / 집에서 학교까지. 장소의 출발점에는 ‘에서’도 써요. 부터·까지는 앞말에 붙여 써요.'],
    also:['도','저도 한국어를 배워요.','I learn Korean too.',[['저','말하는 사람을 낮추어 이르는 말이에요.'],['도','이미 나온 대상에 하나를 더해요. Also / too.'],['한국어를 배워요','앞사람과 같은 내용을 말해요.']],'민수도 와요 = 민수까지 함께 와요. 커피도 마셔요 = 다른 것에 더해 커피도 마셔요. 흔히 이/가·을/를 자리에 도가 오지만 ‘학교에도’처럼 다른 조사 뒤에 붙기도 해요.'],
    only:['만','물만 주세요.','Just water, please.',[['물','선택한 대상이에요.'],['만','다른 것은 제외하고 범위를 제한해요. Only / just.'],['주세요','정중하게 요청해요.']],'오늘만 쉬어요 = 오늘로 한정해요. 한 번만 말해 주세요 = 횟수를 한 번으로 제한해요. ‘물도’는 추가, ‘물만’은 한정이에요.'],
    and:['-고','밥을 먹고 쉬어요.','I eat and then rest.',[['먹-','먹다에서 다를 뺀 어간이에요.'],['-고','두 내용을 나열하거나 행동을 이어 줘요. And / and then.'],['쉬어요','뒤에 이어지는 행동이에요.']],'방이 넓고 밝아요는 특징의 나열이에요. 밥을 먹고 쉬어요는 문맥상 순서도 나타나요. 모든 -고 문장이 시간 순서를 뜻하지는 않아요.'],
    reason:['-아/어서','비가 와서 집에 있어요.','I am staying home because it is raining.',[['오- + -아서 → 와서','앞의 사실을 뒤 상황의 이유로 연결해요.'],['집에','머무는 장소예요.'],['있어요','이유에 따른 상황이에요.']],'배가 아파서 쉬었어요. 여기서는 이유예요. ‘학교에 가서 공부해요’에서는 이동 후 그곳에서 하는 행동을 이어요. 뜻은 문장 전체로 판단해요.'],
    condition:['-(으)면','시간이 있으면 같이 가요.','If you have time, let’s go together.',[['있- + -으면','받침 있는 어간에 -으면을 붙여 조건을 만들어요.'],['같이','함께라는 뜻이에요.'],['가요','그 조건에서 할 일이에요.']],'가다 → 가면 / 먹다 → 먹으면 / 살다 → 살면. 받침이 없거나 ㄹ이면 -면을 써요. “봄이 오면 꽃이 피어요”처럼 반복되는 상황도 말할 수 있어요.'],
    future:['-(으)ㄹ 거예요','내일 책을 읽을 거예요.','I am going to read a book tomorrow.',[['읽- + -을','받침이 있는 어간 뒤에 -을이 붙어요.'],['거','‘것’을 줄여 일상적으로 쓰는 말이에요.'],['예요','‘거예요’로 써요. ‘거에요’가 아니에요.']],'가다 → 갈 거예요 / 먹다 → 먹을 거예요 / 만들다 → 만들 거예요. ‘갈’과 ‘거예요’를 띄어 써요. 계획 외에 “비가 올 거예요”처럼 예상도 나타내요.'],
    ability:['-(으)ㄹ 수 있어요','한글을 읽을 수 있어요.','I can read Hangul.',[['읽- + -을','뒤의 의존 명사 수를 꾸며요.'],['수','능력이나 가능성을 나타내는 구성에 쓰여요.'],['있어요','할 수 있다는 뜻을 완성해요.']],'갈 수 있어요 / 먹을 수 있어요 / 만들 수 있어요. ‘수’ 앞뒤를 띄어 써요. 할 수 없어요는 능력·가능성이 없음을 나타내요.'],
    negative:['안 / 못','오늘은 수영을 못 해요.','I cannot swim today.',[['오늘은','오늘의 상황을 다른 날과 대비할 수 있어요.'],['수영을','하려는 행동이에요.'],['못 해요','능력이나 사정 때문에 할 수 없어요.']],'안 가요 = 가지 않는다고 말해요. 못 가요 = 사정상 갈 수 없어요. ‘안’이 언제나 의지만 뜻하는 것은 아니에요. “안 추워요”는 상태를 부정해요.'],
    together:['하고 / 와·과','친구하고 영화를 봐요.','I watch a movie with a friend.',[['친구 + 하고','함께하는 상대를 표시해요. With a friend.'],['영화를','보는 대상이에요.'],['봐요','보다 → 봐요.']],'사과하고 배 = 두 명사를 나열해요. 친구와 / 선생님과: 받침이 없으면 와, 있으면 과예요. ‘하고’는 회화에서 자주 쓰며 명사에 붙여 써요.']
  });
  const grammarPractice={
    particles:{examples:[['책을 읽어요.','I read a book.'],['우유를 마셔요.','I drink milk.'],['음악을 들어요.','I listen to music.']],question:'‘커피’ 뒤에 붙일 목적격 조사는?',choices:['을','를'],answer:1,why:'‘커피’의 마지막 글자 ‘피’에는 받침이 없어서 ‘커피를’이라고 써요.'},
    topic:{examples:[['저는 학생이에요.','As for me, I am a student.'],['저는 차를 마시고, 친구는 커피를 마셔요.','I drink tea, and my friend drinks coffee.'],['지금 읽는 책이 재미있어요.','The book I am reading now is interesting.']],question:'명사에 붙는 조사가 아니라 동사를 바꾸는 어미가 들어간 말은?',choices:['저는','친구는','읽는 책'],answer:2,why:'‘읽는’의 -는은 동사 읽다를 바꾸어 뒤의 책을 꾸며요. ‘저는·친구는’의 는은 조사예요.'},
    past:{examples:[['어제 운동했어요.','I exercised yesterday.'],['아침에 빵을 먹었어요.','I ate bread in the morning.'],['지난주에 부산에 갔어요.','I went to Busan last week.']],question:'‘하다’를 공손한 과거형으로 바꾸면?',choices:['하었어요','했어요'],answer:1,why:'하- + -였- + -어요 → 하였어요 → 했어요. 과거와 듣는 사람에 대한 공손함이 함께 표시돼요.'},
    time:{examples:[['학생 때 한국어를 배웠어요.','I learned Korean when I was a student.'],['밥을 먹을 때 물을 마셔요.','I drink water when I eat.'],['처음 만났을 때 많이 웃었어요.','We laughed a lot when we first met.']],question:'띄어쓰기가 알맞은 것은?',choices:['공부할때','공부할 때'],answer:1,why:'때는 시간을 가리키는 명사여서 앞말과 띄어요. 조사까지 붙으면 ‘공부할 때까지’처럼 써요.'},
    until:{examples:[['여섯 시까지 기다려요.','I wait until six.'],['비가 그칠 때까지 쉬어요.','I rest until the rain stops.'],['이번 주까지는 바빠요.','I am busy through this week, at least.']],question:'‘이번 주까지는 바빠요’만으로 다음 주가 한가하다고 확정할 수 있나요?',choices:['네, 반드시 한가해요.','아니요, 다음 주는 더 들어 봐야 해요.'],answer:1,why:'는이 범위를 대비하거나 강조하지만, 범위 밖의 상황을 반드시 확정하지는 않아요.'},
    want:{examples:[['한국에 가고 싶어요.','I want to go to Korea.'],['오늘은 쉬고 싶어요.','I want to rest today.'],['어떤 음식을 먹고 싶어요?','What food do you want to eat?']],question:'알맞게 띄어 쓴 말은?',choices:['배우고싶어요','배우고 싶어요'],answer:1,why:'동사에 -고를 붙이고, 뒤의 싶어요는 띄어 써요.'},
    request:{examples:[['물 좀 주세요.','Please give me some water.'],['천천히 말해 주세요.','Please speak slowly.'],['문을 열어 주세요.','Please open the door.']],question:'처음 만난 직원에게 천천히 말해 달라고 부탁하려면?',choices:['천천히 말해 주세요.','너 천천히 말해.'],answer:0,why:'-아/어 주세요는 상대에게 어떤 행동을 부탁할 때 쓰는 공손한 표현이에요.'},
    subject:{examples:[['학생이 왔어요.','The student came.'],['버스가 와요.','The bus is coming.'],['누가 했어요? 제가 했어요.','Who did it? I did.']],question:'“누가 문을 열었어요?”에 사람을 밝혀 답하면?',choices:['민지가 열었어요.','문에서 열었어요.'],answer:0,why:'민지에 주격 조사 가를 붙여 누가 행동했는지 밝혀요. ‘내가’의 공손한 표현은 ‘제가’예요.'},
    place:{examples:[['카페에 있어요.','I am at a café.'],['카페에서 차를 마셔요.','I drink tea at a café.'],['책이 책상에 있어요.','The book is on the desk.']],question:'행동이 일어나는 곳을 표시하려면: “학교___ 한국어를 배워요.”',choices:['에서','까지'],answer:0,why:'배우는 행동의 장소라서 학교에서예요. 학교까지는 범위의 끝을 나타내요.'},
    destination:{examples:[['은행에 가요.','I go to the bank.'],['오른쪽으로 가세요.','Please go to the right.'],['버스로 학교에 가요.','I go to school by bus.']],question:'ㄹ 받침인 서울 뒤에 방향 조사를 붙이면?',choices:['서울으로','서울로'],answer:1,why:'(으)로는 ㄹ 받침 뒤에서도 로를 써요. 길로·서울로·지하철로처럼 말해요.'},
    range:{examples:[['오늘부터 공부해요.','I start studying today.'],['금요일까지 보내 주세요.','Please send it by Friday.'],['서울에서 부산까지 가요.','I travel from Seoul to Busan.']],question:'끝나는 지점을 나타내는 조사는?',choices:['부터','까지'],answer:1,why:'부터는 시작점, 까지는 끝점이에요. 문맥에 따라 까지는 영어 until 또는 by로 옮길 수 있어요.'},
    also:{examples:[['저도 갈게요.','I will go too.'],['이 책도 읽었어요.','I read this book too.'],['집에서도 연습해요.','I practice at home too.']],question:'친구가 커피를 주문했고 나도 같은 것을 원해요.',choices:['저도 커피 주세요.','저만 커피 주세요.'],answer:0,why:'도는 앞사람과 같은 선택을 더해요. 만은 나로 범위를 제한해 다른 뜻이 돼요.'},
    only:{examples:[['하나만 주세요.','Just one, please.'],['오늘만 할인해요.','It is on sale only today.'],['오 분만 기다려 주세요.','Please wait just five minutes.']],question:'‘오 분만’에서 만이 나타내는 것은?',choices:['시간의 한정','장소의 이동'],answer:0,why:'기다릴 시간을 오 분으로 제한해 요청해요.'},
    and:{examples:[['밥을 먹고 차를 마셔요.','I eat and drink tea.'],['방이 크고 밝아요.','The room is big and bright.'],['저는 공부하고 친구는 일해요.','I study, and my friend works.']],question:'‘방이 크고 밝아요’에서 -고는?',choices:['두 특징을 이어 줘요.','반드시 먼저 커지고 나중에 밝아져요.'],answer:0,why:'여기서는 크다와 밝다라는 두 특징을 나열해요. 시간 순서를 말하는 문장이 아니에요.'},
    reason:{examples:[['피곤해서 일찍 잤어요.','I went to bed early because I was tired.'],['길이 막혀서 늦었어요.','I was late because of traffic.'],['카페에 가서 친구를 만났어요.','I went to a café and met a friend there.']],question:'“길이 막혀서 늦었어요”에서 앞부분은?',choices:['늦은 이유','앞으로 할 계획'],answer:0,why:'-아서/어서가 길이 막힌 상황과 늦은 결과를 연결해요.'},
    condition:{examples:[['비가 오면 집에 있을게요.','If it rains, I will stay home.'],['시간이 있으면 전화해 주세요.','Please call if you have time.'],['많이 걸으면 피곤해요.','I get tired if I walk a lot.']],question:'먹다 뒤에 조건 표현을 붙이면?',choices:['먹면','먹으면'],answer:1,why:'먹-은 ㄱ 받침으로 끝나므로 -으면을 붙여 먹으면이 돼요.'},
    future:{examples:[['주말에 쉴 거예요.','I am going to rest this weekend.'],['내일 비가 올 거예요.','It will probably rain tomorrow.'],['다음 달에 이사할 거예요.','I am going to move next month.']],question:'표기가 알맞은 것은?',choices:['갈 거예요','갈거에요'],answer:0,why:'갈과 거예요를 띄고, 거 뒤에는 예요를 써요.'},
    ability:{examples:[['한국어로 주문할 수 있어요.','I can order in Korean.'],['여기 앉을 수 있어요?','Can I sit here?'],['지금은 갈 수 없어요.','I cannot go right now.']],question:'알맞게 띄어 쓴 말은?',choices:['읽을수 있어요','읽을 수 있어요'],answer:1,why:'수는 의존 명사여서 앞말과 띄고, 뒤의 있어요도 띄어요.'},
    negative:{examples:[['오늘은 커피를 안 마셔요.','I am not drinking coffee today.'],['너무 바빠서 못 가요.','I cannot go because I am too busy.'],['이 음식은 안 매워요.','This food is not spicy.']],question:'가고 싶지만 기차가 끊겨 갈 수 없어요.',choices:['기차가 없어서 못 가요.','기차가 없어서 안 추워요.'],answer:0,why:'외부 사정 때문에 행동이 불가능할 때 못을 써요.'},
    together:{examples:[['친구하고 이야기해요.','I talk with a friend.'],['사과와 배를 샀어요.','I bought apples and pears.'],['동생과 산책해요.','I take a walk with my younger sibling.']],question:'받침 있는 동생 뒤에 붙이면?',choices:['동생와','동생과'],answer:1,why:'받침이 있는 명사 뒤에는 과, 받침 없는 명사 뒤에는 와를 써요.'}
  };
  function grammar(panel,initial) {
    panel.innerHTML=`<div class="study-intro"><h2>${ui("문장을 눌러 뜻을 풀어보세요", "Explore how a Korean sentence works")}</h2></div><div class="study-nav">${Object.entries(entries).map(([key,row])=>`<button data-entry="${key}"><span lang="ko">${row[0]}</span>${LingoUI.en?`<small class="guide-tab-gloss" lang="en">${EnglishGuide.grammar[key].label}</small>`:""}</button>`).join('')}</div><div id="tokens" class="panel guide-unit"></div>`;
    function show(key) {
      const english = EnglishGuide.grammar[key];
      const [,example,en,parts,contrast]=entries[key];const area=panel.querySelector('#tokens');
      area.innerHTML=`<h3 lang="ko">${example}</h3><p lang="en" class="muted">${ui(en,english.translation||en)}</p><div class="token-list">${parts.map(([word],i)=>`<button data-token="${i}" lang="ko">${word}</button>`).join('')}</div><p aria-live="polite" class="study-note"></p><p>${ui(contrast,english.contrast)}</p>`;
      const select=i=>{area.querySelector('.study-note').textContent=ui(parts[i][1],english.parts[i]);area.querySelectorAll('[data-token]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.token)===i));};
      if (['past','time','until'].includes(key)) {
        const related=document.createElement('a');
        related.href='#guide/liaison'; related.textContent=ui("‘했을 때’의 발음 듣기 →", "Hear how 했을 때 is pronounced"); area.append(related);
      }
      if (key === 'topic') {
        const related=document.createElement('a');
        related.href='#guide/pronouns'; related.textContent=ui("‘나’와 ‘너’를 말할 때와 생략할 때 →", "When to say and omit I and you"); area.append(related);
      }
      area.querySelectorAll('[data-token]').forEach(b=>b.onclick=()=>select(Number(b.dataset.token)));select(0);
      const practice=grammarPractice[key];
      if(practice){
        const more=document.createElement('section');more.className='grammar-more';
        more.innerHTML='<h4>'+ui('예문으로 넓히기','More examples')+'</h4>'+practice.examples.map(([ko,en])=>`<p><b lang="ko">${ko}</b><br><span class="muted" lang="en">${en}</span></p>`).join('');
        area.append(more);addCheck(more,practice,english);
      }
      panel.querySelectorAll('[data-entry]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.entry===key));
    }
    panel.querySelectorAll('[data-entry]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.entry;
      history.replaceState(null,'','#guide/grammar/'+key);
      show(key);
    });
    show(Object.hasOwn(entries,initial)?initial:'topic');
  }
  function register(panel) {
    const voices=[[ui("친한 친구", "Close friend"),'어제 예약했어.','casual',ui("반말 · 과거의 뜻은 ‘했’이, 친근한 말투는 말끝 ‘-어’가 나타내요.", "Casual speech: 했 marks the past. The ending -어 suits a casual conversation.")],[ui("처음 만난 사람", "Someone you just met"),'어제 예약했어요.','polite',ui("해요체 · 말끝을 ‘-어요’로 바꾸면 듣는 사람에게 공손한 느낌을 줘요.", "Everyday polite speech: Using -어요 makes the sentence polite to the listener.")],[ui("격식을 갖춘 자리", "Formal setting"),'어제 예약했습니다.','formal',ui("하십시오체 · 같은 행동을 격식을 갖춰 전할 때 ‘-습니다’를 쓸 수 있어요.", "Formal polite speech: Use -습니다 to report the same action in a formal setting.")]];
    panel.innerHTML=`<div class="study-intro"><h2>${ui("누구에게 말하고 있나요?", "Who are you speaking to?")}</h2><p>${ui("같은 뜻도 듣는 사람과의 관계, 상황에 맞춰 말끝을 고를 수 있어요.", "The sentence can mean the same thing in each example. Choose the ending that fits your relationship with the listener and the situation.")}</p></div><div class="study-grid">${voices.map(([person,line,id,why])=>`<article class="panel"><small>${person}</small><h3 lang="ko">${line}</h3>${LingoUI.en?'<p class="muted" lang="en">I made a reservation yesterday.</p>':''}<p>${why}</p><button data-audio="study/audio/${id}.wav">${ui("▷ 듣기", "▷ Listen")}</button></article>`).join('')}</div>
      <article class="panel guide-unit"><h3>${ui("말을 듣는 사람과 행동하는 사람", "Respect for the listener and the person acting")}</h3><p>${ui("“선생님이 오셨어요.”에서 <b>-시-</b>는 오는 사람인 선생님을 높여요. ‘오시었어요’가 ‘오셨어요’로 줄었어요. 말끝의 <b>-어요</b>는 지금 내 말을 듣는 사람에게 공손함을 나타내요.", "In <b lang='ko'>선생님이 오셨어요.</b> (The teacher came), <b>-시-</b> shows respect for the teacher, who did the action. 오시었어요 contracts to 오셨어요. The polite ending <b>-어요</b> shows respect to the listener.")}</p><button data-audio="study/audio/subject.wav">${ui("▷ 예문 듣기", "▷ Listen to the example")}</button></article>
      <form class="panel guide-unit"><h3>${ui("말투 바꿔 보기", "Practice changing the speech level")}</h3><label>${ui("“어제 예약했어.”를 해요체로 바꿔 보세요.", "Change 어제 예약했어. (I made a reservation yesterday.) to everyday polite speech.")}<input required maxlength="60" class="study-input" autocomplete="off"></label><button>${ui("답 확인", "Check answer")}</button><p role="status"></p></form>`;
    wire(panel);const form=panel.querySelector('form');form.onsubmit=e=>{e.preventDefault();const ans=form.querySelector('input').value.trim().replace(/[.!?。]+$/,'').replace(/\s+/g,' ');
      form.querySelector('[role=status]').textContent=ans==='어제 예약했어요'?ui("맞아요. 과거의 뜻은 그대로 두고 말끝을 공손하게 바꿨어요.", "Correct. The sentence still refers to the past, and the new ending is polite."):ui("연습 답안은 “어제 예약했어요.”예요. ‘예약했어’의 말끝을 ‘예약했어요’로 바꿔 보세요.", "Try 어제 예약했어요. (I made a reservation yesterday.) Change the ending of 예약했어 to 예약했어요.");};
  }
  function loan(panel) {
    const words=[['스테이크','steak',ui("한국어에서는 스 · 테 · 이 · 크 네 음절로 읽어요. 영어의 첫 자음 묶음 /st/와 끝 /k/를 그대로 붙여 읽는 습관 때문에 한국어 모음을 생략하기 쉬워요.", "Say it in four Korean syllables: 스 · 테 · 이 · 크 (seu-te-i-keu). If you use the English /st/ cluster or final /k/, it is easy to drop the Korean vowels."),'스테이크를 주문할게요.','steak','I’ll order the steak.'],['노트북','laptop',ui("한국어의 ‘노트북’은 흔히 휴대용 컴퓨터를 가리켜요. 영어 notebook의 공책이라는 뜻만 떠올리면 헷갈릴 수 있어요.", "In everyday Korean, 노트북 usually means a laptop. A paper notebook is a 공책."),'제 노트북으로 공부해요.','notebook','I study on my laptop.'],['서비스','on the house',ui("식당에서 “이건 서비스예요”라고 하면 무료로 더 준다는 뜻일 수 있어요. 상황에 따라 고객 응대나 용역을 뜻할 때도 있어요.", "At a restaurant, 이건 서비스예요 can mean “This is on the house.” In another context, 서비스 can mean customer service or paid work."),'이 음료는 서비스예요.','service','This drink is on the house.']];
    panel.innerHTML=`<div class="study-intro"><h2>${ui("영어에서 온 말, 한국어에서 쓰는 뜻", "Words borrowed from English and how they are used in Korean")}</h2><p>${ui("‘스테이크’처럼 빌려 온 말은 외래어예요. 영어와 뜻이나 쓰임이 달라진 표현을 흔히 ‘콩글리시’라고도 해요.", "A word borrowed into Korean, such as 스테이크 (steak), is a loanword. English-derived expressions whose meaning or use has changed in Korean are often called Konglish.")}</p></div>${words.map(([word,en,why,line,id,gloss])=>`<article class="panel guide-unit"><small lang="en">${en}</small><h3>${word}</h3><p>${why}</p><p class="study-note"><span lang="ko">${line}</span>${LingoUI.en?`<br><span lang="en">${gloss}</span>`:''}</p><button data-audio="study/audio/${id}.wav">${ui("▷ 단어 듣기", "▷ Listen to the word")}</button></article>`).join('')}<a href="#course/hotel-booking" class="back">${ui("두 문장 수업으로 →", "Go to the two-sentence lesson")}</a>`;wire(panel);
  }
  function songs(panel) {
    const tracks=[['원숭이 엉덩이는 빨개','키즈퐁당 · 베리퐁당','AVsdgTitM8Y',ui("색깔을 나타내는 ‘빨개’를 들어보세요.", "Listen for 빨개, which means “is red.”"),ui("“사과가 빨개.” → “사과가 빨개요.” 듣는 사람에게 공손하게 말하면 ‘요’가 더해져 노래할 때 음절 수도 달라져요.", "Both sentences mean “The apple is red.” 사과가 빨개 is casual. 사과가 빨개요 adds 요 for polite speech and adds a beat when sung."),'The monkey’s bottom is red'],['두껍아 두껍아','로티프렌즈','kyOjHIMAZXM',ui("누군가를 부르는 말에 귀를 기울여 보세요.", "Listen to how the singer calls to someone."),ui("받침 있는 이름 뒤에는 “민준아”, 받침 없는 이름 뒤에는 “지우야”처럼 ‘아/야’를 붙여 부를 수 있어요.", "Attach 아 to a name ending in a consonant, as in 민준아 (calling Minjun). Attach 야 after a vowel, as in 지우야 (calling Jiwoo)."),'Toad, toad']];
    panel.innerHTML=`<div class="study-intro"><h2>${ui("동요로 말맛 익히기", "Learn expressions through children’s songs")}</h2><p>${ui("한 곡을 고르고 핵심 표현을 들어본 뒤, 같은 표현으로 내 문장을 만들어 보세요.", "Choose a song, listen for the featured expression and use it to make your own sentence.")}</p></div><div class="study-nav">${tracks.map(([name,,,,,gloss],i)=>`<button data-song="${i}"><span lang="ko">${name}</span>${LingoUI.en?`<small class="guide-tab-gloss" lang="en">${gloss}</small>`:""}</button>`).join('')}</div><section class="panel guide-unit" id="song-box"></section>`;
    function show(index) {
      const [name,artist,id,cue,lesson,gloss]=tracks[index],host=panel.querySelector('#song-box');
      host.innerHTML=`<small lang="ko">${artist}</small><h3 lang="ko">${name}</h3>${LingoUI.en?`<p class="muted" lang="en">${gloss}</p>`:""}<p>${cue}</p><div id="movie"><button>${ui("▷ 동요 영상 불러오기", "▷ Load the song video")}</button></div><p><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${ui("YouTube에서 원곡 열기 ↗", "Open the original on YouTube")}</a></p><p class="study-note">${lesson}</p><a href="#guide/register">${ui("말투 바꾸기 연습 →", "Practice speech levels")}</a>　<a href="#course/basic-cafe">${ui("받아쓰기 연습 →", "Try dictation")}</a>`;
      host.querySelector('#movie button').onclick=()=>{panel.querySelector('audio')?.pause();host.querySelector('#movie').innerHTML=`<iframe class="song-player" title="${name}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1"></iframe>`;};
      panel.querySelectorAll('[data-song]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.song)===index));
    }
    panel.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>show(Number(b.dataset.song)));show(0);
    const local=document.createElement('section');
    local.className='panel guide-unit';local.innerHTML=`<small>${ui("K-Lingo 창작 반주", "Original K-Lingo accompaniment")}</small><h3 lang="ko">가나다 한 걸음</h3>${LingoUI.en?'<p class="muted" lang="en">One Step with Hangul</p>':""}
      <p>${ui("반주를 듣고 색이 바뀌는 줄을 따라 불러 보세요.", "Play the accompaniment and sing along with the highlighted line.")}</p>
      <audio controls preload="metadata" aria-label="${ui("가나다 한 걸음 반주", "Accompaniment for One Step with Hangul")}"></audio>
      <div class="lyric-lines">${[['가 나 다　한 걸음','ga na da, one step'],['라 마 바　두 걸음','ra ma ba, two steps'],['사 아 자　손뼉 짝','sa a ja, clap your hands'],['차 카 타 파 하','cha ka ta pa ha']].map(([ko,en])=>`<span><b lang="ko">${ko}</b>${LingoUI.en?`<small class="letter-reading" lang="en">${en}</small>`:''}</span>`).join('')}</div>`;
    panel.append(local);
    const music=local.querySelector('audio');music.src=asset('study/audio/letter-song.wav');
    function line() {local.querySelectorAll('.lyric-lines span').forEach((s,i)=>s.classList.toggle('singing',!music.ended && i===Math.floor(music.currentTime/3.84)));}
    music.ontimeupdate=music.onended=line;line();
    music.onplay=()=>{const frame=panel.querySelector('#movie iframe');if(frame)show(Number(panel.querySelector('[data-song][aria-pressed=true]').dataset.song));};
  }
  function addCheck(host,{question,choices,answer,why},english = {}) {
    const box=document.createElement('section');box.className='guide-unit';
    box.innerHTML=`<h4>${ui("확인해 보기", "Check your understanding")}</h4><p>${ui(question,english.question||question)}</p><div class="token-list" role="group" aria-label="${ui("연습 답 선택", "Choose an answer")}">${choices.map((text,i)=>`<button type="button" data-check-choice="${i}" aria-pressed="false">${ui(text,english.choices?.[i]||text)}</button>`).join('')}</div><p role="status"></p>`;
    box.querySelectorAll('[data-check-choice]').forEach(button=>button.onclick=()=>{
      box.querySelectorAll('[data-check-choice]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
      box.querySelector('[role=status]').textContent=(Number(button.dataset.checkChoice)===answer?ui("맞아요. ", "Correct. "):ui("다시 살펴보세요. ", "Take another look. "))+ui(why,english.why||why);
    });host.append(box);
  }
  function enrich(panel,section) {
    const extra={
      letters:{title:'글자를 읽는 순서부터 익혀요',intro:'Hangul groups consonants and vowels into syllable blocks. 한국어는 언어, 한글은 그 언어를 적는 문자예요.',rows:[
        ['오른쪽 모음과 아래쪽 모음','가 = ㄱ + ㅏ / 고 = ㄱ + ㅗ. ㅏ·ㅓ·ㅣ는 자음 오른쪽에, ㅗ·ㅜ·ㅡ는 자음 아래에 써요.','Read each block as one syllable, not as separate letters.'],
        ['한 글자, 세 자리','한 = ㅎ + ㅏ + ㄴ. 먼저 첫소리 ㅎ, 다음 모음 ㅏ, 마지막 받침 ㄴ을 읽어요. 한글은 ‘한 / 글’ 두 음절이에요.','Initial consonant + vowel + optional final consonant.'],
        ['모음 앞의 ㅇ','아·어·오의 첫 ㅇ은 자리를 채우며 소리가 없어요. 강·공의 끝 ㅇ은 코로 울리는 소리예요.','Initial ㅇ is silent; final ㅇ is pronounced like ng.'],
        ['다음에 만날 글자','기본 글자에 익숙해지면 ㄲ·ㄸ·ㅃ·ㅆ·ㅉ와 ㅐ·ㅔ·ㅘ·ㅝ 같은 모음도 익혀요. 예: 개 / 게 / 와 / 워. 글자의 생김새와 소리를 함께 확인하세요.','Start with basic letters, then learn compound vowels and tense consonants.']
      ],check:{question:'‘한’에서 받침은 무엇인가요?',choices:['ㅎ','ㅏ','ㄴ'],answer:2,why:'글자 아래에 있는 ㄴ이 받침이에요. ㅎ은 첫소리이고 ㅏ는 모음이에요.'}},
      sounds:{title:'소리의 세기와 숨을 따로 느껴요',intro:'Plain, tense and aspirated consonants are different sound categories. 된소리는 단순히 더 크게 말하는 소리가 아니에요.',rows:[
        ['예사소리 · 된소리 · 거센소리','가 / 까 / 카 · 다 / 따 / 타 · 바 / 빠 / 파 · 자 / 짜 / 차. 같은 조음 위치에서 시작하되 긴장과 내보내는 숨의 방식이 달라져요.','Keep the place of articulation similar while changing the way the sound starts.'],
        ['손바닥으로 확인하기','입 앞에 손바닥을 두고 ‘타·파·카’를 말해 보세요. 거센소리에서 나오는 숨을 느껴요. 된소리를 연습할 때 목을 지나치게 조이거나 소리를 지를 필요는 없어요.','Feel the air burst; avoid straining your throat.'],
        ['뜻이 바뀌는 짝','달(moon) / 딸(daughter) / 탈(mask), 불(fire) / 뿔(horn) / 풀(grass). 한 번에 한 세트씩 비교해요. 모든 자음에 세 종류가 다 있는 것은 아니에요.','Listen for the first consonant, not just the overall loudness.']
      ],check:{question:'‘된소리’ 연습 방법으로 알맞은 것은?',choices:['목을 아프게 조이며 크게 외쳐요.','같은 조음 위치에서 소리 시작의 긴장을 비교해요.'],answer:1,why:'된소리는 큰 목소리와 같은 뜻이 아니에요. 편안한 음량에서 짧고 단단한 시작을 연습해요.'}},
      liaison:{title:'이어 읽기 외에도 소리가 바뀌어요',intro:'Spelling stays the same even when sounds change in context. 아래 [ ]는 이해를 돕는 발음 표시이며 길이 표시는 생략했어요.',rows:[
        ['받침의 대표 소리','낮 [낟] · 옷 [옫]. 음절 끝에서는 여러 받침이 같은 소리로 모여요. 조사와 이으면 낮에 [나제], 옷이 [오시]처럼 원래 자음이 드러나요.','A final consonant may sound different before a vowel.'],
        ['비음화 · 코소리 앞','국물 [궁물], 먹는 [멍는], 앞문 [암문]. ㄱ·ㄷ·ㅂ 계열 받침은 ㄴ·ㅁ 앞에서 코소리로 바뀌어요.','A stop becomes a nasal before ㄴ or ㅁ.'],
        ['유음화 · ㄴ과 ㄹ','신라 [실라], 설날 [설랄]. ㄴ과 ㄹ이 이웃할 때 [ㄹㄹ]로 나는 대표 예예요. 모든 ㄴ·ㄹ 조합에 무조건 적용하지는 않아요.','Learn these common ㄹㄹ examples as complete words.'],
        ['구개음화 · 이와 만나기','같이 [가치], 굳이 [구지]. ㄷ·ㅌ 받침 뒤에 조사·접미사의 ㅣ가 오면 ㅈ·ㅊ 소리로 바뀌는 경우예요.','The ending consonant changes before grammatical 이.'],
        ['ㅎ과 거센소리','놓고 [노코], 좋다 [조타]. ㅎ과 ㄱ·ㄷ 등이 만나 거센소리가 돼요. 좋아요 [조아요]에서는 ㅎ이 발음되지 않아요.','ㅎ can combine with another consonant or disappear before a vowel.'],
        ['겹받침 이어 읽기','읽어요 [일거요], 앉아요 [안자요]. 겹받침 뒤에 모음 어미가 오면 뒤 자음이 다음 음절로 이어져요. 값이 [갑씨]의 ㅅ은 된소리로 나요.','In these clusters, the second consonant moves to the next syllable.']
      ],check:{question:'‘먹는’의 표준 발음은?',choices:['머그는','멍는','먹뜨는'],answer:1,why:'ㄱ 받침이 ㄴ 앞에서 [ㅇ]으로 바뀌어 [멍는]으로 읽어요. 글로는 ‘먹는’을 유지해요.'}},
      mouth:{title:'그림을 보고, 실제 움직임을 느껴요',intro:'These are simplified teaching diagrams, not a measurement of your mouth. 화자와 뒤따르는 모음에 따라 혀 모양은 조금씩 달라져요.',rows:[
        ['입술 · 치아 · 잇몸','입술은 ㅂ·ㅁ처럼 입 앞을 막는 데 쓰여요. ㄷ·ㄴ의 혀끝은 치아를 세게 누르기보다 윗앞니 뒤 잇몸 부근에 닿아요.','Lips and the gum ridge are different contact points.'],
        ['센입천장 · 여린입천장','입천장 앞의 단단한 부분과 뒤의 부드러운 부분을 구별해요. ㄱ·ㅋ는 혀 뒤쪽을 여린입천장에 가까이 올려 만들어요.','Velar sounds use the back of the tongue.'],
        ['입과 코의 공기 길','마·나·앙을 말하면 코의 울림을 느낄 수 있어요. 모음이 달라지면 입 벌림과 혀의 높이도 함께 바뀌어요.','For nasal consonants, air passes through the nose.']
      ],check:{question:'ㅂ·ㅃ·ㅍ을 시작할 때 주로 닿는 곳은?',choices:[ui("두 입술", "Both lips"),'혀 뒤와 목젖'],answer:0,why:'두 입술을 붙여 공기를 막았다가 떼는 소리예요.'}},
      register:{title:'존댓말은 ‘요’만 붙이는 규칙이 아니에요',intro:'Politeness toward the listener and honorification of the subject are separate choices.',rows:[
        ['듣는 사람에게 공손하게','먹어 → 먹어요 / 가 → 가요 / 했어 → 했어요. 하지만 “먹는다요”처럼 아무 말끝에 요를 붙이지는 않아요. 해요체에 맞는 활용을 골라요.','Choose the correct polite ending, not a mechanical extra 요.'],
        ['행동하는 사람 높이기','친구가 와요 / 선생님이 오세요. 오- + -시- + -어요 → 오세요. 내가 하는 행동에는 보통 자신을 높이는 -시-를 붙이지 않아요.','-시- honors the person doing the action.'],
        ['낱말이 바뀌기도 해요','먹다 → 드시다, 자다 → 주무시다, 있다 → 계시다(사람이 머무는 뜻). “선생님이 교실에 계세요.”처럼 주체에 맞춰 골라요.','Some common verbs have special honorific forms.'],
        ['‘저·제가·제’로 말하기','나 → 저, 내가 → 제가, 내 책 → 제 책. “제가 예약했어요.”처럼 자신의 말은 낮추고 듣는 사람에게 공손하게 말할 수 있어요.','저 is the humble first-person form; 제가 and 제 are related forms.'],
        ['반말로 바꾸기 전 관계 확인','나이가 비슷해도 처음 만났다면 해요체로 시작하는 편이 무난해요. “우리 말 놓을까요?”로 서로 편하게 말해도 되는지 확인할 수 있어요.','Closeness and mutual agreement matter, not age alone.']
      ],check:{question:'선생님이 오는 일을 친구에게 반말로 말하면서 선생님을 높이면?',choices:['선생님이 오셨어.','선생님이 왔어요.'],answer:0,why:'오셨어의 -시-는 선생님을 높이고, -어는 듣는 친구에게 쓰는 반말이에요. 주체 높임과 상대 높임은 따로 선택할 수 있어요.'}},
      loan:{title:'익숙한 영어와 다른 한국어 쓰임',intro:'Loanwords follow Korean sounds and meanings. 영어와 닮았어도 한국어에서 뜻과 쓰임을 다시 확인해요.',rows:[
        ['콘센트 · outlet / socket','“콘센트가 어디에 있어요?”는 전기 플러그를 꽂는 곳을 묻는 말이에요. 영어 consent(동의)와 연결해 해석하지 않아요.','Is there a power outlet nearby?'],
        ['핸드폰 · mobile phone','한국어 일상 대화의 핸드폰은 휴대 전화예요. 영어로 말할 때는 mobile phone이나 cell phone이 자연스러워요.','제 핸드폰을 찾고 있어요. — I am looking for my phone.'],
        ['원룸 · studio apartment','원룸은 보통 주요 생활 공간이 한 방에 모인 주거 형태를 가리켜요. 영어 문장의 one room과 쓰임이 완전히 같지는 않아요.','학교 근처 원룸에 살아요. — I live in a studio near school.'],
        ['아이쇼핑 · window-shopping','물건을 사기보다 구경하는 일을 한국어에서 아이쇼핑이라고 해요. 영어로는 window-shopping이라고 표현해요.','오늘은 아이쇼핑만 했어요. — I only went window-shopping today.'],
        ['스테이크를 한국어 리듬으로','스 / 테 / 이 / 크를 천천히 읽은 뒤 이어 말해요. 영어 steak와 달리 한국어에서는 네 음절로 나누고, 끝의 크에 있는 ㅡ도 말해요.','Keep the Korean vowels instead of forcing an English consonant cluster.']
      ],check:{question:'영어로 ‘콘센트’를 자연스럽게 말하면?',choices:['consent','power outlet'],answer:1,why:'한국어 콘센트는 전기 플러그를 꽂는 곳이에요. 영어 consent는 동의라는 다른 뜻이에요.'}},
      songs:{title:'노래를 듣고 내 문장으로 바꿔요',intro:'Listen for a pattern, then make your own sentence. 외부 영상은 원 게시자의 재생 정책에 따라 재생돼요.',rows:[
        ['색깔 표현 바꾸기','사과가 빨개요 / 바다가 파래요 / 눈이 하얘요. 빨갛다·파랗다·하얗다가 -아요/어요와 만나 모양이 달라져요.','The apple is red. The sea is blue. The snow is white.'],
        ['부르는 말 알아보기','민준아 / 지우야. 가까운 사람의 이름에 아·야를 붙일 수 있어요. 선생님이나 처음 만난 사람에게는 알맞은 호칭을 사용해요.','Calling a close friend by name is different from addressing a teacher.'],
        ['짧게 듣고 써 보기','한 번에 한 줄을 듣고 기억나는 표현을 써 보세요. 채점이 필요하면 수준별 수업의 받아쓰기로 이어가요.','Pause after a short phrase and write what you heard.']
      ]}
    }[section];
    if(!extra)return;
    const box=document.createElement('section');box.className='panel guide-unit guide-expansion';
    const english = EnglishGuide.expansions[section];
    const rows = LingoUI.en
      ? english.rows.map(([title, explanation, example, meaning])=>`<details><summary>${title}</summary><p>${explanation}</p>${example?EnglishGuide.example(example,meaning):''}</details>`)
      : extra.rows.map(([title,ko,en])=>`<details><summary>${title}</summary><p>${ko}</p><p class="muted" lang="en">${en}</p></details>`);
    box.innerHTML=`<h3>${ui(extra.title,english.title)}</h3><p>${ui(extra.intro,english.intro)}</p>`+rows.join('');
    if(section==='liaison')box.insertAdjacentHTML('beforeend','<p class="muted">'+ui('규칙 참고: ','Pronunciation reference: ')+'<a href="https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0002" target="_blank" rel="noopener">'+ui("국립국어원 표준 발음법 제9·12·14·17·18·20항", "National Institute of Korean Language, Standard Pronunciation Rules, Articles 9, 12, 14, 17, 18 and 20")+'</a></p>');
    if(section==='register')box.insertAdjacentHTML('beforeend','<p class="muted">'+ui('뜻 참고: ','Definition reference: ')+'<a href="https://krdict.korean.go.kr/eng/dicSearch/SearchView?ParaWordNo=77102" target="_blank" rel="noopener">'+ui("한국어기초사전 — 주체 높임법", "Korean-English Learners’ Dictionary: subject honorification")+'</a></p>');
    panel.append(box);if(extra.check)addCheck(box,extra.check,english);
  }
  return { page, stop, asset, listen };
})();
