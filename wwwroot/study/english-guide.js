const EnglishGuide = (() => {
  const labels = {
    letters: 'Hangul basics', sounds: 'Plain, tense and aspirated sounds', liaison: 'Connected pronunciation',
    mouth: 'Tongue placement', intonation: 'Rhythm and intonation', 'word-order': 'Korean word order',
    pronouns: 'When to omit I and you', grammar: 'Particles and endings', register: 'Polite and casual speech',
    loan: 'Loanwords and Konglish', songs: 'Learn with songs'
  };
  const grammar = {
    particles: {
      "label": "Object markers",
      "parts": [
        "객실 means a guest room, the thing being booked.",
        "을 marks the object. Use it after a word ending in a consonant, such as 객실.",
        "예약해요 is the polite form of “book” or “make a reservation.”"
      ],
      "contrast": "자리를 예약해요. (I book a seat.) 자리 ends in a vowel, so its object marker is 를.",
      "question": "Which object marker goes after 커피 (coffee)?",
      "why": "The last syllable 피 ends in a vowel, so the form is 커피를."
    },
    topic: {
      "label": "Two uses of 는",
      "translation": "I read a book. / It’s a book that someone reads.",
      "parts": [
        "는 makes 저 (polite “I”) the topic. It can also mark a contrast.",
        "-는 lets the verb 읽다 (to read) modify the following noun, 책 (book).",
        "책 means book. 읽는 describes which book."
      ],
      "contrast": "Use 은 after a consonant, as in 학생은 (as for the student), and 는 after a vowel, as in 저는 (as for me). In 읽는 책 (a book someone reads), -는 modifies a noun by changing the verb 읽다.",
      "question": "Which example uses a verb ending to describe a noun?",
      "choices": [
        "저는 (as for me)",
        "친구는 (as for my friend)",
        "읽는 책 (a book someone reads)"
      ],
      "why": "-는 in 읽는 turns 읽다 into a modifier of 책. In 저는 and 친구는, 는 is a particle attached to a noun or pronoun."
    },
    past: {
      "label": "Polite past",
      "parts": [
        "예약 names the action, making a reservation.",
        "-였- marks the past after 하-. 하였- contracts to 했-.",
        "-어요 is a polite sentence ending."
      ],
      "contrast": "지금 예약해요. (I’m booking now.) / 어제 예약했어요. (I booked yesterday.) Compare 먹다 → 먹었어요 (ate) and 가다 → 갔어요 (went).",
      "question": "Which form is the everyday polite past of 하다 (to do)?",
      "why": "하- + -였- + -어요 gives 하였어요, commonly shortened to 했어요. It combines past time and politeness."
    },
    time: {
      "label": "When",
      "parts": [
        "-ㄹ lets the verb 가다 (to go) modify the following noun 때.",
        "때 is a noun for a time or period. Leave a space before it.",
        "전화해요 means “I call,” the action that happens at that time."
      ],
      "contrast": "학생 때 means “when I was a student.” 갈 때 means “when I go.”",
      "question": "Which spelling has the right spacing for “when I study”?",
      "why": "Leave a space before 때 because it is a noun. Attach the particle 까지 directly to 때: 공부할 때까지 (until I study)."
    },
    until: {
      "label": "Until that time",
      "parts": [
        "끝날 comes from 끝나- + -ㄹ. It modifies 때.",
        "때 names the time when the class ends.",
        "까지 marks the endpoint of the wait.",
        "는 highlights that period or contrasts it with another one."
      ],
      "contrast": "끝날 때까지 means “until it ends.” 끝날 때까지는 brings the period up to that point into focus. The sentence leaves open what happens afterward.",
      "question": "이번 주까지는 바빠요. (I’m busy through this week, at least.) Can you be sure that next week is free?",
      "choices": [
        "Yes, next week is definitely free.",
        "No, more context is needed."
      ],
      "why": "는 highlights or contrasts this week’s time span. It leaves the time outside that span open."
    },
    want: {
      "label": "Want to",
      "parts": [
        "마시- is the stem of 마시다 (to drink).",
        "-고 connects the verb with 싶다.",
        "싶어요 expresses a wish. Leave a space before it."
      ],
      "contrast": "Write 예약하고 싶어요 with a space before 싶어요. It means “I want to make a reservation.”",
      "question": "Which spelling has the right spacing for “I want to learn”?",
      "why": "Attach -고 directly to the verb, then leave a space before 싶어요."
    },
    request: {
      "label": "Polite requests",
      "parts": [
        "물 means water, the item being requested.",
        "한 잔 means one glass or cup.",
        "주세요 makes the request polite."
      ],
      "contrast": "물 줘. (Give me water.) is casual. 물 주세요. (Water, please.) is appropriate with someone you just met.",
      "question": "How would you politely ask a staff member to speak slowly?",
      "choices": [
        "천천히 말해 주세요. (Please speak slowly.)",
        "너 천천히 말해. (You, speak slowly.)"
      ],
      "why": "Use -아/어 주세요 to politely ask someone to do something."
    },
    subject: {
      "label": "Subject markers",
      "parts": [
        "친구 is the friend who is coming.",
        "가 marks the subject after a vowel. Use 이 after a consonant.",
        "와요 is the polite form of 오다 (to come)."
      ],
      "contrast": "학생이 와요. (A student is coming.) / 친구가 와요. (A friend is coming.) To answer 누가 와요? (Who is coming?), identify the person with 가 or 이. 친구는 와요 can mean “As for my friend, they’re coming” and may contrast with other people.",
      "question": "누가 문을 열었어요? (Who opened the door?) Which answer identifies a person?",
      "choices": [
        "민지가 열었어요. (Minji opened it.)",
        "문에서 열었어요. (It was opened at the door.)"
      ],
      "why": "가 marks Minji as the person who did it. Polite “I” with 가 is 제가."
    },
    place: {
      "label": "Location and actions",
      "parts": [
        "도서관 means library.",
        "에서 marks where the action takes place.",
        "공부해요 means “I study,” the action happening at the library."
      ],
      "contrast": "도서관에 있어요. (I’m at the library.) / 도서관에서 공부해요. (I study at the library.) English “at” can translate both particles, depending on the action.",
      "question": "Which particle marks where the action happens? 학교___ 한국어를 배워요. (I learn Korean at school.)",
      "why": "학교에서 marks the place where you learn. 학교까지 sets an endpoint: as far as the school."
    },
    destination: {
      "label": "Direction and means",
      "parts": [
        "학교 names the school you’re heading toward.",
        "로 marks direction. Use 로 after a vowel or final ㄹ.",
        "가요 is the polite form of 가다 (to go)."
      ],
      "contrast": "학교에 가요 focuses on school as the destination. 학교로 가요 can emphasize the direction. Compare 집으로 가요 (I’m heading home) and 서울로 가요 (I’m heading to Seoul). 로 can mark a means as well, as in 버스로 (by bus).",
      "question": "서울 (Seoul) ends in ㄹ. Which form means “toward Seoul”?",
      "why": "Use 로 after final ㄹ, as in 길로 (toward the road), 서울로 (toward Seoul), and 지하철로 (by subway, in context)."
    },
    range: {
      "label": "From and until",
      "parts": [
        "아홉 시 + 부터 means “from nine,” the start.",
        "다섯 시 + 까지 means “until five,” the end.",
        "일해요 means “I work” during that period."
      ],
      "contrast": "월요일부터 금요일까지 (Monday through Friday). 집에서 학교까지 (from home to school). 에서 can mark a starting place. Attach 부터 and 까지 to the preceding words.",
      "question": "Which particle marks the end of a range?",
      "why": "부터 marks the start. 까지 marks the end and can mean “until,” “through” or “by” in English."
    },
    also: {
      "label": "Also",
      "parts": [
        "저 is the humble form of “I.”",
        "도 adds another item or person, like “also” or “too.”",
        "한국어를 배워요 means “I learn Korean,” the same action as someone else."
      ],
      "contrast": "민수도 와요. (Minsu is coming, too.) 커피도 마셔요. (I drink coffee, too.) 도 often replaces 이/가 or 을/를, or follows another particle, as in 학교에도 (to school as well).",
      "question": "Your friend ordered coffee and you want some too. What do you say?",
      "choices": [
        "저도 커피 주세요. (Coffee for me too, please.)",
        "저만 커피 주세요. (Coffee just for me, please.)"
      ],
      "why": "도 adds your choice to your friend’s. 만 limits the request to you."
    },
    only: {
      "label": "Only",
      "parts": [
        "물 is the item you’re choosing.",
        "만 limits the request to that item, like “only” or “just.”",
        "주세요 is a polite request."
      ],
      "contrast": "오늘만 쉬어요. (I’m off today only.) 한 번만 말해 주세요. (Please say it only once.) 물도 means “water too.” 물만 means “only water.”",
      "question": "What does 만 do in 오 분만 (just five minutes)?",
      "choices": [
        "It limits the length of time.",
        "It indicates movement to a place."
      ],
      "why": "It limits the requested wait to five minutes."
    },
    and: {
      "label": "And",
      "parts": [
        "먹- is the stem of 먹다 (to eat).",
        "-고 joins ideas or actions, like “and” or “and then.”",
        "쉬어요 means “I rest,” the action that follows here."
      ],
      "contrast": "방이 넓고 밝아요. (The room is spacious and bright.) lists two qualities. 밥을 먹고 쉬어요. (I eat and then rest.) implies a sequence here.",
      "question": "What does -고 do in 방이 크고 밝아요? (The room is big and bright.)",
      "choices": [
        "It links two qualities.",
        "It says the room gets bigger before getting brighter."
      ],
      "why": "It joins 크다 (to be big) and 밝다 (to be bright). Here the qualities have no time order."
    },
    reason: {
      "label": "Because",
      "parts": [
        "오- + -아서 becomes 와서. It gives the reason for what follows.",
        "집에 names where the speaker is staying: at home.",
        "있어요 means “I am” or “I stay” in this context."
      ],
      "contrast": "배가 아파서 쉬었어요. (I rested because my stomach hurt.) gives a reason. 학교에 가서 공부해요. (I go to school and study there.) links movement to an activity at that place.",
      "question": "In 길이 막혀서 늦었어요. (I was late because of traffic.), what does the first part tell you?",
      "choices": [
        "Why the speaker was late.",
        "What the speaker plans to do."
      ],
      "why": "-아/어서 links the traffic jam with the result, being late."
    },
    condition: {
      "label": "If and when",
      "parts": [
        "있- ends in a consonant, so add -으면 to introduce a condition.",
        "같이 means “together.”",
        "가요 means “go,” the action that follows if the condition is met."
      ],
      "contrast": "가다 → 가면 (if you go), 먹다 → 먹으면 (if you eat), 살다 → 살면 (if you live). Use -면 after a vowel or ㄹ. 봄이 오면 꽃이 피어요. (When spring comes, flowers bloom.) shows a recurring condition.",
      "question": "How do you say “if you eat,” using 먹다?",
      "why": "The stem 먹- ends in ㄱ, so attach -으면 to form 먹으면."
    },
    future: {
      "label": "Plans and predictions",
      "parts": [
        "읽- ends in a consonant, so add -을.",
        "거 is the everyday short form of 것 (thing).",
        "Combine 거 with 예요 to make 거예요."
      ],
      "contrast": "갈 거예요 (I’ll go), 먹을 거예요 (I’ll eat), 만들 거예요 (I’ll make it). Leave a space before 거예요. It can also express a prediction, as in 비가 올 거예요. (It’ll probably rain.)",
      "question": "Which spelling is correct for “I’m going to go”?",
      "why": "Leave a space after 갈, and write 거예요 with 예요."
    },
    ability: {
      "label": "Can and cannot",
      "parts": [
        "읽- + -을 modifies the noun 수.",
        "수 is part of a pattern for ability or possibility.",
        "있어요 completes the meaning “can do it.”"
      ],
      "contrast": "갈 수 있어요 (can go), 먹을 수 있어요 (can eat), 만들 수 있어요 (can make it). Leave a space on both sides of 수. 할 수 없어요 means “cannot do it.”",
      "question": "Which spelling has the right spacing for “I can read”?",
      "why": "수 is a dependent noun. Write it separately from both 읽을 and 있어요."
    },
    negative: {
      "label": "Negation",
      "parts": [
        "오늘은 puts today in focus and can contrast it with other days.",
        "수영을 names the action, swimming.",
        "못 해요 means the speaker cannot do it because of ability or circumstances."
      ],
      "contrast": "안 가요. (I’m not going.) / 못 가요. (I can’t go.) 안 can negate a state as well: 안 추워요. (It isn’t cold.)",
      "question": "You want to go, but the trains have stopped. Which sentence fits?",
      "choices": [
        "기차가 없어서 못 가요. (I can’t go because there’s no train.)",
        "기차가 없어서 안 추워요. (I’m not cold because there’s no train.)"
      ],
      "why": "못 expresses that circumstances prevent you from doing something."
    },
    together: {
      "label": "And and with",
      "parts": [
        "친구 + 하고 means “with a friend.”",
        "영화를 marks the movie as the thing being watched.",
        "봐요 is the polite form of 보다 (to watch or see)."
      ],
      "contrast": "사과하고 배 means “an apple and a pear.” Use 와 after a vowel (친구와, with a friend) and 과 after a consonant (선생님과, with a teacher). 하고 is common in speech and attaches to the noun.",
      "question": "동생 (younger sibling) ends in a consonant. Which form means “with my younger sibling”?",
      "why": "Use 과 after a noun ending in a consonant and 와 after one ending in a vowel."
    }
  };
  const expansions = {
    letters: {
      "title": "Build and read a syllable block",
      "intro": "Korean is the language. Hangul is the writing system. Each block represents one syllable.",
      "rows": [
        [
          "Vowels to the right and below",
          "Write ㅏ, ㅓ and ㅣ to the right of the consonant. Write ㅗ, ㅜ and ㅡ below it.",
          "가 = ㄱ + ㅏ / 고 = ㄱ + ㅗ",
          "ga / go"
        ],
        [
          "Three positions in a block",
          "Read the initial consonant first, then the vowel, then the final consonant if there is one.",
          "한 = ㅎ + ㅏ + ㄴ / 한글 = 한 + 글",
          "han / Hangul, the Korean alphabet"
        ],
        [
          "The letter ㅇ before a vowel",
          "Initial ㅇ fills the empty consonant position and is silent. At the end of a syllable it sounds like ng.",
          "아 · 어 · 오 / 강 · 공",
          "a · eo · o / gang · gong"
        ],
        [
          "After the basic letters",
          "Learn tense consonants such as ㄲ and ㄸ, and more vowels such as ㅐ, ㅔ, ㅘ and ㅝ. Learn their written shapes and sounds together.",
          "개 / 게 / 와 / 워",
          "gae / ge / wa / wo"
        ]
      ],
      "question": "Which letter at the bottom of 한 is the final consonant?",
      "why": "ㄴ is the final consonant. ㅎ is the first sound and ㅏ is the vowel."
    },
    sounds: {
      "title": "Compare air and tension separately",
      "intro": "Korean contrasts plain, tense and aspirated consonants. Tense consonants use a firm onset at a comfortable volume.",
      "rows": [
        [
          "Plain, tense and aspirated",
          "The sounds in each set use a similar place of articulation. The amount of air and tension changes.",
          "가 / 까 / 카 · 다 / 따 / 타 · 바 / 빠 / 파 · 자 / 짜 / 차",
          "ga / kka / ka · da / tta / ta · ba / ppa / pa · ja / jja / cha"
        ],
        [
          "Feel the burst of air",
          "Hold your palm in front of your mouth as you say the aspirated syllables. Practice the tense sounds without straining your throat.",
          "타 · 파 · 카",
          "ta · pa · ka"
        ],
        [
          "The first consonant can change the meaning",
          "Compare one set at a time. Some consonants have fewer than three forms.",
          "달 / 딸 / 탈 · 불 / 뿔 / 풀",
          "moon / daughter / mask · fire / horn / grass"
        ]
      ],
      "question": "How can you practice tense consonants?",
      "choices": [
        "Shout while squeezing your throat.",
        "Keep the same contact point and compare how firmly the sound starts."
      ],
      "why": "Try a short, firm onset at a comfortable volume."
    },
    liaison: {
      "title": "Other sound changes in connected speech",
      "intro": "The spelling stays the same. The forms in brackets show pronunciation and omit vowel length marks.",
      "rows": [
        [
          "Sounds at the end of a syllable",
          "Several written consonants share a final sound. Before a vowel-initial particle, the original consonant can be heard again.",
          "낮 [낟] / 낮에 [나제] · 옷 [옫] / 옷이 [오시]",
          "daytime / during the day · clothes / clothes (subject)"
        ],
        [
          "Nasalization before ㄴ or ㅁ",
          "Final stops in the ㄱ, ㄷ and ㅂ groups become nasal consonants before ㄴ or ㅁ.",
          "국물 [궁물], 먹는 [멍는], 앞문 [암문]",
          "broth, eating (before a noun), front door"
        ],
        [
          "When ㄴ meets ㄹ",
          "In common words such as these, neighboring ㄴ and ㄹ become [ㄹㄹ]. Some combinations follow a different pattern.",
          "신라 [실라], 설날 [설랄]",
          "Silla, Lunar New Year’s Day"
        ],
        [
          "Palatalization before 이",
          "Final ㄷ and ㅌ can turn into ㅈ and ㅊ before the vowel ㅣ in certain grammatical endings.",
          "같이 [가치], 굳이 [구지]",
          "together, insistently or going out of one’s way"
        ],
        [
          "ㅎ and aspiration",
          "ㅎ can combine with ㄱ or ㄷ to make an aspirated sound. In 좋아요 the ㅎ disappears before the vowel.",
          "놓고 [노코], 좋다 [조타], 좋아요 [조아요]",
          "put down and…, to be good, is good or I like it"
        ],
        [
          "Linking two written final consonants",
          "In these examples, the second consonant moves to the next syllable. The ㅅ of 값이 becomes tense.",
          "읽어요 [일거요], 앉아요 [안자요], 값이 [갑씨]",
          "read, sit, price (subject)"
        ]
      ],
      "question": "How is 먹는 (eating, before a noun) pronounced in standard Korean?",
      "why": "Final ㄱ becomes [ㅇ] before ㄴ. The pronunciation is [멍는]. The spelling is still 먹는."
    },
    mouth: {
      "title": "Compare the diagram with your own movement",
      "intro": "Each diagram shows a simplified position. Tongue shape can vary with the speaker and the next vowel.",
      "rows": [
        [
          "Lips, teeth and gum ridge",
          "The lips come together for ㅂ and ㅁ. For ㄷ and ㄴ, the tongue tip touches near the ridge behind the upper front teeth.",
          "ㅂ · ㅁ / ㄷ · ㄴ",
          "lip sounds / tongue-tip sounds"
        ],
        [
          "Hard and soft palate",
          "The roof of the mouth is hard at the front and soft at the back. Raise the back of the tongue toward the soft palate for ㄱ and ㅋ.",
          "ㄱ · ㅋ",
          "sounds made at the soft palate"
        ],
        [
          "Air through the mouth or nose",
          "Say 마, 나 and 앙 to feel the resonance in your nose. The opening of the mouth and the height of the tongue vary with the vowel.",
          "마 · 나 · 앙",
          "ma · na · ang"
        ]
      ],
      "question": "Which parts touch when you start ㅂ, ㅃ or ㅍ?",
      "choices": [
        "The upper and lower lips.",
        "The back of the tongue and the uvula."
      ],
      "why": "Both lips close to block the air and then open to release it."
    },
    register: {
      "title": "Politeness involves more than adding 요",
      "intro": "Politeness toward the listener and respect for the person acting are separate choices.",
      "rows": [
        [
          "Choose an ending for the listener",
          "Use the everyday polite form appropriate to the verb. For example, 먹는다요 is not a standard polite form.",
          "먹어 → 먹어요 / 가 → 가요 / 했어 → 했어요",
          "eat / go / did, casual to polite"
        ],
        [
          "Honor the person acting",
          "오- + -시- + -어요 gives 오세요. In ordinary conversation, speakers usually avoid honoring their own actions with -시-.",
          "친구가 와요. / 선생님이 오세요.",
          "A friend is coming. / The teacher is coming."
        ],
        [
          "Some verbs have honorific forms",
          "Use the appropriate honorific verb for the person you are talking about.",
          "먹다 → 드시다 / 자다 → 주무시다 / 있다 → 계시다. 선생님이 교실에 계세요.",
          "eat / sleep / be somewhere, ordinary to honorific. The teacher is in the classroom."
        ],
        [
          "Humble first-person forms",
          "With polite speech, you can use 저 for I, 제가 when marking the subject and 제 for my.",
          "나 → 저 / 내가 → 제가 / 내 책 → 제 책. 제가 예약했어요.",
          "I / I (subject) / my book, plain to humble. I made the reservation."
        ],
        [
          "Agree before using casual speech",
          "Use everyday polite speech when you first meet, even if you are close in age. Check whether both of you are comfortable switching to casual speech.",
          "우리 말 놓을까요?",
          "Shall we speak casually with each other?"
        ]
      ],
      "question": "Which sentence honors the teacher while using casual speech with a friend?",
      "choices": [
        "선생님이 오셨어. (The teacher came.)",
        "선생님이 왔어요. (The teacher came.)"
      ],
      "why": "The honorific -시- in 오셨어 shows respect to the teacher. The casual ending -어 is used with your friend."
    },
    loan: {
      "title": "Familiar words with Korean meanings",
      "intro": "Loanwords follow Korean sound patterns. Their meanings can differ from the English words they resemble.",
      "rows": [
        [
          "콘센트 · outlet or socket",
          "콘센트 is where you plug in an electrical cord. English consent means agreement or permission.",
          "콘센트가 어디에 있어요?",
          "Where is the power outlet?"
        ],
        [
          "핸드폰 · mobile phone",
          "핸드폰 is the everyday Korean word for a mobile phone or cell phone.",
          "제 핸드폰을 찾고 있어요.",
          "I’m looking for my phone."
        ],
        [
          "원룸 · studio apartment",
          "원룸 usually refers to a home with its main living spaces in one room.",
          "학교 근처 원룸에 살아요.",
          "I live in a studio near school."
        ],
        [
          "아이쇼핑 · window-shopping",
          "Use 아이쇼핑 for browsing shops without intending to buy anything.",
          "오늘은 아이쇼핑만 했어요.",
          "I only went window-shopping today."
        ],
        [
          "Say 스테이크 in Korean syllables",
          "Read the four syllables slowly, then join them. Say the final vowel ㅡ in 크.",
          "스 / 테 / 이 / 크",
          "seu / te / i / keu (steak)"
        ]
      ],
      "question": "What is the natural English equivalent of 콘센트?",
      "why": "콘센트 is a power outlet. English consent means agreement or permission."
    },
    songs: {
      "title": "Use a pattern from a song in your own sentence",
      "intro": "Listen for an expression and reuse it in a new sentence. External videos play according to the publisher’s availability.",
      "rows": [
        [
          "Change the color",
          "When 빨갛다, 파랗다 and 하얗다 take everyday polite endings, their forms change.",
          "사과가 빨개요. / 바다가 파래요. / 눈이 하얘요.",
          "The apple is red. / The sea is blue. / The snow is white."
        ],
        [
          "Call someone by name",
          "아 and 야 are common after a close friend’s name. Use an appropriate title for a teacher or someone you just met.",
          "민준아 / 지우야",
          "Minjun! / Jiwoo!"
        ],
        [
          "Listen to a line and write it",
          "Play a short line, pause and write what you remember. To check your work, try dictation in one of the lessons."
        ]
      ]
    }
  };
  function example(ko,en) {
    return `<p class="guide-example"><b lang="ko">${esc(ko)}</b><br><span class="muted" lang="en">${esc(en)}</span></p>`;
  }
  return {labels,grammar,expansions,example};
})();
