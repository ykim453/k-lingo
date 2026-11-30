// Run only against a dedicated Development + Pickup instance and test database.
// Creates one uniquely named QA member. Never prints passwords or mail tokens.
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const base=(process.env.KLINGO_TEST_URL||'http://127.0.0.1:15084').replace(/\/$/,'');
const email='email-qa-'+randomBytes(8).toString('hex')+'@example.invalid';
const missingEmail='missing-'+randomBytes(8).toString('hex')+'@example.invalid';
const password='Initial-'+randomBytes(24).toString('base64url');
const newPassword='Changed-'+randomBytes(24).toString('base64url');
const checks=[];

function client() {
  const jar=new Map(); let csrf='';
  const cookies=()=>Array.from(jar,([key,value])=>`${key}=${value}`).join('; ');
  async function call(path,{method='GET',body,status=200,omitCsrf=false,cookieOverride}={}) {
    const headers={'X-KLingo':'1'};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(method!=='GET'&&!omitCsrf)headers['X-CSRF-TOKEN']=csrf;
    const cookie=cookieOverride??cookies(); if(cookie)headers.Cookie=cookie;
    const response=await fetch(`${base}/api/${path}`,{method,headers,redirect:'manual',
      body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
    for(const row of response.headers.getSetCookie()) {
      const pair=row.split(';',1)[0],at=pair.indexOf('='),name=pair.slice(0,at),value=pair.slice(at+1);
      if(!value||/max-age=0(?:;|$)/i.test(row))jar.delete(name);else jar.set(name,value);
    }
    const raw=await response.text();
    assert.equal(response.status,status,`${method} /api/${path}: expected ${status}, received ${response.status}`);
    return {data:raw?JSON.parse(raw):null,headers:response.headers};
  }
  async function me(expected=null) {
    const {data,headers}=await call('auth/me');
    assert.match(headers.get('cache-control')||'',/no-store/i);
    assert.equal(data.mailPreview,true,'Email integration test requires a local development Pickup mailbox');
    assert.equal(typeof data.csrfToken,'string');csrf=data.csrfToken;
    assert.equal(data.user?.id??null,expected);
    return data;
  }
  return {call,me,cookies};
}

function tokenOf(message,purpose) {
  assert(message,'Expected a development mailbox message for the QA member');
  const link=new URL(message.actionUrl);
  assert.equal(link.origin,new URL(base).origin,'Email links must use the configured trusted public base URL');
  assert.equal(link.search,'','One-time tokens must not be placed in URL query strings');
  assert(link.hash.startsWith('#'+purpose+'?'));
  const token=new URLSearchParams(link.hash.split('?')[1]).get('token');
  assert.match(token,/^[a-f0-9]{64}$/i);
  return token;
}

async function run() {
  const anon=client(),first=client(),second=client(),racer=client();
  await anon.me(); await first.me(); await second.me(); await racer.me();
  async function messages() {
    const {data,headers}=await anon.call('dev/mail');
    assert.match(headers.get('cache-control')||'',/no-store/i);
    assert(Array.isArray(data)); return data.filter(row=>row.to===email);
  }
  const signup=await first.call('auth/register',{method:'POST',body:{email,password,displayName:'메일 검증 QA'}});
  assert.equal(signup.data.requiresVerification,true);
  assert(!('token'in signup.data),'Normal signup response must not return the one-time token');
  assert(!signup.headers.getSetCookie().some(row=>/^klingo-member=.+/i.test(row)),'Unverified signup must not issue a member session');
  await first.me();
  await first.call('state',{status:401});
  const unverified=await first.call('auth/login',{method:'POST',body:{email,password},status:403});
  assert.equal(unverified.data.code,'email_unverified');
  const verificationMessages=await messages();
  const verifyToken=tokenOf(verificationMessages.find(row=>new URL(row.actionUrl).hash.startsWith('#verify-email?')),'verify-email');
  checks.push('registration requires verification and blocks private access');

  const unverifiedReset=await anon.call('auth/forgot-password',{method:'POST',body:{email}});
  const missingReset=await anon.call('auth/forgot-password',{method:'POST',body:{email:missingEmail}});
  assert.deepEqual(unverifiedReset.data,missingReset.data,'Forgot-password must not expose account existence or verification state');
  assert.equal((await messages()).length,verificationMessages.length,'Unverified users must not receive a password-reset token');
  await anon.call('auth/verify-email',{method:'POST',body:{token:verifyToken},omitCsrf:true,status:403});
  await anon.call('auth/reset-password',{method:'POST',body:{token:verifyToken,password:newPassword},status:400});
  await anon.call('auth/verify-email',{method:'POST',body:{token:randomBytes(32).toString('hex')},status:400});
  await anon.call('auth/verify-email',{method:'POST',body:{token:verifyToken}});
  await anon.me();
  await anon.call('auth/verify-email',{method:'POST',body:{token:verifyToken},status:400});
  checks.push('verification is CSRF protected, purpose bound, single use, and never auto-signs in');

  const knownResend=await anon.call('auth/resend-verification',{method:'POST',body:{email}});
  const unknownResend=await anon.call('auth/resend-verification',{method:'POST',body:{email:missingEmail}});
  assert.deepEqual(knownResend.data,unknownResend.data,'Resend response must not expose whether an email exists or is verified');
  const a=(await first.call('auth/login',{method:'POST',body:{email,password}})).data.user;
  await first.me(a.id);
  const b=(await second.call('auth/login',{method:'POST',body:{email,password}})).data.user;
  assert.equal(a.id,b.id); await second.me(a.id);
  await first.call('saved/101',{method:'POST',body:{}});
  const cookieA=first.cookies(),cookieB=second.cookies();

  const knownReset=await anon.call('auth/forgot-password',{method:'POST',body:{email}});
  assert.deepEqual(knownReset.data,missingReset.data,'Forgot-password response must be generic for verified and missing accounts');
  const resetMessages=await messages();
  const resetToken=tokenOf(resetMessages.find(row=>new URL(row.actionUrl).hash.startsWith('#reset-password?')),'reset-password');
  await anon.call('auth/forgot-password',{method:'POST',body:{email}});
  assert.equal((await messages()).length,resetMessages.length,'Immediate resend must respect per-account cooldown');
  await anon.call('auth/verify-email',{method:'POST',body:{token:resetToken},status:400});
  await anon.call('auth/reset-password',{method:'POST',body:{token:resetToken,password:newPassword},omitCsrf:true,status:403});
  await anon.call('auth/reset-password',{method:'POST',body:{token:resetToken,password:'short'},status:400});
  checks.push('generic recovery responses, delivery cooldown, token purpose and password validation');

  // Send the same valid token concurrently. Exactly one transaction may consume it.
  const resetOptions={method:'POST',headers:{'Content-Type':'application/json','X-KLingo':'1'}};
  async function race(actor) {
    const me=(await actor.call('auth/me')).data;
    const response=await fetch(`${base}/api/auth/reset-password`,{...resetOptions,
      headers:{...resetOptions.headers,Cookie:actor.cookies(),'X-CSRF-TOKEN':me.csrfToken},
      body:JSON.stringify({token:resetToken,password:newPassword}),signal:AbortSignal.timeout(60000)});
    await response.text(); return response.status;
  }
  const statuses=await Promise.all([race(anon),race(racer)]);
  assert.deepEqual(statuses.sort(),[200,400],'Only one concurrent reset can succeed');
  await anon.me();
  await anon.call('state',{cookieOverride:cookieA,status:401});
  await racer.call('state',{cookieOverride:cookieB,status:401});
  await first.me(); await second.me();
  await anon.call('auth/reset-password',{method:'POST',body:{token:resetToken,password:newPassword},status:400});
  await first.call('auth/login',{method:'POST',body:{email,password},status:401});
  const recovered=(await first.call('auth/login',{method:'POST',body:{email,password:newPassword}})).data.user;
  await first.me(recovered.id);assert.equal(recovered.id,a.id);
  assert.deepEqual((await first.call('state')).data.saved,[101],'Reset must preserve member learning records');
  await first.call('auth/logout',{method:'POST',status:204});
  checks.push('atomic reset consumption, all-session revocation, old password rejection, new password login and preserved records');
  console.log('PASS: '+checks.join('; ')+'.');
  console.log('One isolated QA member created. No passwords, tokens, or mailbox bodies were printed.');
}

run().catch(error=>{
  console.error('FAIL: '+error.message);
  console.error((error.stack||'').split('\n').find(line=>line.includes('check-account-email.cjs:'))||'');
  console.error('Use a dedicated test DB, Development/Pickup mail mode and a matching Mail:PublicBaseUrl. Restart the test instance between suites if its rate limit is reached.');
  process.exitCode=1;
});
