// Only the standalone HTML includes this adapter. Server mode grades answers in C#.
(() => {
  const courses = window.studyPreviewCourses;
  function publicCourse(c) {
    return {...c,sentenceCount:c.prompts.length,items:c.items.map(i=>({id:i.id,audio:'study/audio/'+i.id+'.wav'}))};
  }
  function normalized(s) { return s.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[.!?。！？]+$/,'').trimEnd(); }
  function grade(text,reference) {
    const a=Array.from(normalized(text)),b=Array.from(normalized(reference));
    if(!a.length)throw Error('들은 문장을 입력해 주세요.');
    const cost=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i&&j?0:i+j));
    for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++)
      cost[i][j]=Math.min(cost[i-1][j]+1,cost[i][j-1]+1,cost[i-1][j-1]+Number(a[i-1]!==b[j-1]));
    let i=a.length,j=b.length;const differences=[];
    const score=Math.round(100*(1-cost[i][j]/Math.max(i,j)));
    while(i||j) {
      if(i&&j&&cost[i][j]===cost[i-1][j-1]+Number(a[i-1]!==b[j-1])) {
        if(a[i-1]!==b[j-1])differences.push({kind:'교체',entered:a[i-1],expected:b[j-1]});i--;j--;
      }else if(i&&cost[i][j]===cost[i-1][j]+1)differences.push({kind:'덜어 쓰기',entered:a[--i],expected:''});
      else differences.push({kind:'추가',entered:'',expected:b[--j]});
    }
    return {score,reference,differences:differences.reverse()};
  }
  window.offlinePractice=async function(path,body) {
    if(path==='course')return courses.map(publicCourse);
    if(path.startsWith('course/')) {const c=courses.find(c=>c.id===path.slice(7));if(!c)throw Error('수업을 찾을 수 없어요.');return publicCourse(c);}
    let rows;try{rows=JSON.parse(localStorage.getItem('klingo.practice.v1')||'[]');}catch{rows=[];}
    if(path==='practice/history')return rows.slice(-20).reverse();
    const cached=rows.find(row=>row.requestId===body.requestId);
    if(cached)return cached.feedback;
    let attempt;
    if(path==='practice/dictation'){
      const c=courses.find(c=>c.items.some(i=>i.id===body.itemId));
      if(!c||!body.text.trim()||body.text.length>360)throw Error('받아쓰기 답안을 확인하세요.');
      const feedback=grade(body.text,c.items.find(i=>i.id===body.itemId).answer);
      feedback.firstScore=rows.find(r=>r.taskId===body.itemId)?.score??feedback.score;
      attempt={lessonId:c.id,taskId:body.itemId,type:'dictation',answer:body.text,feedback,score:feedback.score};
    }else{
      const c=courses.find(c=>c.id===body.lessonId);
      if(!c||body.sentences.length!==c.prompts.length||body.sentences.some(s=>!/[가-힣]/.test(s)||s.length>360))
        throw Error('각 칸에 한국어 문장을 입력하세요.');
      const items=body.sentences.map(original=>{const result=KoreanCorrection.basic(original);return {original,suggested:result.corrected,reasons:result.reasons,mode:'기본 교정'};});
      attempt={lessonId:c.id,taskId:'writing',type:'writing',answer:body.sentences,feedback:{items},score:null};
    }
    rows.push({...attempt,requestId:body.requestId,createdAt:new Date().toISOString()});
    try{localStorage.setItem('klingo.practice.v1',JSON.stringify(rows));}catch{throw Error('이 브라우저에 결과를 저장할 수 없어요.');}
    return attempt.feedback;
  };
})();
