import test from 'node:test';import assert from 'node:assert/strict';
import {emptyProgress,validateProgress,readProgress,recordAnswer,grade,remainingSeconds,exportProgress} from '../src/progress.js';
test('guardado y recuperación, aciertos y fallos',()=>{const p=emptyProgress();recordAnswer(p,'B1-001',false);recordAnswer(p,'B1-001',true);assert.deepEqual(p.answers['B1-001'],{correct:1,wrong:1,lastCorrect:true});const data=exportProgress(p);assert.deepEqual(readProgress({getItem:()=>data}),p)});
test('importación rechaza contenido inválido y datos corruptos se recuperan',()=>{assert.throws(()=>validateProgress({version:2}));assert.deepEqual(readProgress({getItem:()=>'{broken'}),emptyProgress());const p=emptyProgress();p.answers['<script>']={correct:1,wrong:0,lastCorrect:true};assert.throws(()=>validateProgress(p))});
test('corrección mixta, vacías y desglose',()=>{const items=[{id:'B1-001',topic:1,answer:0},{id:'F1',topic:4,kind:'text',expected:'185'},{id:'B2-001',topic:2,answer:1}];const result=grade(items,{0:0,1:' 185 '});assert.equal(result.correct,2);assert.equal(result.score,67);assert.deepEqual(result.byTopic[4],{correct:1,total:1});assert.equal(result.details[2].correct,false)});
test('cronómetro conserva fecha límite y se agota',()=>{assert.equal(remainingSeconds(61000,1000),60);assert.equal(remainingSeconds(61000,62000),0);assert.equal(remainingSeconds(61000,60501),1)});

const reviewProgress=()=>({...emptyProgress(),exams:[{score:67,date:'2026-10-29T12:00:00.000Z',correct:2,total:3,byTopic:{1:{correct:1,total:1},4:{correct:1,total:2}},review:{items:[{id:'B1-001',topic:1,kind:'test',prompt:'Pregunta de prueba válida',options:['Opción uno','Opción dos','Opción tres'],answer:0,explanation:'Explicación de la solución de esta pregunta.'},{id:'F-offset',topic:4,kind:'text',prompt:'Offset del último fragmento',expected:'185',explanation:'Los 1480 bytes anteriores divididos entre ocho dan 185.'},{id:'F-mf',topic:4,kind:'text',prompt:'Bit MF del último fragmento',expected:'0',explanation:'No quedan datos posteriores.'}],answers:{0:0,1:'185'}}}]});
test('la revisión detallada válida se conserva y permite recalcular la corrección',()=>{const p=reviewProgress(),copy=validateProgress(JSON.parse(exportProgress(p)));assert.deepEqual(copy,p);const r=copy.exams[0].review;assert.equal(grade(r.items,r.answers).correct,2);assert.equal(grade(r.items,r.answers).score,67);assert.notEqual(copy.exams[0].review,p.exams[0].review)});
test('revisión rechaza registros, tipos y respuestas corruptas',()=>{
 const mutations=[
  p=>p.exams[0].review=null,
  p=>p.exams[0].review.items=[],
  p=>p.exams[0].review.items=Array.from({length:101},(_,i)=>({...p.exams[0].review.items[0],id:'Q'+i})),
  p=>p.exams[0].review.items[0].kind='html',
  p=>p.exams[0].review.items[0].topic=9,
  p=>p.exams[0].review.items[0].id='<script>',
  p=>p.exams[0].review.items[1].id='B1-001',
  p=>p.exams[0].review.items[0].options=['Una sola'],
  p=>p.exams[0].review.items[0].options=['Igual','igual','Otra'],
  p=>p.exams[0].review.items[0].answer=3,
  p=>p.exams[0].review.items[1].expected={},
  p=>p.exams[0].review.items[0].explanation=null,
  p=>p.exams[0].review.answers={99:0},
  p=>p.exams[0].review.answers={0:4},
  p=>p.exams[0].review.answers={0:'0'},
  p=>p.exams[0].review.answers={'01':'185'},
  p=>p.exams[0].review.answers={1:{}},
  p=>p.exams[0].review.answers=[],
 ];
 for(const mutate of mutations){const p=reviewProgress();mutate(p);assert.throws(()=>validateProgress(p));}
});
test('revisión normaliza propiedades conocidas sin confiar en totales como clave de corrección',()=>{const p=reviewProgress();p.exams[0].score=1;p.exams[0].review.untrusted='ignorar';p.exams[0].review.items[0].untrusted='<img>';p.exams[0].review.items[1].expected=185;const copy=validateProgress(p);assert.equal(copy.exams[0].score,1);assert.equal(copy.exams[0].review.items[1].expected,'185');assert.equal(copy.exams[0].review.untrusted,undefined);assert.equal(copy.exams[0].review.items[0].untrusted,undefined);assert.equal(grade(copy.exams[0].review.items,copy.exams[0].review.answers).score,67)});
test('historial resumido antiguo sigue siendo importable y valida recuentos opcionales',()=>{const p=emptyProgress();p.exams=[{score:50,date:'2026-10-29T12:00:00Z'}];assert.deepEqual(validateProgress(p),p);p.exams[0].correct=3;p.exams[0].total=2;assert.throws(()=>validateProgress(p));p.exams[0].correct=2;p.exams[0].byTopic={9:{correct:0,total:1}};assert.throws(()=>validateProgress(p))});
