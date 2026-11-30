// Dedicated test server only. No real mail or member records are created here.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {randomUUID}=require('node:crypto');
const base=(process.env.KLINGO_TEST_URL||'http://127.0.0.1:15218').replace(/\/$/,'');
const jar=new Map();let csrf='';
async function http(route,method='GET',body,status=200,withCsrf=true) {
  const response=await fetch(base+'/api/'+route,{method,headers:{'Content-Type':'application/json','X-KLingo':'1',...(withCsrf?{'X-CSRF-TOKEN':csrf}:{}),Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
  for(const row of response.headers.getSetCookie()){const p=row.split(';')[0],i=p.indexOf('=');jar.set(p.slice(0,i),p.slice(i+1));}
  assert.equal(response.status,status,method+' '+route);
  const raw=await response.text();return raw?JSON.parse(raw):null;
}
const stored=new Map(), key='klingo.guest.study.v1';let failWrite=false,lock=Promise.resolve();
const browserStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>{if(failWrite)throw Error('quota');stored.set(k,String(v));}};
function tab(){
  const account={local:true,changing:false,version:0,preview:false,serverRequest:http};
  const context=vm.createContext({Account:account,localStorage:browserStorage,URLSearchParams,Date,console,navigator:{locks:{request:(_key,fn)=>{const next=lock.then(fn);lock=next.catch(()=>{});return next;}}}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../wwwroot/daily-words.js'),'utf8'),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../wwwroot/guest-study.js'),'utf8'),context);
  return {account,study:vm.runInContext('GuestStudy',context),words:vm.runInContext('DailyWords',context)};
}
async function run(){
  const me=await http('auth/me');assert.equal(me.user,null);csrf=me.csrfToken;
  await http('state','GET',undefined,401);await http('practice/history','GET',undefined,401);
  const courses=await http('course'),lessons=await http('lessons');assert(!('answer'in lessons[0].questions[0]));
  assert.equal(courses.length,12,'The complete course catalog is available to guests');
  const sentencesByLevel={'초급':1,'중급':2,'고급':3};
  for(const level of Object.keys(sentencesByLevel))assert.equal(courses.filter(c=>c.level===level).length,4,level+' course count');
  assert.equal(new Set(courses.map(c=>c.id)).size,courses.length);
  for(const c of courses){
    assert.equal(c.sentenceCount,sentencesByLevel[c.level]);assert.equal(c.prompts.length,c.sentenceCount);assert.equal(c.examples.length,c.sentenceCount);
    assert(c.titleEnglish?.trim()&&c.objectiveEnglish?.trim());assert.equal(c.notes.length,3);
    for(const note of c.notes)for(const field of ['title','explanation','example','translation'])assert(note[field]?.trim());
    assert.equal(c.items.length,3);
    for(const item of c.items){assert.deepEqual(Object.keys(item).sort(),['audio','id'],'Public dictation must expose only its ID and audio');assert.equal(item.audio,'study/audio/'+item.id+'.wav');}
  }
  const a=tab(),b=tab();
  const submit={requestId:randomUUID(),itemId:'cafe-2',text:'학교에 가오'};
  await http('guest/practice/dictation','POST',submit,403,false);
  await http('guest/practice/dictation','POST',{...submit,text:''},400);
  const first=await a.study.request('practice/dictation','POST',submit);assert.equal(first.score,83);assert.equal(first.firstScore,83);
  assert.equal((await b.study.request('practice/dictation','POST',submit)).firstScore,83);
  await assert.rejects(a.study.request('practice/dictation','POST',{...submit,text:'학교에 가요.'}),/같은 제출 번호/);
  const second=await b.study.request('practice/dictation','POST',{...submit,requestId:randomUUID(),text:'학교에 가요.'});assert.equal(second.score,100);assert.equal(second.firstScore,83);
  assert.equal((await a.study.request('practice/history')).length,2);
  for(const c of courses){const r=await a.study.request('practice/writing','POST',{requestId:randomUUID(),lessonId:c.id,sentences:c.prompts.map(()=> '객실를 예약하고싶어요.')});assert.equal(r.items.length,c.prompts.length);assert.match(r.items[0].suggested,/객실을 예약하고 싶어요/);}
  const ids=lessons[0].segments.slice(0,2).map(s=>s.id);
  await Promise.all([a.study.request('saved/'+ids[0],'POST'),b.study.request('saved/'+ids[1],'POST')]);assert.equal((await a.study.request('state')).saved.length,2);
  await b.study.request('saved/'+ids[0],'DELETE');assert.equal((await a.study.request('state')).saved.length,1);
  const quiz=await a.study.request('quiz/'+lessons[0].id,'POST',{answers:lessons[0].questions.map(()=>0)});assert.equal(typeof quiz.score,'number');assert.equal((await b.study.request('state')).progress.length,1);
  const day=a.words.dateKey(),word=a.words.forDay(day)[0][0];await a.study.request('daily/progress','POST',{day,word,learned:true});assert.equal((await tab().study.request('daily/progress?day='+day)).words[0],word);
  const before=stored.get(key);failWrite=true;await assert.rejects(a.study.request('daily/progress','POST',{day,word,learned:false}),/저장하지 못/);failWrite=false;assert.equal(stored.get(key),before);
  a.account.local=false;await assert.rejects(a.study.request('saved/'+ids[0],'POST'),/저장 공간/);assert.equal(stored.get(key),before);a.account.local=true;
  const priorServer=a.account.serverRequest;a.account.serverRequest=async(...args)=>{const r=await priorServer(...args);a.account.version++;return r;};await assert.rejects(a.study.request('quiz/'+lessons[0].id,'POST',{answers:lessons[0].questions.map(()=>0)}),/저장 공간/);a.account.serverRequest=priorServer;assert.equal(stored.get(key),before);
  stored.set(key,'broken');await assert.rejects(a.study.request('state'),/덮어쓰지/);assert.equal(stored.get(key),'broken');stored.set(key,before);
  const fresh=tab(),history=await fresh.study.request('practice/history'),expectedHistoryCount=2+courses.length;
  assert(expectedHistoryCount<=20,'All test submissions must fit the recent-history window');
  assert.equal(history.length,expectedHistoryCount,'All submissions survive reload without duplicate records');
  assert.deepEqual(Array.from(history).filter(r=>r.type==='writing').map(r=>r.lessonId).sort(),courses.map(c=>c.id).sort());
  assert(Array.from(history).filter(r=>r.type==='writing').every(r=>r.score===null),'Writing remains unscored');
  assert.deepEqual(Array.from(history).filter(r=>r.type==='dictation').map(r=>r.score).sort((a,b)=>a-b),[83,100]);
  assert.equal((await fresh.study.request('state')).saved.length,1);
  await http('state','GET',undefined,401);await http('practice/history','GET',undefined,401);
  console.log('PASS: anonymous grading and correction, CSRF and input validation; browser dictation first score, idempotency, three writing levels, quiz progress, expressions and daily words; reload persistence, concurrent tab updates, account-switch isolation, storage failure and corruption handling; member endpoints remain private.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
