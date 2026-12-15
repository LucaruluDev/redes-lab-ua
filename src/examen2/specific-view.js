import { guide } from './teacher-guide.js';
import { compareCriteria, academicReference, esc, fieldFeedback, fieldsFor, list, paragraphs, path, scenario, solution, title } from './components.js';
import { specificDefaults } from './config.js';
import { recordSpecific, specificCounts } from './specific-assessment.js';
import { relatedQuestions, specificBlocks, specificByType, specificExercises } from './specific-data.js';
import { guidanceNote } from './specific-mock.js';

const preparation = 'Preparación específica · P3 y P4';
const levels = { facil: 'Fácil', media: 'Media', dificil: 'Difícil' };
const levelOrder = Object.keys(levels);
const preparationPath = (id = '') => path('preparacion', id);
const byLevel = block => [...block.exercises].sort((a, b) =>
  Number(!!b.pool) - Number(!!a.pool) || levelOrder.indexOf(a.difficulty) - levelOrder.indexOf(b.difficulty));
const teacherLink = `<a class="btn secondary" href="${path('profesor')}">Lo que ha explicado el profesor</a>`;
function composition(items) {
  const tests = items.filter(item => item.choices).length;
  return `${items.length - tests} ejercicios escritos${tests ? ' · ' + tests + ' preguntas tipo test' : ''}`;
}
const drafts = new Map();
let paper = false;

function progressText(block, progress) {
  const { solved, pending, total } = specificCounts(block, progress);
  return `${solved}/${total} resueltos${pending ? ` · ${pending} por corregir` : ''}`;
}

function progressBar(block, progress) {
  const { solved, total } = specificCounts(block, progress);
  const ratio = Math.round(solved * 100 / total);
  return `<div class="progress" role="meter" aria-label="Ejercicios resueltos" aria-valuenow="${solved}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${ratio}%"></i></div>`;
}

function showOverview(root, progress) {
  const priorities = new Set(specificDefaults().types.filter(type => type.count > 0 && type.priority === 'alta').map(type => type.id));
  root.innerHTML = title('Segundo examen', preparation, `${composition([...specificExercises.values()])}. Practica los casos de clase y consulta las soluciones paso a paso.`) + guidanceNote() + `
    <div class="actions specific-toolbar">${teacherLink}<a class="btn" href="${path('simulacro-especifico')}">Simulacro específico del examen</a><a class="btn secondary" href="${path('chuleta-especifica')}">Chuleta específica</a></div>
    <div class="grid two">${specificBlocks.map((block, index) => `<a class="card link specific-format" href="${preparationPath(block.id)}">
      <div class="card-top"><span class="eyebrow">Tipo ${index + 1}</span>${priorities.has(block.id) ? '<span class="pill">Refuerzo prioritario</span>' : ''}</div>
      <h2>${esc(block.title)}</h2><p>${esc(block.description)}</p><p class="topic-counts">${composition(block.exercises)}</p>${progressBar(block, progress)}
      <div class="topic-card-foot"><span>${esc(progressText(block, progress))}</span><strong>Ver teoría y práctica →</strong></div></a>`).join('')}</div>`;
}

function showBlock(root, block, progress) {
  const index = specificBlocks.indexOf(block) + 1;
  const selectedQuestions = relatedQuestions(block);
  const ordered = byLevel(block);
  root.innerHTML = title(`${preparation} · Tipo ${index}`, block.title, block.description,
    `<div class="actions"><button class="btn" type="button" data-jump-exercises>Ir a los ${ordered.length} ejercicios</button><a class="btn secondary" href="${preparationPath()}">Ver los formatos</a></div>`) + `
    <article class="lesson guided-lesson">
      <section class="card lesson-start"><h2>Conceptos que necesitas</h2>${list(block.concepts)}${teacherLink}</section>
      ${block.sections.map(section => `<section class="card"><h2>${esc(section.title)}</h2><p>${paragraphs(section.body)}</p></section>`).join('')}
      <section class="card"><h2>Cómo resolverlo</h2><ol>${block.procedure.map(step => `<li>${paragraphs(step)}</li>`).join('')}</ol></section>
      <section class="card lesson-example"><h2>Ejemplo resuelto</h2><p>${paragraphs(block.example.prompt)}</p>${scenario(block.example)}
        <ol>${block.example.steps.map(step => `<li>${paragraphs(step)}</li>`).join('')}</ol><p class="callout good">${paragraphs(block.example.answer)}</p></section>
      <section class="card"><h2>Errores habituales</h2>${list(block.traps)}</section>
      <section class="card" id="specific-exercises" tabindex="-1"><h2>Practicar este bloque</h2><p>${esc(progressText(block, progress))}</p>${progressBar(block, progress)}
        <ul class="specific-exercise-list">${ordered.map(exercise => {
          const outcome = progress.attempts[exercise.id];
          return `<li><a href="${preparationPath(exercise.id)}">${esc(exercise.title)}</a>${exercise.pool ? `<span class="pill">${exercise.choices ? 'Test' : 'Variante'}</span>` : ''}<span class="pill">${esc(levels[exercise.difficulty])}</span>${outcome ? `<span class="small ${outcome.correct === outcome.total ? 'specific-ok' : 'specific-error'}">${outcome.correct}/${outcome.total} campos</span>` : ''}</li>`;
        }).join('')}</ul></section>
      ${selectedQuestions.length ? `<section class="card"><h2>Preguntas tipo test relacionadas</h2><p>${selectedQuestions.length} preguntas del banco P3–P4.</p>
        <a class="btn secondary" href="${path('entrenamiento', `formato-${block.id}`)}">Practicar estas preguntas</a></section>` : ''}
      ${academicReference(block.source)}</article>`;
  root.querySelector('[data-jump-exercises]').addEventListener('click', () => root.querySelector('#specific-exercises').focus());
}

function exerciseView(root, exercise, progress, save) {
  const draft = drafts.get(exercise.id) ?? [];
  const block = specificByType.get(exercise.formatId);
  const ordered = byLevel(block);
  const next = ordered[ordered.indexOf(exercise) + 1];
  function show() {
    const outcome = progress.attempts[exercise.id];
    root.innerHTML = title(block.title, exercise.title, `${levels[exercise.difficulty]}${outcome ? ` · Último intento ${outcome.correct}/${outcome.total} campos` : ''}`,
      `<a class="btn secondary" href="${preparationPath(block.id)}">Volver al formato</a>`) + `
      <div class="tabs" aria-label="Modo de resolución"><button class="btn ${paper ? 'secondary' : ''}" type="button" data-specific-mode="screen" aria-pressed="${!paper}">En el navegador</button>
        <button class="btn ${paper ? '' : 'secondary'}" type="button" data-specific-mode="paper" aria-pressed="${paper}">Papel y boli</button></div>
      <section class="card e2-work"><h2>Enunciado</h2><p>${paragraphs(exercise.prompt)}</p>${scenario(exercise)}
        ${paper ? fieldsFor(exercise, exercise.id, [], false, true) : `<form data-specific-practice>
          ${fieldsFor(exercise, exercise.id, draft)}${exercise.hint ? `<details><summary>Ver pista</summary><p>${paragraphs(exercise.hint)}</p></details>` : ''}
          <button type="submit" class="btn">${exercise.choices ? 'Comprobar respuesta' : 'Comprobar campos'}</button><div id="specific-practice-result" class="output"></div></form>`}
        <details class="e2-solution"><summary>Consultar solución</summary>${solution(exercise)}</details>${academicReference(exercise.source)}
      </section>${next ? `<div class="actions specific-toolbar"><a class="btn secondary" href="${preparationPath(next.id)}">Siguiente ejercicio</a>${teacherLink}</div>` : ''}`;
  }
  show();
  root.addEventListener('click', event => {
    const change = event.target.closest('[data-specific-mode]');
    if (!change) return;
    paper = change.dataset.specificMode === 'paper';
    show();
    root.querySelector('[data-specific-mode][aria-pressed="true"]').focus();
  });
  root.addEventListener('input', event => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    draft[Number(field.dataset.field)] = event.target.value;
    drafts.set(exercise.id, draft);
  });
  root.addEventListener('submit', event => {
    if (!event.target.hasAttribute('data-specific-practice')) return;
    event.preventDefault();
    const inputs = [...event.target.querySelectorAll('[data-field]')];
    const provided = [];
    inputs.forEach(input => { provided[Number(input.dataset.field)] = input.matches('fieldset') ? input.querySelector(':checked')?.value : input.value; });
    const checks = recordSpecific(progress, exercise, provided);
    const outcome = progress.attempts[exercise.id];
    if (outcome) {
      save();
      root.querySelector('.page-head p').textContent = `${levels[exercise.difficulty]} · Último intento ${outcome.correct}/${outcome.total} campos`;
    }
    for (const input of inputs) input.setAttribute('aria-invalid', String(!checks[Number(input.dataset.field)].correct));
    const output = root.querySelector('#specific-practice-result');
    output.innerHTML = `<p role="status">${exercise.choices ? (checks[0].correct ? 'Respuesta correcta.' : 'Revisa la respuesta.') : checks.filter(field => field.correct).length + '/' + checks.length + ' campos correctos.'}</p>${fieldFeedback(checks)}${compareCriteria(exercise.notes)}`;
  });
}

export function mountPreparation(root, id, progress, save) {
  const block = specificByType.get(id);
  const exercise = specificExercises.get(id);
  if (block) showBlock(root, block, progress);
  else if (exercise) exerciseView(root, exercise, progress, save);
  else showOverview(root, progress);
}

export function showSpecificCheat(root) {
  root.innerHTML = title(preparation, 'Chuleta específica', 'Fórmulas, ejemplos y errores frecuentes de las prácticas 3 y 4.',
    `<a class="btn secondary" href="${path('chuleta')}">Chuleta completa</a>`) + `
    <section class="card lesson-example"><h2>Los números de clase</h2>
      ${list(['MTU 1500 y 1000 → anuncios 1460 y 960. Con PMTU 500, los 600 B se envían en 460 + 140. Con MTU 2500, los 2500 B se reparten en 2460 + 40.',
        'UDP con 1500 B y MTU 1500 → Length 1508, totales IP 1500 y 48, MF 1 y 0. Para 3000 B de datos con esa MTU, los inicios son 0, 1480, 2960 B → campos 0, 185, 370.',
        'PSH con SEQ 1000 y 2000 B en orden → ACK 3000. En un SYN/ACK sin datos, SEQ de respuesta = ACK observado y SYN anterior = ACK − 1. La otra ventana no se deduce.',
        'Sin MAC ni respuesta ARP en la misma LAN no sale el SYN. Con una puerta alcanzable hacia otra red sí puede salir. TCP rechaza la apertura a broadcast. UDP permite difusión sin garantizar respuesta.',
        'TCP distingue ambos extremos. Un puerto local puede repetirse con otro destino si el sistema lo permite. DHCP inicial usa 0.0.0.0 como origen sin configurar.',
        'En P4S2, red directa → IP propia. Red remota → IP del vecino inmediato. La interfaz de salida es la propia.'])}
      ${teacherLink}</section>
    <div class="grid two cheat-grid">${specificBlocks.map(block => `<section class="card"><h2>${esc(block.title)}</h2>${list(block.cheat)}<a href="${preparationPath(block.id)}">Ver procedimiento →</a></section>`).join('')}</div>`;
}
export function showTeacherGuide(root, progress) {
  root.innerHTML = title(preparation, 'Lo que ha explicado el profesor',
    'Abre un tema, sigue el ejemplo y resuelve una variante. Las capturas son recreaciones y los datos que faltaban se han elegido para practicar.',
    `<a class="btn secondary" href="${preparationPath()}">Ver toda la preparación</a>`) + guidanceNote() + `
    <div class="lesson guided-lesson teacher-guide">${guide.map((unit, i) => `
      <details class="card study-disclosure">
        <summary>${i + 1}. ${esc(unit.title)}</summary>
        <p>${esc(unit.intro)}</p><p class="callout">${esc(unit.formula)}</p>
        <h3>Ejemplos resueltos</h3>${list(unit.examples)}
        ${compareCriteria(unit.notes)}
        <h3>Practica con variantes</h3>
        <ul class="specific-exercise-list">${unit.ids.map(short => {
          const item = specificExercises.get('E2-S' + short);
          const outcome = progress.attempts[item.id];
          return `<li><a href="${preparationPath(item.id)}">${esc(item.title)}</a>${outcome ? `<span class="pill">${outcome.correct}/${outcome.total} aciertos</span>` : ''}</li>`;
        }).join('')}</ul>
      </details>`).join('')}</div>
    <div class="actions specific-toolbar"><a class="btn" href="${path('simulacro-especifico')}">Ir al simulacro específico</a>
      <a class="btn secondary" href="${path('chuleta-especifica')}">Chuleta específica</a></div>`;
}
