// Content checks: stable existing answers, unique IDs, level progression, complete learning notes,
// and audible PCM files for every dictation. Does not create accounts or change records.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const courses=JSON.parse(fs.readFileSync(path.join(root,'Data/course.json'),'utf8'));
const counts={'초급':1,'중급':2,'고급':3};
const validTopics=new Set(['letters','sounds','particles','songs','mouth','past','time','loan','register','topic','until','konglish','liaison','pronouns']);
const stable={'cafe-1':'물 한 잔 주세요.','cafe-2':'학교에 가요.','hotel-1':'어제 방을 예약했어요.','hotel-2':'친구가 올 때까지 기다려요.','change-1':'수업이 끝날 때까지는 기다리겠습니다.','change-2':'예약을 변경해 주실 수 있을까요?'};
const courseIds=new Set(),itemIds=new Set();let notes=0,prompts=0,minDuration=Infinity,maxDuration=0;
for(const c of courses){
 assert(!courseIds.has(c.id),'Duplicate course ID: '+c.id);courseIds.add(c.id);
 assert.match(c.id,/^[a-z0-9-]+$/);assert(c.level in counts,'Unknown course level');
 assert.equal(c.prompts.length,counts[c.level],c.id+' writing progression');assert.equal(c.examples.length,c.prompts.length);
 assert.equal(c.items.length,3,c.id+' dictation count');assert.equal(c.notes.length,3,c.id+' learning notes');
 for(const key of ['title','objective','titleEnglish','objectiveEnglish'])assert(c[key]?.trim(),c.id+' missing '+key);
 for(const topic of c.topics)assert(validTopics.has(topic),'Unknown topic link '+topic);
 for(const note of c.notes)for(const key of ['title','explanation','example','translation'])assert(note[key]?.trim(),c.id+' empty note '+key);
 prompts+=c.prompts.length;notes+=c.notes.length;
 for(const item of c.items){
  assert(!itemIds.has(item.id),'Duplicate dictation ID: '+item.id);itemIds.add(item.id);assert(item.answer.trim());
  if(item.id in stable)assert.equal(item.answer,stable[item.id],'Existing answer changed');
  const buffer=fs.readFileSync(path.join(root,'wwwroot/study/audio',item.id+'.wav'));
  assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',8,12),'WAVE');
  let format,data;for(let p=12;p+8<=buffer.length;){const chunk=buffer.toString('ascii',p,p+4),length=buffer.readUInt32LE(p+4);assert(p+8+length<=buffer.length,'Truncated WAV '+item.id);if(chunk==='fmt ')format=buffer.subarray(p+8,p+8+length);if(chunk==='data')data=buffer.subarray(p+8,p+8+length);p+=8+length+(length%2);}
  assert(format&&data,'Missing WAV chunks '+item.id);assert.equal(format.readUInt16LE(0),1,'PCM audio expected');assert.equal(format.readUInt16LE(14),16,'16-bit audio expected');
  const duration=data.length/format.readUInt32LE(8);assert(duration>1&&duration<20,'Implausible duration for '+item.id);
  let peak=0;for(let i=0;i+1<data.length;i+=2)peak=Math.max(peak,Math.abs(data.readInt16LE(i)));assert(peak>512,'Silent/inaudible recording '+item.id);
  minDuration=Math.min(minDuration,duration);maxDuration=Math.max(maxDuration,duration);
 }
}
assert.equal(courses.length,12);for(const level of Object.keys(counts))assert.equal(courses.filter(c=>c.level===level).length,4);
for(const id of Object.keys(stable))assert(itemIds.has(id),'Missing legacy dictation '+id);
console.log(`PASS: ${courses.length} courses, ${itemIds.size} unique dictations with playable PCM audio, ${prompts} writing prompts, ${notes} complete bilingual example notes; legacy answers preserved. Audio ${minDuration.toFixed(1)}–${maxDuration.toFixed(1)} seconds.`);
