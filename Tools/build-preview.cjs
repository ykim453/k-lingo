const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..')+path.sep;
const lessons=JSON.parse(fs.readFileSync(root+'Data/lessons.json','utf8'));
const js=fs.readFileSync(root+'wwwroot/app.js','utf8');
const offline=`
const allLessons = ${JSON.stringify(lessons)};
let previewState = {saved:[],progress:[]};
try {previewState = JSON.parse(localStorage.getItem('klingo.preview.v1')) || previewState;}catch{}
async function api(path,method='GET',body){
 if(path==='lessons') return allLessons;
 if(path==='state') return previewState;
 const [action,n]=path.split('/');const id=Number(n);
 if(action==='saved'){previewState.saved=previewState.saved.filter(s=>s!==id);if(method==='POST')previewState.saved.push(id);}
 let result;
 if(action==='quiz'){const l=allLessons.find(x=>x.id===id);const results=l.questions.map((q,i)=>({correct:q.answer===body.answers[i],answer:q.answer,explanation:q.explanation}));const score=Math.round(100*results.filter(r=>r.correct).length/results.length);previewState.progress=previewState.progress.filter(p=>p.contentId!==id);previewState.progress.push({contentId:id,score});result={score,results};}
 try{localStorage.setItem('klingo.preview.v1',JSON.stringify(previewState));}catch{}
 return result;
}
`;
let html=fs.readFileSync(root+'wwwroot/index.html','utf8').replace(/\?v=[a-zA-Z0-9-]+/g,'').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+fs.readFileSync(root+'wwwroot/style.css','utf8').replace(/^@import[^\n]+/,'')+'</style>').replace('개인 학습용 · 단일 사용자','로컬 미리보기 · 브라우저 저장').replace('<script src="app.js"></script>',()=>'<script>'+js.replace(/async function api\(path[^\n]+/,()=>offline).replace('src="/videos/lesson-${l.id}.mp4"','')+'</script>');
const scenes=JSON.parse(fs.readFileSync(root+'wwwroot/phone/scenarios.json','utf8'));
const audio={};
for(const scene of scenes) for(let i=0;i<scene.turns.length;i++) for(const part of ['question','example']){
  const name=scene.id+'-'+(i+1)+'-'+part+'.wav';
  audio[name]='data:audio/wav;base64,'+fs.readFileSync(root+'wwwroot/phone/audio/'+name).toString('base64');
}
html=html.replace('<script src="phone/phone.js"></script>',()=>'<script>window.phonePreview='+JSON.stringify({scenes,audio})+';\n'+fs.readFileSync(root+'wwwroot/phone/phone.js','utf8')+'</script>');
html=html.replace('<script src="phone/correction.js"></script>',()=>'<script>'+fs.readFileSync(root+'wwwroot/phone/correction.js','utf8')+'</script>');
html=html.replace('<link rel="stylesheet" href="studio.css">',()=>'<style>'+fs.readFileSync(root+'wwwroot/studio.css','utf8')+'</style>');
for(const file of ['design/hotel.css','design/learning.css']) html=html.replace('<link rel="stylesheet" href="'+file+'">',()=>'<style>'+fs.readFileSync(root+'wwwroot/'+file,'utf8')+'</style>');
html=html.replace('<script src="design/hotel.js"></script>',()=>'<script>'+fs.readFileSync(root+'wwwroot/design/hotel.js','utf8')+'</script>');
for(const file of ["i18n.js","study/english-guide.js","guest-study.js","account.js","daily-words.js","daily.js","watch.js","study/intonation.js","study/pronouns.js","study/word-order.js","studio.js"]) html=html.replace('<script src="'+file+'"></script>',()=>'<script>'+fs.readFileSync(root+'wwwroot/'+file,'utf8')+'</script>');

const media={};
for(const asset of ['korean-house.svg','korean-lobby.svg'])media['design/'+asset]='data:image/svg+xml;base64,'+fs.readFileSync(root+'wwwroot/design/'+asset).toString('base64');
for(const folder of ['hangul','hangul/audio','study/audio','videos']) {
  for(const name of fs.readdirSync(root+'wwwroot/'+folder)) {
    const extension=name.split('.').pop();
    const type={svg:'image/svg+xml',wav:'audio/wav',mp4:'video/mp4'}[extension];
    if(!type || name==='articulation.svg')continue;
    const key=folder+'/'+name; media[key]='data:'+type+';base64,'+fs.readFileSync(root+'wwwroot/'+key).toString('base64');
  }
}
const guide=fs.readFileSync(root+'wwwroot/study/guide.js','utf8');
const courses=fs.readFileSync(root+'wwwroot/study/courses.js','utf8');
const adapter=fs.readFileSync(root+'Tools/offline-practice.js','utf8');
html=html.replace('<script src="study/guide.js"></script>',()=>'<script>window.studyMedia='+JSON.stringify(media)+';\n'+guide+'</script>');
html=html.replace('<script src="study/courses.js"></script>',()=>'<script>window.studyPreviewCourses='+fs.readFileSync(root+'Data/course.json','utf8')+';\n'+adapter+'\n'+courses+'</script>');

fs.writeFileSync(process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(root,'..','KLingo-preview.html'),html);
