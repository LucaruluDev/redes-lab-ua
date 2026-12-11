export const emptyProgress=()=>({version:1,answers:{},bookmarks:[],exams:[],studied:[]});
function validateReview(review){
 const fail=()=>{throw Error('La revisión guardada del simulacro no es válida.');};
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const text=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max;
 if(!object(review)||!Array.isArray(review.items)||review.items.length<1||review.items.length>100||!object(review.answers))fail();
 const ids=new Set();
 const items=review.items.map(q=>{
  if(!object(q)||!text(q.id,60)||!/^[A-Za-z][A-Za-z0-9-]*$/.test(q.id)||ids.has(q.id)||!Number.isInteger(q.topic)||q.topic<1||q.topic>8||!['test','text'].includes(q.kind)||!text(q.prompt,6000)||!text(q.explanation,10000))fail();
  ids.add(q.id);
  const clean={id:q.id,topic:q.topic,kind:q.kind,prompt:q.prompt,explanation:q.explanation};
  if(q.revision!==undefined){
   if(!Number.isInteger(q.revision)||q.revision<1||q.revision>9)fail();
   clean.revision=q.revision;
  }
  if(q.kind==='test'){
   if(!Array.isArray(q.options)||q.options.length<3||q.options.length>5||!q.options.every(o=>text(o,3000))||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)fail();
   if(new Set(q.options.map(o=>o.trim().toLowerCase())).size!==q.options.length)fail();
   clean.options=[...q.options];clean.answer=q.answer;
  }else{
   if(!(text(q.expected,2048)||(typeof q.expected==='number'&&Number.isFinite(q.expected))))fail();
   clean.expected=String(q.expected);
   if(q.answerFormat!==undefined){
    if(!['integer','mac'].includes(q.answerFormat))fail();
    clean.answerFormat=q.answerFormat;
   }
  }
  for(const key of ['group','source','origin','difficulty'])if(q[key]!==undefined){if(!text(q[key],2000))fail();clean[key]=q[key];}
  return clean;
 });
 const answers={};
 for(const [key,value] of Object.entries(review.answers)){
  if(!/^(0|[1-9]\d*)$/.test(key))fail();
  const index=Number(key),q=items[index];
  if(!q)fail();
  if(q.kind==='test'){
   if(!Number.isInteger(value)||value<0||value>=q.options.length)fail();
  }else if(!((typeof value==='string'&&value.length<=2048)||(typeof value==='number'&&Number.isFinite(value))))fail();
  answers[key]=value;
 }
 return {items,answers};
}
export function validateProgress(p){
 if(!p||p.version!==1||!p.answers||typeof p.answers!=='object'||Array.isArray(p.answers)||!Array.isArray(p.bookmarks)||!Array.isArray(p.exams)||!Array.isArray(p.studied))throw Error('El archivo no es un progreso válido de REDES LAB.');
 const validId=s=>typeof s==='string'&&/^B[1-8]-\d{3}$/.test(s);
 for(const [id,v] of Object.entries(p.answers))if(!/^B[1-8]-\d{3}(?:-v[2-9])?$/.test(id)||!v||!Number.isSafeInteger(v.correct)||!Number.isSafeInteger(v.wrong)||v.correct<0||v.wrong<0||typeof v.lastCorrect!=='boolean')throw Error('Registro de respuestas inválido.');
 if(!p.bookmarks.every(validId)||!p.studied.every(n=>Number.isInteger(n)&&n>=1&&n<=8))throw Error('Identificadores inválidos.');
 if(p.exams.length>100)throw Error('El historial supera el máximo de 100 simulacros.');
 const exams=p.exams.map(e=>{
  if(!e||!Number.isFinite(e.score)||e.score<0||e.score>100||typeof e.date!=='string'||!Number.isFinite(Date.parse(e.date)))throw Error('Historial de examen inválido.');
  const clean={score:e.score,date:e.date};
  for(const key of ['correct','total'])if(e[key]!==undefined){if(!Number.isSafeInteger(e[key])||e[key]<0)throw Error('Recuento de examen inválido.');clean[key]=e[key];}
  if(clean.correct!==undefined&&clean.total!==undefined&&clean.correct>clean.total)throw Error('Recuento de examen inválido.');
  if(e.byTopic!==undefined){
   if(!e.byTopic||typeof e.byTopic!=='object'||Array.isArray(e.byTopic))throw Error('Desglose de examen inválido.');
   clean.byTopic={};
   for(const [topic,v] of Object.entries(e.byTopic)){
    if(!/^[1-8]$/.test(topic)||!v||!Number.isSafeInteger(v.correct)||!Number.isSafeInteger(v.total)||v.correct<0||v.total<1||v.correct>v.total)throw Error('Desglose de examen inválido.');
    clean.byTopic[topic]={correct:v.correct,total:v.total};
   }
  }
  if(e.minutes!==undefined){if(!Number.isFinite(e.minutes)||e.minutes<=0||e.minutes>180)throw Error('Duración de examen inválida.');clean.minutes=e.minutes;}
  if(e.expired!==undefined){if(typeof e.expired!=='boolean')throw Error('Estado de examen inválido.');clean.expired=e.expired;}
  if(e.review!==undefined)clean.review=validateReview(e.review);
  return clean;
 });
 return {version:1,answers:Object.fromEntries(Object.entries(p.answers).map(([id,v])=>[id,{correct:v.correct,wrong:v.wrong,lastCorrect:v.lastCorrect}])),bookmarks:[...new Set(p.bookmarks)],exams,studied:[...new Set(p.studied)]};
}
export function readProgress(storage){try{return validateProgress(JSON.parse(storage.getItem('redes-progress')))}catch{return emptyProgress()}}
export function recordAnswer(progress,id,correct){const p=progress.answers[id]||{correct:0,wrong:0};progress.answers[id]={correct:p.correct+Number(correct),wrong:p.wrong+Number(!correct),lastCorrect:correct};return progress;}
function normalizeTextAnswer(value, format) {
 const text=String(value).trim().toLowerCase();
 if(format==='integer'){
  return /^\+?\d+$/.test(text)?text.replace(/^\+?0*(?=\d)/,''):null;
 }
 if(format==='mac'){
  const valid=/^(?:[\da-f]{12}|[\da-f]{2}(?::[\da-f]{2}){5}|[\da-f]{2}(?:-[\da-f]{2}){5}|[\da-f]{4}(?:\.[\da-f]{4}){2})$/;
  return valid.test(text)?text.replace(/[:.-]/g,''):null;
 }
 return text;
}

export function grade(items,answers){
 let correct=0;
 let blank=0;
 const byTopic={};
 const details=items.map((q,i)=>{
  const given=answers[i];
  const unanswered=given==null||String(given).trim()==='';
  const normalized=q.kind==='text'&&!unanswered?normalizeTextAnswer(given,q.answerFormat):null;
  const ok=!unanswered&&(q.kind==='text'
   ?normalized!==null&&normalized===normalizeTextAnswer(q.expected,q.answerFormat)
   :given===q.answer);
  correct+=Number(ok);
  blank+=Number(unanswered);
  byTopic[q.topic]??={correct:0,total:0};
  byTopic[q.topic].total++;
  byTopic[q.topic].correct+=Number(ok);
  return {id:q.id,correct:ok,given:unanswered?null:given};
 });
 return {correct,wrong:items.length-correct-blank,blank,total:items.length,score:items.length?Math.round(correct/items.length*100):0,byTopic,details};
}
export const remainingSeconds=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
export function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function exportProgress(p){return JSON.stringify(validateProgress(p),null,2)}
