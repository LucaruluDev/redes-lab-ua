import { recordAnswer, shuffle } from '../progress.js';
import { assessmentKey } from '../revisions.js';
import { cheatSections, courseSources, exercises, flashcards, glossary, questions, technicalSources, topicName, topics } from './data.js';
import { checkFields } from './assessment.js';
import { academicReference, correctQuestion, diagram, esc, fieldsFor, list, paragraphs, path, scenario, solution, title } from './components.js';
import { mountMock } from './mock.js';
import { labCount, mountLabs } from './labs.js';
import { relatedQuestions, specificByType } from './specific-data.js';
import { mountPreparation, showSpecificCheat, showTeacherGuide } from './specific-view.js';
import { guidanceNote, mountSpecificMock } from './specific-mock.js';

const label = 'Segundo examen · Prácticas 3 y 4';
const grades = { facil: 'Fácil', media: 'Media', dificil: 'Difícil' };
const terms = new Map(glossary.map(value => [value.term.toLocaleLowerCase('es'), value]));
const dhcpMessages = ['discover', 'offer', 'request', 'release', 'ack'];
const glossaryNames = new Set([...terms.keys(), ...dhcpMessages]);
const regexTerms = [...glossaryNames].sort((a, b) => b.length - a.length).map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const termPattern = new RegExp(`(?<![\\p{L}\\p{N}_])(${regexTerms.join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
let quiz;
let cardState = { topic: '', deck: flashcards, index: 0, flipped: false };
let exerciseTopic = '';
let paper = false;
const exerciseDrafts = new Map();

function annotated(text, topic) {
  const raw = String(text ?? '');
  const output = [];
  const added = new Set();
  let end = 0;
  for (const match of raw.matchAll(termPattern)) {
    const word = match[0].toLocaleLowerCase('es');
    const key = topic === 'p4-3' && dhcpMessages.includes(word) ? `dhcp ${word}` : word;
    if (!terms.has(key) || added.has(key)) continue;
    output.push(paragraphs(raw.slice(end, match.index)), termButton(key, match[0]));
    added.add(key);
    end = match.index + match[0].length;
  }
  output.push(paragraphs(raw.slice(end)));
  return output.join('');
}

function termButton(key, text) {
  return `<button type="button" class="e2-term" data-e2="term" data-term="${esc(key)}" aria-haspopup="dialog">${esc(text)}</button>`;
}

function openTerm(button, page) {
  const term = terms.get(button.dataset.term.toLocaleLowerCase('es'));
  if (!term) return;
  const dialog = page.querySelector('dialog');
  dialog.querySelector('h2').textContent = term.term;
  dialog.querySelector('p').textContent = term.definition;
  dialog.showModal();
}

const dialog = `<dialog class="e2-dialog" aria-labelledby="e2-definition"><h2 id="e2-definition"></h2><p></p><button type="button" class="btn secondary" data-e2="close-term">Cerrar</button></dialog>`;
const button = (label, action, attrs = '', kind = 'secondary') => `<button class="btn ${kind}" type="button" data-e2="${action}" ${attrs}>${esc(label)}</button>`;
const link = (label, page, id = '', kind = '') => `<a class="btn ${kind}" href="${path(page, id)}">${esc(label)}</a>`;
const topicOptions = selected => `<option value="">Todos los bloques</option>${topics.map(topic => `<option value="${topic.id}" ${topic.id === selected ? 'selected' : ''}>${esc(topic.title)}</option>`).join('')}`;

function progressCounts(progress) {
  const attempts = questions.map(item => progress.answers[assessmentKey(item.id)]).filter(Boolean);
  const total = attempts.reduce((sum, item) => sum + item.correct + item.wrong, 0);
  const correct = attempts.reduce((sum, item) => sum + item.correct, 0);
  return {
    answered: attempts.length,
    rate: total ? `${Math.round(100 * correct / total)}%` : '—',
    failed: questions.filter(item => progress.answers[assessmentKey(item.id)]?.lastCorrect === false),
  };
}

function metrics(values) {
  return `<div class="metrics">${values.map(([value, name]) => `<div class="metric"><div><strong>${esc(value)}</strong><p>${esc(name)}</p></div></div>`).join('')}</div>`;
}

const learningGoals = {
  'p3-1': 'Entiende cómo se comunican las aplicaciones y para qué sirven los puertos.',
  'p3-2': 'Sigue una conversación TCP y calcula los campos SEQ y ACK.',
  'p3-3': 'Calcula cuántos datos caben en un segmento según las cabeceras y el límite de la ruta.',
  'p3-4': 'Lee las cabeceras UDP e IPv4 y calcula tamaños y fragmentos.',
  'p3-5': 'Mide la velocidad de una transferencia e interpreta la pérdida y la variación del retardo.',
  'p4-1': 'Sigue cómo cambian las direcciones y los puertos al salir de una red privada.',
  'p4-2': 'Construye tablas de rutas y comprueba por dónde pasa un paquete.',
  'p4-3': 'Identifica cómo recibe un equipo su dirección y otros datos de configuración.',
};

function topicCard(topic, progress) {
  const bank = questions.filter(question => question.topic === topic.id);
  const done = bank.filter(question => progress.answers[assessmentKey(question.id)]?.lastCorrect === true).length;
  const ratio = bank.length ? Math.round(done / bank.length * 100) : 0;
  const written = exercises.filter(item => item.topic === topic.id).length;
  return `<a href="${path('temario', topic.id)}" class="card link e2-topic"><div class="eyebrow">Práctica ${topic.practice}</div>
    <h3>${esc(topic.title)}</h3><p>${esc(learningGoals[topic.id] ?? topic.description)}</p><p class="topic-counts">${bank.length} preguntas · ${written} ejercicios escritos</p>
    <div class="progress" role="meter" aria-label="Preguntas con última respuesta correcta" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${bank.length}"><i style="width:${ratio}%"></i></div>
    <div class="topic-card-foot"><span>${done}/${bank.length} acertadas</span><strong>Abrir bloque →</strong></div></a>`;
}

function overview(page, progress) {
  const counts = progressCounts(progress);
  page.innerHTML = title(label, 'Preparar el segundo examen', 'Estudia transporte, traducción de direcciones, encaminamiento y configuración automática. Practica por escrito desde el primer bloque.') + `
    <section class="e2-study-banner specific-banner"><div><h2>Preparación específica · P3 y P4</h2><p>Practica respuestas TCP, cabeceras UDP, cálculo de ACK, tablas NAT, capturas DHCP y encaminamiento.</p>
    <div class="actions">${link('Lo que ha explicado el profesor', 'profesor')}${link('Preparar los formatos', 'preparacion', '', 'secondary')}${link('Simulacro específico del examen', 'simulacro-especifico', '', 'secondary')}</div>
    ${guidanceNote()}</div></section>
    ${metrics([[topics.length,'Bloques'],[questions.length,'Preguntas'],[exercises.length,'Ejercicios escritos'],[labCount,'Laboratorios'],[flashcards.length,'Flashcards'],[counts.answered,'Preguntas practicadas'],[exercises.filter(exercise => progress.completed.includes(assessmentKey(exercise.id))).length,'Ejercicios completados'],[counts.rate,'Acierto personal']])}
    <div class="section-title"><h2>Temario del examen</h2><a href="${path('fuentes')}">Fuentes y cobertura →</a></div>
    <div class="grid two">${topics.map(topic => topicCard(topic, progress)).join('')}</div>`;
}

function syllabus(page, progress) {
  page.innerHTML = title(label, 'Temario', 'Empieza por la práctica 3 para aprender a leer el tráfico. Continúa por la práctica 4 para seguir su recorrido y configuración.') + `
    ${[3, 4].map(practice => `<div class="section-title"><h2>Práctica ${practice}</h2></div><div class="grid two">${topics.filter(topic => topic.practice === practice).map(topic => topicCard(topic, progress)).join('')}</div>`).join('')}
    <div class="section-title"><a href="${path('glosario')}">Consultar el glosario →</a><a href="${path('fuentes')}">Ver tabla de cobertura →</a></div>`;
}

function lesson(page, topic, progress) {
  const next = topics[topics.indexOf(topic) + 1];
  const practice = exercises.filter(exercise => exercise.topic === topic.id).slice(0, 3);
  const explain = text => annotated(text, topic.id);
  page.innerHTML = title(`Segundo examen · Práctica ${topic.practice}`, topic.title, topic.description, link('Entrenar este bloque', 'entrenamiento', topic.id)) + `
    <div class="lesson-nav"><a href="${path('temario')}">← Temario completo</a><a href="${path('glosario')}">Glosario</a><button type="button" data-e2="lesson-examples">Ir a ejemplos resueltos</button></div>
    <article class="lesson guided-lesson">
      ${topic.prerequisites?.length ? `<section class="card"><h2>Qué conviene repasar primero</h2>${list(topic.prerequisites, explain)}</section>` : ''}
      ${topic.sections.map((section, index) => `<section class="card ${index === 0 ? 'lesson-start' : ''}"><h2>${esc(section.title)}</h2><div class="reading-text">${section.body.split(/\n+/u).filter(Boolean).map(line => `<p>${explain(line)}</p>`).join('')}</div>${diagram(section.diagram ?? (index === 0 ? topic.diagram : null))}</section>`).join('')}
      <div class="section-title"><h2 id="lesson-examples" tabindex="-1">Ejemplos resueltos</h2></div>
      ${topic.solved.map(example => `<section class="card lesson-example"><h3>${explain(example.prompt)}</h3><ol>${example.steps.map(step => `<li>${explain(step)}</li>`).join('')}</ol><div class="callout good"><strong>${explain(example.answer)}</strong></div></section>`).join('')}
      <details class="card study-disclosure"><summary>Comandos y filtros</summary>${list(topic.commands, explain)}</details>
      <section class="card"><h2>Errores habituales</h2>${list(topic.traps, explain)}</section>
      ${topic.complement?.length ? `<details class="card study-disclosure"><summary>Explicaciones complementarias y detalle técnico</summary>${list(topic.complement, explain)}</details>` : ''}
      <section class="card"><h2>Practica por escrito</h2><div class="rounded-list">${practice.map(item => `<a href="${path('practicos', item.id)}">${esc(item.type)} · ${esc(item.prompt.length > 105 ? `${item.prompt.slice(0, 104)}…` : item.prompt)}</a>`).join('')}</div></section>
      <section class="card"><h2>Resumen</h2><p>${explain(topic.summary)}</p></section>
      ${academicReference(topic.source)}
      <div class="actions">${button(progress.studied.includes(topic.id) ? '✓ Bloque leído' : 'Marcar como leído', 'studied', `data-id="${topic.id}" aria-pressed="${progress.studied.includes(topic.id)}"`)}
      ${next ? link('Siguiente bloque →', 'temario', next.id, 'ghost') : link('Repasar la chuleta', 'chuleta', '', 'ghost')}</div>
    </article>${dialog}`;
}

function training(page, progress, topic, mode = 'all') {
  if (quiz?.key !== `${topic}/${mode}`) quiz = null;
  if (quiz) return quizView(page, progress);
  page.innerHTML = title(label, 'Entrenamiento', 'Elige un bloque y practica con explicaciones, referencias y acceso al glosario.') + `
    <form class="card" data-e2-form="quiz" data-topic="${topic}" data-mode="${mode}"><h2>Preparar sesión</h2><div class="fields two">
      <div><label for="e2-quiz-topic">Bloque</label><select id="e2-quiz-topic" name="topic">${topicOptions(topic)}</select></div>
      <div><label for="e2-quiz-level">Dificultad</label><select id="e2-quiz-level" name="level"><option value="">Todas</option>${Object.entries(grades).map(([key, text]) => `<option value="${key}">${text}</option>`).join('')}</select></div>
      <div><label for="e2-quiz-mode">Preguntas</label><select id="e2-quiz-mode" name="mode">${[['all','Todas'],['new','Pendientes'],['wrong','Falladas'],['marked','Marcadas']].map(([key, text]) => `<option value="${key}" ${key === mode ? 'selected' : ''}>${text}</option>`).join('')}</select></div>
      <div><label for="e2-quiz-count">Preguntas por sesión</label><input id="e2-quiz-count" name="count" type="number" min="1" max="100" value="10" required></div>
      </div><button class="btn" type="submit">Empezar entrenamiento</button><p class="error" role="alert" id="e2-quiz-error"></p></form>`;
}

function quizView(page, progress) {
  const q = quiz.items[quiz.index];
  if (!q) {
    page.innerHTML = title(label, 'Sesión completada', `${quiz.correct} de ${quiz.items.length} respuestas correctas.`) + `<div class="actions">${button('Preparar otra sesión', 'reset-quiz', '', '')}${link('Preguntas falladas', 'falladas', '', 'secondary')}</div>`;
    return;
  }
  const marked = progress.bookmarks.includes(q.id);
  const concepts = (q.concepts ?? []).filter(term => terms.has(term.toLocaleLowerCase('es')));
  page.innerHTML = title(label, 'Entrenamiento', `${quiz.index + 1} de ${quiz.items.length} · ${topicName(q.topic)}`, button('Cambiar sesión', 'reset-quiz')) + `
    <form class="card question" data-e2-form="answer"><div class="question-meta"><span class="pill">${esc(grades[q.difficulty])}</span><span class="small muted">${q.id}</span></div>
    <h2 tabindex="-1">${annotated(q.prompt, q.topic)}</h2>
    ${concepts.length ? `<div class="lesson-nav">${concepts.map(term => termButton(term.toLocaleLowerCase('es'), term)).join('')}</div>` : ''}
    <div class="options" role="group" aria-label="Opciones">${q.options.map((option, index) => `<label class="option ${quiz.checked && index === q.answer ? 'correct' : ''} ${quiz.checked && index === quiz.selected && index !== q.answer ? 'wrong' : ''}">
      <input type="radio" name="option" value="${index}" ${quiz.selected === index ? 'checked' : ''} ${quiz.checked ? 'disabled' : ''} required>${esc(option)}
    </label>`).join('')}</div>
    ${quiz.checked ? correctQuestion(q, quiz.selected) : ''}<div class="actions">${quiz.checked ? button('Siguiente pregunta →', 'quiz-next', '', '') : '<button type="submit" class="btn">Corregir</button>'}
      ${button(marked ? 'Quitar marcador' : 'Marcar pregunta', 'bookmark', `aria-pressed="${marked}"`)}</div>
    </form>${dialog}`;
}

function practical(page, progress) {
  const filtered = exercises.filter(exercise => !exerciseTopic || exercise.topic === exerciseTopic);
  page.innerHTML = title(label, 'Ejercicios prácticos', 'Responde en el navegador o resuelve en una hoja con el modo Papel y boli.') + `
    <div class="actions e2-filters"><div><label for="e2-exercise-topic">Filtrar por bloque</label><select id="e2-exercise-topic" data-e2-change="exercise-topic">${topicOptions(exerciseTopic)}</select></div>
      <span class="small muted">${filtered.length} ejercicios disponibles</span></div>
    <div class="grid two">${filtered.map(exercise => `<a class="card link e2-exercise-card" href="${path('practicos', exercise.id)}">
      <div class="card-top"><span class="eyebrow">Práctica ${exercise.practice}</span>${progress.completed.includes(assessmentKey(exercise.id)) ? '<span class="pill">✓ Completado</span>' : ''}</div>
      <h3>${esc(exercise.type)}</h3><p>${esc(exercise.prompt)}</p><span class="small muted">${esc(topicName(exercise.topic))}</span></a>`).join('')}</div>`;
}

function exerciseView(page, exercise, progress) {
  const marked = progress.completed.includes(assessmentKey(exercise.id));
  const draft = exerciseDrafts.get(exercise.id);
  page.innerHTML = title(`Segundo examen · Práctica ${exercise.practice}`, exercise.type, topicName(exercise.topic), link('← Todos los ejercicios', 'practicos', '', 'secondary')) + `
    <div class="tabs" aria-label="Modo de resolución">${button('En el navegador', 'exercise-mode', `data-paper="no" aria-pressed="${!paper}"`, !paper ? '' : 'secondary')}
      ${button('Papel y boli', 'exercise-mode', `data-paper="yes" aria-pressed="${paper}"`, paper ? '' : 'secondary')}</div>
    <section class="card lesson e2-work"><h2>Enunciado</h2><p>${paragraphs(exercise.prompt)}</p>${scenario(exercise)}
      ${paper ? '' : `<form data-e2-form="exercise">
        ${exercise.fields.length ? fieldsFor(exercise, 'written', draft?.fields) : ''}
        ${exercise.rubric?.length || !exercise.fields.length ? `<label for="e2-open">Tu razonamiento</label><textarea id="e2-open" rows="6" placeholder="Escribe tu razonamiento. Compáralo después con los criterios.">${esc(draft?.notes)}</textarea>` : ''}
        ${exercise.hint ? `<details><summary>Ver pista</summary><p>${paragraphs(exercise.hint)}</p></details>` : ''}
        ${exercise.fields.length ? '<button class="btn" type="submit">Comprobar campos</button><div id="e2-field-checks" role="status"></div>' : ''}
      </form>`}
      <details class="e2-solution"><summary>Consultar solución</summary>${solution(exercise)}
        ${exercise.source ? `<p class="small muted">${esc(exercise.source)}</p>` : ''}
        ${button(marked ? '✓ Completado' : 'Marcar como completado', 'completed', `aria-pressed="${marked}"`)}</details>
    </section>`;
}

function cards(page, progress) {
  const { deck, index, topic, flipped } = cardState;
  const card = deck[index];
  page.innerHTML = title(label, 'Flashcards', 'Pulsa la tarjeta para girarla. Usa las flechas del teclado para avanzar y retroceder.') + `
    <section class="reduced"><div class="fields two"><div><label for="e2-card-topic">Filtrar por bloque</label><select id="e2-card-topic" data-e2-change="card-topic">${topicOptions(topic)}</select></div>
      <div class="actions">${button('Mezclar tarjetas', 'shuffle-cards')}</div></div>
      ${card ? `<button class="card-flash" type="button" data-e2="flip-card"><span class="eyebrow">${esc(topicName(card.topic))} · ${flipped ? 'Respuesta' : 'Pregunta'}</span>
        <span class="${flipped ? 'back' : 'front'}">${esc(flipped ? card.back : card.front)}</span></button>
        <div class="flash-controls">${button('← Anterior', 'previous-card')}<span class="small muted">${index + 1} / ${deck.length} · ${progress.reviewed.filter(id => deck.some(card => card.id === id)).length} repasadas</span>${button('Siguiente →', 'next-card', '', '')}</div>` : '<p>No hay tarjetas para este bloque.</p>'}
    </section>`;
}

function cheat(page) {
  page.innerHTML = title(label, 'Chuleta de repaso', 'Repasa conceptos, cálculos, campos y procedimientos antes del examen.', '<button class="btn secondary print-btn" type="button" data-action="print">Imprimir / guardar PDF</button>') + `
    <div class="grid two cheat-grid">${cheatSections.map(([heading, items]) => `<section class="card"><h2>${esc(heading)}</h2>${list(items)}</section>`).join('')}</div>`;
}

function statistics(page, progress, manageData) {
  const { answered, rate, failed } = progressCounts(progress);
  page.innerHTML = title(label, 'Estadísticas', 'Tu actividad de las prácticas 3 y 4 se guarda en este navegador.') + metrics([
    [answered,'Preguntas realizadas'],[questions.length - answered,'Pendientes'],[rate,'Acierto por intento'],[failed.length,'Preguntas falladas'],[progress.reviewed.length,'Flashcards repasadas'],[exercises.filter(exercise => progress.completed.includes(assessmentKey(exercise.id))).length,'Ejercicios completados'],[progress.exams.length,'Simulacros en historial'],[progress.studied.length,'Bloques leídos'],
  ]) + `<div class="grid two"><section class="card"><h2>Errores por bloque</h2><div class="rounded-list">${topics.map(topic => `<a href="${path('entrenamiento', topic.id)}">${esc(topic.title)} · ${failed.filter(question => question.topic === topic.id).length} pendientes de corregir</a>`).join('')}</div></section>
    <section class="card"><h2>Historial de simulacros completos</h2>${progress.exams.length ? `<div class="rounded-list">${progress.exams.map((result, index) => `<a href="${path('simulacro', String(index + 1))}">${esc(new Date(result.date).toLocaleString('es-ES'))} · ${result.score}% · ${result.items.length} actividades</a>`).join('')}</div>` : '<p>Todavía no has hecho ningún simulacro completo.</p>'}</section></div>
    <div class="section-title"><h2>Preparación específica</h2></div><section class="card"><p>${Object.keys(progress.specific.attempts).length} ejercicios practicados · ${progress.specific.exams.length} simulacros específicos</p>
    <div class="actions">${link('Ver progreso por tipo', 'preparacion', '', 'secondary')}${link('Ver historial específico', 'simulacro-especifico', '', 'secondary')}</div></section>
    <div class="section-title"><h2>Gestionar mis datos</h2></div>${manageData(2)}`;
}

function failed(page, progress) {
  const misses = progressCounts(progress).failed;
  page.innerHTML = title(label, 'Preguntas falladas', 'Estas preguntas se retiran de la lista cuando vuelves a responderlas correctamente.', misses.length ? link('Repetir mis fallos', 'entrenamiento', 'falladas') : '') + `
    <div class="card">${misses.length ? `<div class="rounded-list">${misses.map(question => `<a href="${path('entrenamiento', question.id)}"><strong>${esc(topicName(question.topic))}</strong> · ${esc(question.prompt)}</a>`).join('')}</div>` : '<p>No tienes preguntas falladas pendientes.</p>'}</div>`;
}

function glossaryView(page) {
  page.innerHTML = title(label, 'Glosario', 'Consulta las definiciones sin perder tu lugar en el temario o el entrenamiento.') + `
    <label for="e2-glossary-search">Buscar término o definición</label><input id="e2-glossary-search" type="search" placeholder="Buscar en el glosario">
    <dl class="grid two e2-glossary">${[...glossary].sort((a, b) => a.term.localeCompare(b.term, 'es')).map(({ term, definition }) => `<div class="card" data-definition><dt>${esc(term)}</dt><dd>${esc(definition)}</dd></div>`).join('')}</dl><p hidden id="e2-no-terms">No hay términos que coincidan.</p>`;
}

function sources(page, progress) {
  page.innerHTML = title(label, 'Cobertura del temario', 'Qué aprenderás en cada bloque, qué puedes practicar y cuántas preguntas tienes acertadas.', button('Consultar fuentes', 'show-sources')) + `
    <div class="grid two">${topics.map(topic => topicCard(topic, progress)).join('')}</div>
    <details class="card study-disclosure coverage-sources" data-academic-sources><summary>Consultar fuentes académicas</summary>
      <h2>Materiales analizados</h2>${list(courseSources.map(([name, value]) => `${name} · ${value}`))}
      <p>Los ejemplos, diagramas, enunciados y capturas didácticas son originales. Los PDF y presentaciones docentes permanecen privados.</p>
      <h2>Referencias por bloque</h2><dl class="academic-index">${topics.map(topic => `<div><dt>${esc(topic.title)}</dt><dd>${esc(topic.source)}</dd></div>`).join('')}</dl>
      <h2>Referencias técnicas</h2><div class="rounded-list">${technicalSources.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`).join('')}</div>
      <p>Consulta los conocimientos previos y las explicaciones complementarias de cada bloque. El profesor confirmó 45 minutos sin penalización por errores. El reparto de preguntas y puntos sigue abierto. La explicación original permanece privada.</p>
    </details>`;
}

function startQuiz(page, form, progress) {
  const settings = new FormData(form);
  const topic = settings.get('topic');
  const mode = settings.get('mode');
  const level = settings.get('level');
  const extras = { all: () => true, new: question => !progress.answers[assessmentKey(question.id)], wrong: question => progress.answers[assessmentKey(question.id)]?.lastCorrect === false, marked: question => progress.bookmarks.includes(question.id) };
  const filtered = questions.filter(question => (!topic || topic === question.topic) && (!level || level === question.difficulty) && extras[mode](question));
  if (!filtered.length) {
    page.querySelector('#e2-quiz-error').textContent = 'No hay preguntas para esta combinación. Cambia los filtros.';
    return;
  }
  quiz = { items: shuffle(filtered).slice(0, +settings.get('count')), selected: null, checked: false, index: 0, correct: 0, key: `${form.dataset.topic}/${form.dataset.mode}` };
  quizView(page, progress);
  page.querySelector('.question h2').focus();
}

export function secondSummary(progress) {
  return { topics: topics.length, questions: questions.length, exercises: exercises.length, flashcards: flashcards.length, labs: labCount, answered: progressCounts(progress).answered };
}

export function mountSecond(element, route, id, progress, save, manageData) {
  const page = document.createElement('div');
  page.className = 'e2-page';
  element.append(page);
  if (['preparacion', 'simulacro-especifico', 'chuleta-especifica', 'profesor'].includes(route)) {
    page.classList.add('specific-page');
    if (route === 'profesor') return showTeacherGuide(page, progress.specific);
    if (route === 'preparacion') return mountPreparation(page, id, progress.specific, () => save('specific'));
    if (route === 'simulacro-especifico') return mountSpecificMock(page, id);
    return showSpecificCheat(page);
  }
  const topic = topics.find(topic => topic.id === id);
  const exercise = exercises.find(exercise => exercise.id === id);
  const question = questions.find(question => question.id === id);
  const mode = id === 'falladas' ? 'wrong' : 'all';
  const format = id?.startsWith('formato-') ? specificByType.get(id.slice('formato-'.length)) : undefined;
  function show() {
    switch (route) {
      case 'temario': return topic ? lesson(page, topic, progress) : syllabus(page, progress);
      case 'entrenamiento': {
        if (format && quiz?.key !== id) quiz = { items: shuffle(relatedQuestions(format)), selected: null, checked: false, index: 0, correct: 0, key: id };
        if (question && quiz?.key !== question.id) quiz = { items: [question], selected: null, checked: false, index: 0, correct: 0, key: question.id };
        return question || format ? quizView(page, progress) : training(page, progress, topic?.id ?? '', mode);
      }
      case 'practicos': return exercise ? exerciseView(page, exercise, progress) : practical(page, progress);
      case 'simulacro': return mountMock(page, progress.exams[Number(id) - 1]);
      case 'labs': {
        page.innerHTML = title(label, 'Laboratorios', 'Cambia los parámetros, predice el resultado e inspecciona el tráfico paso a paso.');
        const labs = document.createElement('div');
        page.append(labs);
        return mountLabs(labs);
      }
      case 'flashcards': return cards(page, progress);
      case 'chuleta': return cheat(page);
      case 'estadisticas': return statistics(page, progress, manageData);
      case 'falladas': return failed(page, progress);
      case 'glosario': return glossaryView(page);
      case 'fuentes': return sources(page, progress);
      default: return overview(page, progress);
    }
  }
  show();

  page.addEventListener('click', event => {
    const control = event.target.closest('button[data-e2]');
    if (!control) return;
    const action = control.dataset.e2;
    if (action === 'term') return openTerm(control, page);
    if (action === 'lesson-examples') return page.querySelector('#lesson-examples').focus();
    if (action === 'show-sources') {
      const details = page.querySelector('[data-academic-sources]');
      details.open = true;
      return details.querySelector('summary').focus();
    }
    if (action === 'close-term') return page.querySelector('dialog').close();
    if (action === 'studied' || action === 'completed') {
      const id = action === 'studied' ? topic.id : assessmentKey(exercise.id);
      const ids = action === 'studied' ? progress.studied : progress.completed;
      if (!ids.includes(id)) ids.push(id);
      control.setAttribute('aria-pressed', 'true');
      control.textContent = action === 'studied' ? '✓ Bloque leído' : '✓ Completado';
      return save();
    }
    if (action === 'reset-quiz') {
      quiz = null;
      if (format) location.hash = path('preparacion', format.id);
      else if (question) location.hash = path('entrenamiento', question.topic);
      else show();
      return;
    }
    if (action === 'quiz-next' || action === 'bookmark') {
      if (action === 'quiz-next') {
        quiz.index++;
        quiz.checked = false;
        quiz.selected = null;
      } else {
        const id = quiz.items[quiz.index].id;
        quiz.selected = page.querySelector('input[name="option"]:checked')?.value ?? quiz.selected;
        if (quiz.selected !== null) quiz.selected = Number(quiz.selected);
        progress.bookmarks = progress.bookmarks.includes(id) ? progress.bookmarks.filter(value => value !== id) : [...progress.bookmarks, id];
        save();
      }
      show();
      page.querySelector(action === 'bookmark' ? '[data-e2="bookmark"]' : '.question h2')?.focus();
      return;
    }
    if (action === 'exercise-mode') {
      paper = control.dataset.paper === 'yes';
      show();
      page.querySelector('[data-e2="exercise-mode"][aria-pressed="true"]').focus();
      return;
    }
    if (['flip-card', 'next-card', 'previous-card', 'shuffle-cards'].includes(action)) {
      const { deck, index } = cardState;
      if (!deck.length) return;
      if (action === 'flip-card') {
        cardState.flipped = !cardState.flipped;
        if (cardState.flipped && !progress.reviewed.includes(deck[index].id)) {
          progress.reviewed.push(deck[index].id);
          save();
        }
      } else {
        const offset = action === 'next-card' ? 1 : -1;
        cardState.index = (index + deck.length + offset) % deck.length;
        cardState.flipped = false;
        if (action === 'shuffle-cards') { cardState.deck = shuffle(deck); cardState.index = 0; }
      }
      show();
      page.querySelector(`[data-e2="${action}"]`)?.focus();
    }
  });
  page.addEventListener('submit', event => {
    const form = event.target;
    if (!form.dataset.e2Form) return;
    event.preventDefault();
    if (form.dataset.e2Form === 'quiz') return startQuiz(page, form, progress);
    if (form.dataset.e2Form === 'answer' && !quiz.checked) {
      const selected = new FormData(form).get('option');
      if (selected === null) return;
      quiz.selected = +selected;
      const q = quiz.items[quiz.index];
      const correct = q.answer === quiz.selected;
      recordAnswer(progress, assessmentKey(q.id), correct);
      quiz.correct += Number(correct);
      quiz.checked = true;
      save();
      show();
      page.querySelector('.e2-response h3').focus();
    }
    if (form.dataset.e2Form === 'exercise') {
      const values = [...form.querySelectorAll('[data-field]')].map(field => field.value);
      const outcomes = checkFields(exercise, values);
      outcomes.forEach((result, index) => form.querySelector(`[data-field="${index}"]`).setAttribute('aria-invalid', String(!result.correct)));
      form.querySelector('#e2-field-checks').innerHTML = `<p>${outcomes.filter(field => field.correct).length} de ${outcomes.length} campos correctos.</p><ul>${outcomes.map(field => `<li><strong>${esc(field.label)}</strong> · ${field.correct ? 'Correcto.' : esc(field.given.trim() ? field.feedback : 'En blanco.')}</li>`).join('')}</ul>`;
    }
  });
  page.addEventListener('change', event => {
    if (event.target.dataset.e2Change === 'exercise-topic') {
      exerciseTopic = event.target.value;
      show();
      page.querySelector('#e2-exercise-topic').focus();
    }
    if (event.target.dataset.e2Change === 'card-topic') {
      const topic = event.target.value;
      cardState = { topic, deck: flashcards.filter(card => !topic || card.topic === topic), index: 0, flipped: false };
      show();
      page.querySelector('#e2-card-topic').focus();
    }
  });
  page.addEventListener('input', event => {
    if (exercise && event.target.closest('[data-e2-form="exercise"]')) {
      exerciseDrafts.set(exercise.id, {
        fields: [...page.querySelectorAll('[data-field]')].map(field => field.value),
        notes: page.querySelector('#e2-open')?.value ?? '',
      });
      return;
    }
    if (event.target.id !== 'e2-glossary-search') return;
    const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim();
    const search = normalize(event.target.value);
    const entries = [...page.querySelectorAll('[data-definition]')];
    entries.forEach(entry => { entry.hidden = !normalize(entry.textContent).includes(search); });
    page.querySelector('#e2-no-terms').hidden = entries.some(entry => !entry.hidden);
  });
  page.addEventListener('keydown', event => {
    if (route !== 'flashcards' || event.target.matches('input,textarea,select')) return;
    const action = { ArrowLeft: 'previous-card', ArrowRight: 'next-card' }[event.key];
    if (!action) return;
    event.preventDefault();
    page.querySelector(`[data-e2="${action}"]`)?.click();
  });
}
