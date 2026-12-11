// One row per card. Browser pages and the notification worker use the same deck.
const DailyWords = (() => {
  const rows = `주문|order|커피를 주문할게요.|I’ll order coffee.
잔|cup|차 한 잔 주세요.|One cup of tea, please.
얼음|ice|얼음은 조금만 넣어 주세요.|Just a little ice, please.
계산|payment|계산은 어디서 해요?|Where do I pay?
포장|takeout|포장해 주세요.|To go, please.
길|way|이 길로 가면 돼요?|Can I go this way?
역|station|역까지 걸어가요.|I walk to the station.
오른쪽|right|오른쪽으로 가세요.|Please go to the right.
왼쪽|left|왼쪽에 약국이 있어요.|There’s a pharmacy on the left.
신호등|traffic light|신호등 앞에서 만나요.|Let’s meet by the traffic light.
인사|greeting|먼저 인사를 했어요.|I said hello first.
이름|name|이름이 뭐예요?|What’s your name?
친구|friend|친구와 같이 왔어요.|I came with a friend.
고향|hometown|제 고향은 부산이에요.|My hometown is Busan.
취미|hobby|취미는 그림 그리기예요.|My hobby is drawing.
약속|appointment|내일 약속이 있어요.|I have plans tomorrow.
시간|time|몇 시에 시간이 돼요?|What time are you free?
오전|morning|오전 열 시에 만나요.|Let’s meet at ten in the morning.
오후|afternoon|오후에는 시간이 있어요.|I’m free in the afternoon.
장소|place|약속 장소를 정했어요.|We decided where to meet.
예약|reservation|두 명으로 예약했어요.|I made a reservation for two.
자리|seat|창가에 자리가 있나요?|Is there a seat by the window?
메뉴|menu|메뉴 좀 보여 주세요.|May I see the menu, please?
반찬|side dish|이 반찬은 맵지 않아요.|This side dish isn’t spicy.
숟가락|spoon|숟가락 하나 더 주세요.|One more spoon, please.
방|room|조용한 방이 있나요?|Do you have a quiet room?
열쇠|key|방 열쇠를 받았어요.|I got the room key.
수건|towel|수건 한 장 주세요.|One towel, please.
층|floor|제 방은 삼 층에 있어요.|My room is on the third floor.
숙박|lodging|이틀 숙박할 예정이에요.|I’m planning to stay for two nights.
가게|shop|저 가게에 가 봐요.|Let’s try that shop.
가격|price|가격을 알려 주세요.|Please tell me the price.
색깔|color|어떤 색깔이 좋아요?|What color do you like?
크기|size|조금 작은 크기도 있나요?|Do you have a slightly smaller size?
영수증|receipt|영수증을 주세요.|May I have the receipt, please?
날씨|weather|오늘 날씨가 어때요?|How’s the weather today?
바람|wind|바람이 시원해요.|The breeze is cool.
우산|umbrella|우산을 가져왔어요.|I brought an umbrella.
기온|temperature|오늘은 기온이 높아요.|The temperature is high today.
햇빛|sunlight|햇빛이 따뜻해요.|The sunshine feels warm.
표|ticket|부산 가는 표 한 장 주세요.|One ticket to Busan, please.
출발|departure|출발 시간이 언제예요?|What time does it leave?
도착|arrival|도착하면 전화할게요.|I’ll call when I arrive.
환승|transfer|이번 역에서 환승해요.|We transfer at this station.
정류장|bus stop|정류장이 어디에 있어요?|Where’s the bus stop?
학교|school|학교에서 한국어를 배워요.|I learn Korean at school.
교실|classroom|교실 문을 열었어요.|I opened the classroom door.
질문|question|질문이 하나 있어요.|I have a question.
숙제|homework|숙제를 다 했어요.|I finished my homework.
연습|practice|매일 말하기 연습을 해요.|I practice speaking every day.
병원|hospital|근처에 병원이 있어요?|Is there a hospital nearby?
약국|pharmacy|약국은 몇 시에 열어요?|What time does the pharmacy open?
기침|cough|어제부터 기침이 나요.|I’ve had a cough since yesterday.
휴식|rest|잠깐 휴식이 필요해요.|I need a short break.
건강|health|건강을 위해 걸어요.|I walk for my health.
마트|supermarket|마트에서 과일을 샀어요.|I bought fruit at the supermarket.
사과|apple|사과 세 개 주세요.|Three apples, please.
우유|milk|우유 한 병을 샀어요.|I bought a bottle of milk.
봉투|bag|봉투가 필요하세요?|Do you need a bag?
할인|discount|오늘은 빵을 할인해요.|Bread is on sale today.
전화|phone call|집에 도착하면 전화할게요.|I’ll call when I get home.
연락|contact|다음 주에 연락할게요.|I’ll get in touch next week.
번호|number|전화번호를 알려 주세요.|Please give me your phone number.
목소리|voice|목소리가 잘 들려요.|I can hear your voice clearly.
통화|phone conversation|지금 통화할 수 있어요?|Can you talk on the phone now?
장면|scene|이 장면을 다시 보고 싶어요.|I want to watch this scene again.
자막|subtitle|한국어 자막을 켰어요.|I turned on Korean subtitles.
대사|line of dialogue|기억에 남는 대사가 있어요.|There’s a line that stuck with me.
표현|expression|오늘 새로운 표현을 배웠어요.|I learned a new expression today.
발음|pronunciation|천천히 발음을 연습해요.|Let’s practice the pronunciation slowly.
가족|family|주말에 가족을 만나요.|I’m seeing my family this weekend.
부모님|parents (respectful)|부모님은 제주도에 사세요.|My parents live on Jeju Island.
동생|younger sibling|동생과 같이 요리해요.|I cook with my younger sibling.
남편|husband|남편은 지금 회사에 있어요.|My husband is at work now.
아내|wife|아내와 함께 산책해요.|I go for walks with my wife.
집|home; house|집에서 쉬고 싶어요.|I want to rest at home.
부엌|kitchen|부엌에서 저녁을 준비해요.|I make dinner in the kitchen.
거실|living room|거실에서 책을 읽어요.|I read books in the living room.
침대|bed|침대 옆에 창문이 있어요.|There’s a window next to the bed.
냉장고|refrigerator|우유를 냉장고에 넣어요.|I put the milk in the fridge.
아침|morning; breakfast|아침에 일찍 일어나요.|I get up early in the morning.
점심|lunch; midday|점심은 열두 시에 먹어요.|I eat lunch at twelve.
저녁|evening; dinner|저녁에 친구를 만나요.|I’m meeting a friend in the evening.
밤|night|밤에는 조용히 이야기해요.|We speak quietly at night.
주말|weekend|주말에는 늦게 일어나요.|I get up late on weekends.
일어나다|to get up|보통 일곱 시에 일어나요.|I usually get up at seven.
씻다|to wash|밥을 먹기 전에 손을 씻어요.|I wash my hands before I eat.
먹다|to eat|아침에 빵을 먹어요.|I eat bread in the morning.
마시다|to drink|물을 자주 마셔요.|I drink water often.
자다|to sleep|오늘은 일찍 자려고 해요.|I’m planning to go to bed early today.
밥|cooked rice; a meal|밥을 조금 더 주세요.|A little more rice, please.
국|soup|국이 뜨거우니까 천천히 드세요.|The soup is hot, so take your time.
김치|kimchi|이 김치는 많이 맵지 않아요.|This kimchi isn’t very spicy.
고기|meat|저는 고기를 먹지 않아요.|I don’t eat meat.
채소|vegetables|채소를 깨끗이 씻어요.|I wash the vegetables thoroughly.
물|water|물 한 잔 마실까요?|Shall we have a glass of water?
차|tea|따뜻한 차를 마시고 싶어요.|I’d like some warm tea.
빵|bread|아침마다 빵을 사요.|I buy bread every morning.
달걀|egg|달걀 두 개가 필요해요.|I need two eggs.
딸기|strawberry|이 딸기는 아주 달아요.|These strawberries are very sweet.
맛있다|to be delicious|이 음식은 정말 맛있어요.|This food is really delicious.
맵다|to be spicy|매운 음식을 잘 못 먹어요.|I don’t handle spicy food well.
짜다|to be salty|국이 조금 짜요.|The soup is a little salty.
달다|to be sweet|설탕을 넣어서 차가 달아요.|The tea is sweet because I added sugar.
싱겁다|to be bland; not salty enough|찌개가 싱거우면 소금을 넣으세요.|If the stew tastes bland, add salt.
옷|clothes|여행에 입을 옷을 골라요.|I’m picking clothes to wear on the trip.
신발|shoes|신발을 벗고 들어오세요.|Please take off your shoes before coming in.
모자|hat|햇빛이 강해서 모자를 써요.|I wear a hat because the sunlight is strong.
안경|glasses|책을 읽을 때 안경을 써요.|I wear glasses when I read.
가방|bag|가방 안에 책이 있어요.|There’s a book in the bag.
사다|to buy|시장에 가서 과일을 사요.|I go to the market and buy fruit.
팔다|to sell|이 가게는 빵을 팔아요.|This shop sells bread.
입다|to wear clothes|오늘은 따뜻한 옷을 입으세요.|Please wear warm clothes today.
신다|to put on or wear footwear|운동화를 신고 걸어요.|I put on sneakers to go walking.
고르다|to choose|마음에 드는 색을 골라 보세요.|Pick a color you like.
하나|one (native Korean)|빵이 하나 남았어요.|There’s one piece of bread left.
둘|two (native Korean)|우리 둘이 함께 할게요.|The two of us will do it together.
셋|three (native Korean)|하나, 둘, 셋을 세고 시작해요.|Let’s count one, two, three and start.
명|counter for people|세 명으로 예약했어요.|I made a reservation for three people.
개|counter for items|귤 다섯 개를 샀어요.|I bought five tangerines.
오늘|today|오늘은 집에서 공부해요.|I’m studying at home today.
어제|yesterday|어제 영화를 봤어요.|I watched a movie yesterday.
내일|tomorrow|내일 다시 만나요.|Let’s meet again tomorrow.
지금|now|지금 출발하면 돼요.|You can leave now.
나중|later|나중에 다시 전화할게요.|I’ll call again later.
월요일|Monday|월요일에는 수업이 있어요.|I have class on Mondays.
화요일|Tuesday|화요일에 도서관에 가요.|I go to the library on Tuesday.
수요일|Wednesday|수요일은 제 생일이에요.|My birthday is on Wednesday.
목요일|Thursday|목요일까지 숙제를 내세요.|Please turn in your homework by Thursday.
금요일|Friday|금요일 저녁에 만날까요?|Shall we meet on Friday evening?
토요일|Saturday|토요일에 장을 봐요.|I do my grocery shopping on Saturday.
일요일|Sunday|일요일에는 집에서 쉬어요.|I rest at home on Sundays.
이번 주|this week|이번 주는 조금 바빠요.|I’m a little busy this week.
지난주|last week|지난주에 서울에 다녀왔어요.|I went to Seoul last week.
다음 주|next week|다음 주부터 운동을 시작해요.|I’m starting to exercise next week.
은행|bank|은행에서 계좌를 만들었어요.|I opened an account at the bank.
우체국|post office|우체국에서 소포를 보내요.|I send packages at the post office.
도서관|library|도서관에서는 조용히 해 주세요.|Please be quiet in the library.
공원|park|공원에서 친구를 만났어요.|I met a friend at the park.
화장실|restroom|화장실은 어디에 있어요?|Where’s the restroom?
버스|bus|버스로 학교에 가요.|I go to school by bus.
지하철|subway|지하철을 타면 빨라요.|It’s faster if you take the subway.
기차|train|기차가 곧 출발해요.|The train is leaving soon.
택시|taxi|짐이 많아서 택시를 탔어요.|I took a taxi because I had a lot of luggage.
자전거|bicycle|강 옆에서 자전거를 타요.|I ride my bike by the river.
가다|to go|내일 부산에 가요.|I’m going to Busan tomorrow.
오다|to come|친구가 집에 와요.|A friend is coming over.
걷다|to walk|매일 삼십 분씩 걸어요.|I walk for thirty minutes every day.
타다|to ride; to board|이 버스를 타세요.|Please take this bus.
내리다|to get off|다음 역에서 내려요.|I’m getting off at the next station.
위|above; top|책상 위에 열쇠가 있어요.|There’s a key on the desk.
아래|below; bottom|의자 아래에 가방이 있어요.|There’s a bag under the chair.
앞|front|학교 앞에서 기다릴게요.|I’ll wait in front of the school.
뒤|back; behind|건물 뒤에 주차장이 있어요.|There’s a parking lot behind the building.
옆|side; beside|제 옆에 앉으세요.|Please sit next to me.
머리|head; hair|어제부터 머리가 아파요.|I’ve had a headache since yesterday.
눈|eye|화면을 오래 보면 눈이 피곤해요.|My eyes get tired when I look at a screen for too long.
귀|ear|귀가 잘 안 들려요.|I can’t hear very well.
손|hand|손을 깨끗이 씻으세요.|Please wash your hands thoroughly.
발|foot|오래 걸어서 발이 아파요.|My feet hurt because I walked a long way.
아프다|to hurt; to be sick|어디가 아프세요?|Where does it hurt?
피곤하다|to be tired|일을 많이 해서 피곤해요.|I’m tired because I worked a lot.
배고프다|to be hungry|배고프면 먼저 드세요.|If you’re hungry, please go ahead and eat.
졸리다|to be sleepy|잠을 못 자서 졸려요.|I’m sleepy because I didn’t get enough sleep.
괜찮다|to be okay|조금 쉬면 괜찮아요.|I’ll be fine after a short rest.
기쁘다|to be happy; to be glad|좋은 소식을 들어서 기뻐요.|I’m glad to hear the good news.
슬프다|to be sad|영화가 슬퍼서 울었어요.|The movie was sad, so I cried.
걱정|worry|시험 때문에 걱정이 많아요.|I’m very worried about the exam.
기분|mood; feeling|오늘은 기분이 좋아요.|I’m in a good mood today.
외롭다|to feel lonely|혼자 있으면 가끔 외로워요.|I sometimes feel lonely when I’m alone.
좋아하다|to like|어떤 음악을 좋아해요?|What kind of music do you like?
싫어하다|to dislike|저는 시끄러운 곳을 싫어해요.|I dislike noisy places.
원하다|to want|어떤 도움을 원하세요?|What kind of help would you like?
필요하다|to need; to be necessary|통역이 필요하세요?|Do you need an interpreter?
관심|interest|한국 역사에 관심이 있어요.|I’m interested in Korean history.
읽다|to read|매일 한국어 책을 읽어요.|I read books in Korean every day.
쓰다|to write|이름을 여기에 써 주세요.|Please write your name here.
듣다|to listen; to hear|음성을 듣고 따라 해 보세요.|Listen to the audio and repeat.
말하다|to speak; to say|한국어로 천천히 말해 주세요.|Please speak slowly in Korean.
배우다|to learn|요즘 한국어 문법을 배워요.|I’m learning Korean grammar these days.
알다|to know|그 단어의 뜻을 알아요?|Do you know what that word means?
모르다|to not know|이 길은 잘 몰라요.|I don’t know this road very well.
기억하다|to remember|그날의 일을 기억해요.|I remember what happened that day.
이해하다|to understand|이제 문장의 뜻을 이해했어요.|Now I understand what the sentence means.
물어보다|to ask|모르면 선생님께 물어보세요.|If you don’t know, ask the teacher.
일|work|오늘은 일이 많아요.|I have a lot of work today.
회사|company; workplace|회사까지 지하철로 가요.|I take the subway to work.
회의|meeting|회의는 두 시에 시작해요.|The meeting starts at two.
동료|coworker|동료와 점심을 먹어요.|I eat lunch with a coworker.
이메일|email|이메일로 자료를 보내 주세요.|Please send the materials by email.
켜다|to turn on|방에 들어가서 불을 켜요.|I go into the room and turn on the light.
끄다|to turn off|나갈 때 에어컨을 꺼 주세요.|Please turn off the air conditioner when you leave.
열다|to open|창문을 열어도 돼요?|May I open the window?
닫다|to close|문을 조용히 닫아 주세요.|Please close the door quietly.
찾다|to look for; to find|잃어버린 가방을 찾고 있어요.|I’m looking for the bag I lost.
봄|spring|봄에는 꽃이 많이 피어요.|Many flowers bloom in spring.
여름|summer|여름에는 바다에 가고 싶어요.|I want to go to the beach in summer.
가을|autumn; fall|가을 하늘이 맑아요.|The sky is clear in autumn.
겨울|winter|겨울에는 따뜻하게 입으세요.|Please dress warmly in winter.
계절|season|어떤 계절을 가장 좋아해요?|Which season do you like best?
크다|to be big|이 가방은 너무 커요.|This bag is too big.
작다|to be small|조금 작은 신발을 주세요.|Could I have a slightly smaller pair of shoes?
빠르다|to be fast|지하철이 버스보다 빨라요.|The subway is faster than the bus.
느리다|to be slow|인터넷이 오늘 조금 느려요.|The internet is a little slow today.
조용하다|to be quiet|조용한 곳에서 공부하고 싶어요.|I want to study somewhere quiet.
하지만|but; however|어렵지만 재미있어요. 하지만 시간이 더 필요해요.|It’s difficult but interesting. However, I need more time.
그래서|so; therefore|비가 왔어요. 그래서 집에 있었어요.|It rained, so I stayed home.
그리고|and; and then|빵을 샀어요. 그리고 우유도 샀어요.|I bought bread, and I bought milk too.
먼저|first; beforehand|먼저 손을 씻으세요.|Please wash your hands first.
다시|again|한 번만 다시 말해 주세요.|Please say it one more time.`;
  const cards = rows.trim().split('\n').map(row => row.split('|'));
  const themes = ['카페','길 찾기','자기소개','약속','식당','숙소','쇼핑','날씨','기차 여행','교실','건강','장보기','전화','영상 학습',
    '가족','집 안','하루의 시간','하루의 행동','한 끼 식사','음료와 간식','맛 표현','옷과 소지품','사고 입기','수와 단위','날짜와 시간','요일 1','요일 2','동네 시설','교통수단','이동하기','위치','몸','몸의 상태','감정','취향과 필요','공부하기','생각과 이해','직장','생활 동작','사계절','비교와 특징','연결과 순서'];
  // Keep historical daily progress attached to the original 70-word deck.
  // The expanded rotation starts with its first new group on 2026-11-26.
  const legacyCount = 70, expandedStart = Date.parse('2026-11-26T00:00:00Z')/86400000;
  function dateKey(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  }
  function forDay(key) {
    const day = Date.parse(key+'T00:00:00Z')/86400000;
    if(!Number.isFinite(day))return [];
    const cycle = day < expandedStart ? legacyCount : cards.length;
    const index = day < expandedStart ? day*5 : legacyCount+(day-expandedStart)*5;
    const offset = ((index % cycle) + cycle) % cycle;
    return cards.slice(offset,offset+5);
  }
  function all() {
    return cards.map(([word,meaning,example,exampleEnglish],index)=>({word,meaning,example,exampleEnglish,theme:themes[Math.floor(index/5)]}));
  }
  return { dateKey, forDay, all, count:cards.length };
})();
