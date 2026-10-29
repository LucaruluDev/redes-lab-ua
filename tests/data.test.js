import test from 'node:test';
import assert from 'node:assert/strict';
import {questions} from '../src/questions.js';
import {topics, flashcards, professorTraps} from '../src/content.js';
import {subnet, fragment, stats, filterPackets} from '../src/engine.js';

const normalized = value => value.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
const answer = id => {const q=questions.find(q=>q.id===id);assert.ok(q,`Falta ${id}`);return q.options[q.answer];};
const numericAnswer = id => Number(answer(id).replace(/\s+/g,'').match(/^\d+(?:[.,]\d+)?/)?.[0].replace(',','.'));

test('questions have unique identifiers, unique wording, valid options, keys and provenance', () => {
  assert.ok(questions.length > 0);
  const ids=new Set(), prompts=new Set();
  for (const q of questions) {
    assert.match(q.id,new RegExp(`^B${q.topic}-\\d{3}$`),q.id);
    assert.ok(!ids.has(q.id),`ID repetido: ${q.id}`); ids.add(q.id);
    assert.ok(Number.isInteger(q.topic)&&q.topic>=1&&q.topic<=8,q.id);
    assert.ok(['facil','media','dificil'].includes(q.difficulty),q.id);
    assert.ok(typeof q.prompt==='string'&&q.prompt.trim().length>=15,q.id);
    assert.ok(!prompts.has(normalized(q.prompt)),`Enunciado repetido: ${q.id}`); prompts.add(normalized(q.prompt));
    assert.ok(Array.isArray(q.options)&&q.options.length>=3&&q.options.length<=5,q.id);
    assert.ok(q.options.every(o=>typeof o==='string'&&o.trim()),q.id);
    assert.equal(new Set(q.options.map(normalized)).size,q.options.length,`Opciones duplicadas: ${q.id}`);
    assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length,q.id);
    assert.ok(typeof q.explanation==='string'&&q.explanation.trim().length>=25,q.id);
    assert.ok(typeof q.source==='string'&&q.source.trim().length>=15,q.id);
    assert.ok(['original','adaptada','historica_con_permiso'].includes(q.origin),q.id);
    if(q.origin==='historica_con_permiso')assert.ok(typeof q.permission==='string'&&q.permission.trim(),`Falta permiso documentado: ${q.id}`);
  }
});

test('all eight topics are connected to questions, explanations and study cards', t => {
  assert.deepEqual(topics.map(t=>t.id),[1,2,3,4,5,6,7,8]);
  const counts={};
  for (const topic of topics) {
    const subset=questions.filter(q=>q.topic===topic.id);
    counts[topic.id]=subset.length;
    assert.ok(subset.length>0,topic.title);
    assert.ok(subset.some(q=>q.difficulty==='dificil'),`Sin preguntas difíciles: ${topic.title}`);
    assert.ok(topic.source&&topic.description,topic.title);
    assert.ok(topic.sections.length>0&&topic.solved.length>0&&topic.traps.length>0,topic.title);
    for(const s of topic.sections)assert.ok(s.title&&s.body&&s.example&&s.trap,`${topic.title}: sección incompleta`);
    for(const s of topic.solved)assert.ok(s.prompt&&s.steps?.length&&s.answer,`${topic.title}: ejercicio incompleto`);
    assert.ok(flashcards.some(c=>c.topic===topic.id&&c.front&&c.back),topic.title);
  }
  assert.equal(professorTraps.length,16);
  assert.ok(professorTraps.every(t=>t.topic>=1&&t.topic<=8&&t.title&&t.body));
  t.diagnostic(`Preguntas por bloque: ${JSON.stringify(counts)}; total: ${questions.length}.`);
});

test('numerical IPv4 answers agree with separately tested address arithmetic', () => {
  const a=subnet('192.168.7.141',26);
  assert.equal(answer('B1-004'),a.network);
  assert.equal(answer('B1-005'),a.broadcast);
  const b=subnet('10.2.3.97',27);
  assert.equal(answer('B1-006'),`${b.first}–${b.last}`);
  assert.equal(answer('B1-007'),subnet('192.0.2.1',27).mask);
  assert.equal(numericAnswer('B1-008'),subnet('192.0.2.1',28).hosts);
  assert.equal(answer('B1-012'),subnet('10.12.8.9',23).mask);
  assert.equal(answer('B1-016'),subnet('172.18.77.4',20).network);
  assert.equal(answer('B1-017'),subnet('172.18.77.4',20).broadcast);
  assert.equal(numericAnswer('B1-019'),subnet('192.0.2.1',24).total);
  const third=subnet('192.168.50.1',24,2).subnets[2];
  assert.equal(answer('B1-021'),`${third.network}/${third.prefix}`);
  assert.equal(numericAnswer('B1-024'),subnet('192.0.2.1',30).hosts);
});

test('fragmentation answers conserve the original data, including the one-byte last fragment', () => {
  const f=fragment(2028,1500);
  assert.equal(answer('B4-004'),`${f[0].data} y ${f[1].data} bytes`);
  assert.equal(answer('B4-005'),`${f[0].total} y ${f[1].total} bytes`);
  assert.equal(numericAnswer('B4-006'),f[1].offset);
  assert.equal(numericAnswer('B4-011'),8*Math.floor((1000-20)/8));
  const g=fragment(2500,1000);
  assert.equal(numericAnswer('B4-012'),g.length);
  assert.equal(answer('B4-013'),`${g[0].offset}, ${g[1].offset} y ${g[2].offset}`);
  const h=fragment(1501,1500);
  assert.equal(answer('B4-015'),`${h[0].total} y ${h[1].total} bytes`);
  assert.equal(numericAnswer('B4-018'),100+400/8);
  assert.equal(numericAnswer('B4-019'),1500-20-8);
  assert.equal(numericAnswer('B4-022'),8*Math.floor((1000-24)/8));
  assert.equal(numericAnswer('B4-024'),f.reduce((n,x)=>n+x.total,0));
});

test('header, percentage and sample-deviation answers have independent numerical checks', () => {
  assert.equal(numericAnswer('B5-002'),242-14);
  assert.equal(numericAnswer('B5-003'),228-20-8);
  assert.equal(numericAnswer('B5-006'),6*4);
  assert.equal(numericAnswer('B5-008'),20+8+20+8);
  assert.equal(numericAnswer('B5-011'),2*32/8);
  assert.equal(numericAnswer('B5-015'),2+2+1+1+2+6+4+6+4);
  assert.equal(numericAnswer('B8-001'),125/500*100);
  assert.equal(numericAnswer('B8-002'),100/400*100);
  assert.equal(numericAnswer('B8-003'),stats([2,4,6]).mean);
  assert.equal(numericAnswer('B8-004'),stats([2,4,6]).sd);
  assert.equal(numericAnswer('B8-005'),3/10*100);
  assert.equal(numericAnswer('B8-007'),15*60);
  assert.equal(numericAnswer('B8-008'),500-20-8);
});

test('correct filter answers match intended packets and exclude targeted counterexamples', () => {
  const echo=(ipSrc,ipDst,icmpType=8,icmpCode=0)=>({ethSrc:'02:00:00:00:00:10',ethDst:'02:00:00:00:00:20',ipSrc,ipDst,icmpType,icmpCode});
  const packets=[echo('192.0.2.10','192.0.2.20'),echo('192.0.2.20','192.0.2.10',0),echo('192.0.2.10','198.51.100.8'),echo('192.0.2.30','192.0.2.10'),echo('192.0.2.1','192.0.2.10',3,4),echo('192.0.2.1','192.0.2.10',11,0),echo('192.0.2.1','192.0.2.10',11,1),{ethSrc:'02:00:00:00:00:10',ethDst:'ff:ff:ff:ff:ff:ff',arp:{op:1,senderIP:'192.0.2.10',targetIP:'192.0.2.1'}},{ethSrc:'02:00:00:00:00:20',ethDst:'02:00:00:00:00:10',arp:{op:2,senderIP:'192.0.2.1',targetIP:'192.0.2.10'}}];
  assert.equal(filterPackets(packets,answer('B6-002')).length,2);
  assert.equal(filterPackets(packets,answer('B6-003')).length,3);
  assert.equal(filterPackets(packets,answer('B6-004')).length,1);
  assert.equal(filterPackets(packets,answer('B6-005')).length,1);
  assert.equal(filterPackets(packets,answer('B6-006')).length,2);
  assert.equal(filterPackets(packets,answer('B6-007')).length,1);
  assert.equal(filterPackets(packets,answer('B6-008')).length,1);
  assert.equal(filterPackets(packets,answer('B6-009')).length,2);
  assert.equal(filterPackets(packets,answer('B6-010')).length,1);
  assert.equal(filterPackets(packets,answer('B6-016')).length,1);
  assert.equal(filterPackets(packets,answer('B6-017')).length,1);
});
