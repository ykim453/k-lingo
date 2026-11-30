// Integration checks create uniquely named QA accounts. Run only against a test instance
// with Development + Mail:Mode=Pickup. No mail is sent to a real inbox.
// KLINGO_TEST_URL=http://127.0.0.1:15084 node Tools/check-members.cjs
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');

const base = (process.env.KLINGO_TEST_URL || 'http://127.0.0.1:15084').replace(/\/$/, '');
const runId = randomBytes(8).toString('hex');
const password = 'Qa-passphrase-' + randomBytes(24).toString('base64url');
const credentials = suffix => ({ email:`qa-${runId}-${suffix}@example.invalid`, displayName:`QA ${suffix}`, password });
const checks = [];

function client() {
  const jar = new Map();
  let csrfToken = '';
  function cookies() { return Array.from(jar, ([name,value])=>`${name}=${value}`).join('; '); }
  async function call(path, options={}) {
    const {method='GET', body, status=200, omitCsrf=false, origin, cookieOverride, csrfOverride} = options;
    const headers = {'X-KLingo':'1'};
    if (body !== undefined) headers['Content-Type']='application/json';
    if (method !== 'GET' && !omitCsrf) headers['X-CSRF-TOKEN']=csrfOverride ?? csrfToken;
    if (origin) headers.Origin=origin;
    const cookieHeader=cookieOverride ?? cookies();
    if (cookieHeader) headers.Cookie=cookieHeader;
    const response=await fetch(`${base}/api/${path}`, {
      method, headers, redirect:'manual',
      body:body === undefined ? undefined : JSON.stringify(body),
      signal:AbortSignal.timeout(60000)
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair=cookie.split(';',1)[0], separator=pair.indexOf('=');
      const name=pair.slice(0,separator), value=pair.slice(separator+1);
      if (!value || /max-age=0(?:;|$)/i.test(cookie)) jar.delete(name); else jar.set(name,value);
    }
    const raw=await response.text();
    // Avoid logging response bodies: a failed authentication response must not expose credentials.
    assert.equal(response.status,status,`${method} /api/${path} expected ${status}; got ${response.status}`);
    let data=null;
    if (raw) {
      assert.match(response.headers.get('content-type') || '', /application\/json/, `${path}: API must return JSON, not a login redirect`);
      data=JSON.parse(raw);
    }
    return {data, headers:response.headers};
  }
  async function me(expectedId) {
    const {data,headers}=await call('auth/me');
    assert.match(headers.get('cache-control') || '', /no-store/i, 'Authentication identity and CSRF responses must not be cached');
    assert.equal(typeof data.csrfToken,'string');
    assert(data.csrfToken.length>20,'CSRF token is present');
    csrfToken=data.csrfToken;
    if (expectedId !== undefined) assert.equal(data.user?.id ?? null,expectedId);
    assert(!JSON.stringify(data).toLowerCase().includes('passwordhash'),'Auth response must not return password hashes');
    return data.user;
  }
  return {call, me, cookies, token:()=>csrfToken};
}

async function run() {
  const anonymous=client(), a=client(), b=client();
  await anonymous.me(null);
  assert.equal((await anonymous.call('auth/me')).data.mailPreview,true,'Enable the development-only Pickup mailbox on the test instance');
  const {data:courses}=await anonymous.call('course');
  assert.equal(courses.length,12,'The complete course catalog is available');
  const sentencesByLevel={'초급':1,'중급':2,'고급':3};
  for(const level of Object.keys(sentencesByLevel))assert.equal(courses.filter(c=>c.level===level).length,4,level+' course count');
  assert.equal(new Set(courses.map(c=>c.id)).size,courses.length,'Course IDs are unique');
  for(const c of courses){
    assert.equal(c.sentenceCount,sentencesByLevel[c.level],c.id+' writing level');
    assert.equal(c.prompts.length,c.sentenceCount);
    assert.equal(c.examples.length,c.sentenceCount);
    assert(c.titleEnglish?.trim()&&c.objectiveEnglish?.trim(),c.id+' English guidance is public');
    assert.equal(c.notes.length,3,c.id+' grammar notes are public');
    for(const note of c.notes)for(const key of ['title','explanation','example','translation'])assert(note[key]?.trim(),c.id+' complete note '+key);
    assert.equal(c.items.length,3,c.id+' dictation count');
    for(const item of c.items){
      assert.deepEqual(Object.keys(item).sort(),['audio','id'],'Public dictation must expose only its ID and audio');
      assert.equal(item.audio,'study/audio/'+item.id+'.wav');
    }
  }
  const {data:lessons}=await anonymous.call('lessons');
  assert(lessons.some(l=>l.id===1));
  assert(!('answer' in lessons[0].questions[0]),'Public video quiz must omit the answer');
  const {data:course}=await anonymous.call('course/basic-cafe');
  assert(!('answer' in course.items[0]),'Public dictation must omit the answer');
  for (const path of ['state','practice/history','daily/progress?day=2026-11-17']) {
    await anonymous.call(path,{status:401});
  }
  for (const [path,method,body] of [
    ['saved/101','POST',{}], ['saved/101','DELETE',undefined],
    ['quiz/1','POST',{answers:[0,1,2]}],
    ['practice/dictation','POST',{requestId:randomUUID(),itemId:'cafe-2',text:'학교에 가요.'}],
    ['practice/writing','POST',{requestId:randomUUID(),lessonId:'basic-cafe',sentences:['차 한 잔 주세요.']}],
    ['daily/progress','POST',{day:'2026-11-17',word:'주문',learned:true}],
    ['reminder','POST',{}], ['reminder','DELETE',undefined]
  ]) await anonymous.call(path,{method,body,status:401});
  checks.push('public lessons and anonymous access control');

  const ca=credentials('A'), cb=credentials('B');
  await anonymous.call('auth/register',{method:'POST',body:{...ca,password:'short'},status:400});
  await a.me(null);
  async function registerAndVerify(actor,account) {
    const {data:registered}=await actor.call('auth/register',{method:'POST',body:account});
    assert.equal(registered.requiresVerification,true,'Signup requires email ownership verification');
    await actor.me(null);
    const {data:mail}=await anonymous.call('dev/mail');
    const message=mail.find(row=>row.to===account.email && new URL(row.actionUrl).hash.startsWith('#verify-email?'));
    assert(message,'Pickup mailbox must contain the new account’s verification message');
    const token=new URLSearchParams(new URL(message.actionUrl).hash.split('?')[1]).get('token');
    assert.match(token,/^[a-f0-9]{64}$/i);
    await actor.call('auth/verify-email',{method:'POST',body:{token}});
    await actor.me(null);
    const {data:loggedIn,headers}=await actor.call('auth/login',{method:'POST',body:{email:account.email,password:account.password}});
    assert.equal(loggedIn.user.email,account.email);
    assert.equal(loggedIn.user.displayName,account.displayName);
    assert(headers.getSetCookie().some(c=>/HttpOnly/i.test(c)),'Login cookie must be HttpOnly');
    assert(headers.getSetCookie().some(c=>/SameSite=(Lax|Strict)/i.test(c)),'Login cookie must set SameSite');
    return loggedIn.user.id;
  }
  const aid=await registerAndVerify(a,ca);
  await a.me(aid);
  await anonymous.call('auth/register',{method:'POST',body:{...ca,email:ca.email.toUpperCase()},status:409});
  await b.me(null);
  const bid=await registerAndVerify(b,cb);
  assert.notEqual(aid,bid);
  await b.me(bid);
  assert.deepEqual((await a.call('state')).data,{saved:[],progress:[]});
  assert.deepEqual((await b.call('state')).data,{saved:[],progress:[]});
  assert.deepEqual((await a.call('practice/history')).data,[]);
  assert.deepEqual((await b.call('practice/history')).data,[]);
  checks.push('validation, normalized email uniqueness, separate fresh accounts');

  await a.call('saved/101',{method:'POST',body:{},omitCsrf:true,status:403});
  await a.call('saved/101',{method:'POST',body:{},origin:'https://other.invalid',status:403});
  await a.call('saved/101',{method:'POST',body:{},csrfOverride:b.token(),status:403});
  assert.deepEqual((await a.call('state')).data.saved,[]);
  checks.push('missing, foreign-origin and foreign-session CSRF blocked');

  const sharedId=randomUUID();
  const request={requestId:sharedId,itemId:'cafe-2',text:'학교에 가오',userId:bid};
  const first=(await a.call('practice/dictation',{method:'POST',body:request})).data;
  assert.equal(first.score,83);
  assert.equal(first.firstScore,83);
  assert.deepEqual((await a.call('practice/dictation',{method:'POST',body:request})).data,first);
  await a.call('practice/dictation',{method:'POST',body:{...request,text:'학교에 가요'},status:409});
  const second=(await a.call('practice/dictation',{method:'POST',body:{...request,requestId:randomUUID(),text:'학교에 가요.'}})).data;
  assert.equal(second.score,100);
  assert.equal(second.firstScore,83);
  assert.deepEqual((await b.call('practice/history')).data,[],'Body userId cannot assign another member an answer');
  const ownB=(await b.call('practice/dictation',{method:'POST',body:{...request,text:'학교에 가요.',userId:aid}})).data;
  assert.equal(ownB.score,100);
  assert.equal(ownB.firstScore,100,'First score must be scoped by account');
  for (const c of courses) {
    const body={requestId:randomUUID(),lessonId:c.id,sentences:c.examples.map((s,i)=>i===0?'객실를 예약하고싶어요.':s)};
    const result=(await a.call('practice/writing',{method:'POST',body})).data;
    assert.equal(result.items.length,c.sentenceCount);
    assert.equal(result.items[0].suggested,'객실을 예약하고 싶어요.');
    assert.deepEqual((await a.call('practice/writing',{method:'POST',body})).data,result);
  }
  const historyA=(await a.call('practice/history')).data;
  const expectedHistoryCount=2+courses.length;
  assert(expectedHistoryCount<=20,'All test submissions must fit the recent-history window');
  assert.equal(historyA.length,expectedHistoryCount,'Replayed submissions must not create duplicate records');
  assert.deepEqual(historyA.filter(r=>r.type==='writing').map(r=>r.lessonId).sort(),courses.map(c=>c.id).sort(),'Each course has exactly one writing record');
  assert.deepEqual(historyA.filter(r=>r.type==='dictation').map(r=>r.score).sort((a,b)=>a-b),[83,100]);
  assert(historyA.filter(r=>r.type==='writing').every(r=>r.score===null),'Writing without numeric grading stays unscored');
  assert.equal((await b.call('practice/history')).data.length,1);
  assert.equal((await b.call('practice/history?userId='+encodeURIComponent(aid))).data.length,1,'Query userId cannot override the signed-in member');
  checks.push('per-member answer history, first score, 1/2/3-sentence writing and idempotency');

  await a.call('saved/101',{method:'POST',body:{userId:bid}});
  assert.deepEqual((await a.call('state')).data.saved,[101]);
  assert.deepEqual((await b.call('state')).data.saved,[]);
  await b.call('saved/101',{method:'POST',body:{}});
  await b.call('saved/101',{method:'DELETE'});
  assert.deepEqual((await b.call('state')).data.saved,[]);
  assert.deepEqual((await a.call('state')).data.saved,[101],'Removing one member’s expression must not remove another’s');
  const quizA=(await a.call('quiz/1',{method:'POST',body:{answers:[0,1,2],userId:bid}})).data;
  assert.equal(quizA.score,100);
  assert.equal((await a.call('state')).data.progress[0].score,100);
  assert.deepEqual((await b.call('state')).data.progress,[]);
  const quizB=(await b.call('quiz/1',{method:'POST',body:{answers:[1,0,0]}})).data;
  assert.equal(quizB.score,0);
  assert.equal((await b.call('state')).data.progress[0].score,0);
  assert.equal((await a.call('state')).data.progress[0].score,100);
  checks.push('expression insert/delete and video quiz progress isolation');

  const day='2026-11-17', word='주문';
  const dailyPath='daily/progress?day='+day;
  await a.call('daily/progress',{method:'POST',body:{day,word,learned:true,userId:bid},status:204});
  assert.deepEqual((await a.call(dailyPath)).data,{day,words:[word]});
  assert.deepEqual((await b.call(dailyPath)).data,{day,words:[]});
  await b.call('daily/progress',{method:'POST',body:{day,word,learned:true},status:204});
  await b.call('daily/progress',{method:'POST',body:{day,word,learned:false},status:204});
  assert.deepEqual((await b.call(dailyPath)).data.words,[]);
  assert.deepEqual((await a.call(dailyPath)).data.words,[word]);
  await a.call('daily/progress',{method:'POST',body:{day:'not-a-date',word,learned:true},status:400});
  checks.push('daily word progress isolation and date validation');

  const staleCookies=a.cookies();
  await a.call('auth/logout',{method:'POST',status:204});
  await a.me(null);
  await a.call('state',{status:401});
  await anonymous.call('state',{cookieOverride:staleCookies,status:401});
  await a.call('auth/login',{method:'POST',body:{email:ca.email,password:'Wrong-password-for-test'},status:401});
  await a.me(null);
  await a.call('auth/login',{method:'POST',body:{email:ca.email.toUpperCase(),password},status:200});
  await a.me(aid);
  assert.equal((await a.call('practice/history')).data.length,expectedHistoryCount);
  assert.deepEqual((await a.call('state')).data.saved,[101]);
  assert.deepEqual((await a.call(dailyPath)).data.words,[word]);
  assert.equal((await b.call('practice/history')).data.length,1,'Account A logging out must leave B signed in');
  await a.call('auth/logout',{method:'POST',status:204});
  await b.call('auth/logout',{method:'POST',status:204});
  checks.push('logout revocation, invalid login, normalized login and persistent records');

  await a.me(null);
  for (let attempt=0;attempt<5;attempt++) {
    await a.call('auth/login',{method:'POST',body:{email:ca.email,password:'Wrong-lockout-password-for-test'},status:401});
  }
  await a.call('auth/login',{method:'POST',body:{email:ca.email,password},status:401});
  await a.me(null);
  checks.push('five failed logins lock the account, including correct-password attempts during lockout');

  console.log('PASS: '+checks.join('; ')+'.');
  console.log('Created two isolated QA accounts; existing accounts and demo records were not modified.');
}

run().catch(error=>{
  console.error('FAIL: '+error.message);
  console.error((error.stack || '').split('\n').find(line=>line.includes('check-members.cjs:')) || '');
  console.error('Use an isolated test database. If status 429 appears, wait for the authentication rate window or configure the test instance.');
  process.exitCode=1;
});
