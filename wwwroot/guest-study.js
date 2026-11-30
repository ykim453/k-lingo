/* Guest learning records stay in this browser. Stateless guest APIs grade only;
   member records continue to use the authenticated server endpoints. */
const GuestStudy = (() => {
  const key='klingo.guest.study.v1';
  const empty=()=>({version:1,saved:[],progress:[],attempts:[],daily:{}});
  const handles=path=>path==='state'||/^saved\/\d+$/.test(path)||/^quiz\/\d+$/.test(path)||
    /^practice\/(history|dictation|writing)$/.test(path)||path.split('?')[0]==='daily/progress'||path==='correction';
  function read() {
    let raw;
    try{raw=localStorage.getItem(key);}catch{throw Error('이 브라우저에서 기록 저장소에 접근할 수 없어요. 브라우저의 사이트 저장 설정을 확인해 주세요.');}
    if(!raw)return empty();
    try{
      const data=JSON.parse(raw);
      if(data?.version!==1||!Array.isArray(data.saved)||!Array.isArray(data.progress)||!Array.isArray(data.attempts)||!data.daily||typeof data.daily!=='object'||Array.isArray(data.daily))throw Error();
      return data;
    }catch{throw Error('브라우저 기록을 읽지 못했어요. 기존 기록은 덮어쓰지 않았습니다.');}
  }
  function scope(revision) {
    if(!Account.local||Account.changing||Account.version!==revision)throw Error('저장 공간이 바뀌었어요. 현재 화면에서 다시 시도해 주세요.');
  }
  async function mutate(revision,change) {
    const commit=()=>{
      scope(revision);const data=read(),result=change(data);
      try{localStorage.setItem(key,JSON.stringify(data));}
      catch{throw Error('브라우저에 기록을 저장하지 못했어요. 저장 공간과 사이트 저장 설정을 확인한 뒤 다시 시도해 주세요.');}
      return result;
    };
    // Serialize read/modify/write across tabs when Web Locks is available.
    return navigator.locks?.request ? navigator.locks.request(key,commit) : commit();
  }
  function previous(data,id,signature) {
    const row=data.attempts.find(row=>row.requestId===id);
    if(row&&row.signature!==signature)throw Error('같은 제출 번호에 다른 답안이 있어요. 답안을 수정한 뒤 다시 제출해 주세요.');
    return row;
  }
  async function request(path,method='GET',body) {
    const revision=Account.version;scope(revision);
    if(path==='state'&&method==='GET'){const data=read();return {saved:data.saved,progress:data.progress};}
    if(path==='practice/history'&&method==='GET')return read().attempts.slice(-20).reverse();
    if(path.split('?')[0]==='daily/progress') {
      const day=method==='GET'?new URLSearchParams(path.split('?')[1]).get('day'):body?.day;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))throw Error('학습 날짜를 확인해 주세요.');
      if(method==='GET')return {day,words:read().daily[day]||[]};
      if(method!=='POST'||typeof body.learned!=='boolean'||!DailyWords.forDay(day).some(([word])=>word===body.word))throw Error('오늘의 단어를 확인해 주세요.');
      return mutate(revision,data=>{const words=new Set(data.daily[day]||[]);if(body.learned)words.add(body.word);else words.delete(body.word);data.daily[day]=[...words];return {day,words:[...words]};});
    }
    if(/^saved\/\d+$/.test(path)&&['POST','DELETE'].includes(method)) {
      const id=Number(path.split('/')[1]);
      const lessons=await Account.serverRequest('lessons');scope(revision);
      if(!lessons.some(l=>l.segments.some(s=>s.id===id)))throw Error('표현을 찾을 수 없어요.');
      return mutate(revision,data=>{data.saved=data.saved.filter(s=>s!==id);if(method==='POST')data.saved.push(id);return null;});
    }
    if(/^quiz\/\d+$/.test(path)&&method==='POST') {
      const result=await Account.serverRequest('guest/'+path,method,body);scope(revision);
      return mutate(revision,data=>{const id=Number(path.split('/')[1]);data.progress=data.progress.filter(p=>p.contentId!==id);data.progress.push({contentId:id,score:result.score,completedAt:new Date().toISOString()});return result;});
    }
    if(/^practice\/(dictation|writing)$/.test(path)&&method==='POST') {
      if(typeof body?.requestId!=='string'||!body.requestId)throw Error('제출 번호를 확인해 주세요.');
      const signature=JSON.stringify({path,...body});
      const cached=previous(read(),body.requestId,signature);if(cached)return cached.feedback;
      const result=await Account.serverRequest('guest/'+path,method,body);scope(revision);
      const courses=await Account.serverRequest('course');scope(revision);
      const dictation=path.endsWith('/dictation');
      const course=courses.find(c=>dictation?c.items.some(i=>i.id===body.itemId):c.id===body.lessonId);
      if(!course)throw Error('수업을 찾을 수 없어요.');
      return mutate(revision,data=>{
        const duplicate=previous(data,body.requestId,signature);if(duplicate)return duplicate.feedback;
        if(dictation)result.firstScore=data.attempts.find(r=>r.type==='dictation'&&r.taskId===body.itemId)?.score??result.score;
        data.attempts.push({requestId:body.requestId,signature,lessonId:course.id,taskId:dictation?body.itemId:'writing',type:dictation?'dictation':'writing',answer:dictation?body.text:body.sentences,feedback:result,score:dictation?result.score:null,createdAt:new Date().toISOString()});
        return result;
      });
    }
    if(path==='correction'&&method==='POST')return Account.preview?null:Account.serverRequest('guest/correction',method,body);
    throw Error('지원하지 않는 학습 요청이에요.');
  }
  return {key,handles,request};
})();
