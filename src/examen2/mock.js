import { remainingSeconds } from '../progress.js';
import { assessmentRevision } from '../revisions.js';
import { exam2Config, examDefaults, provisionalNotice } from './config.js';
import { topics, questions, exercises, topicName } from './data.js';
import { createExam, finishResult, gradeItem } from './assessment.js';
import { correctQuestion, esc, fieldsFor, list, paragraphs, path, scenario, solution, title } from './components.js';
import { previousActivities } from './previous-assessment.js';

const sessionKey = 'redes-exam2-session';
const bank = new Map([...questions, ...exercises].map(item => [item.id, item]));
const newDate = value => new Date(value).toLocaleString('es-ES');
const formatPoints = value => Number(value.toFixed(2)).toLocaleString('es-ES');
let active = restore();
let result = null;
let root;
let saveResult;

function itemForAttempt(id, revision = 1) {
  const item = bank.get(id);
  const previous = revision === 1 && previousActivities[id];
  if (!item || !previous) return item;
  const { answers, ...content } = previous;
  const fields = answers && item.fields.map((field, index) => ({ label: field.label, answers: answers[index] }));
  return { ...item, ...content, revision, ...(fields ? { fields } : {}) };
}

function restore() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(sessionKey));
    const items = stored.ids.map(id => itemForAttempt(id, stored.revisions?.[id]));
    if (!items.length || items.length > 100 || items.some(item => !item) || !Number.isFinite(stored.deadline) ||
        !stored.answers || !Array.isArray(stored.checked) || !stored.settings ||
        !['testWeight', 'writtenWeight', 'wrongPenalty'].every(key => Number.isFinite(stored.settings[key]))) return null;
    return { ...stored, items };
  } catch { return null; }
}

function persist() {
  try {
    if (!active) sessionStorage.removeItem(sessionKey);
    else {
      const { items, ...session } = active;
      const ids = items.map(item => item.id);
      sessionStorage.setItem(sessionKey, JSON.stringify({ ...session, ids,
        revisions: Object.fromEntries(items.map(item => [item.id, item.revision ?? assessmentRevision(item.id)])) }));
    }
  } catch { /* The active attempt remains usable in this tab. */ }
}

export function connectMock(onResult) {
  saveResult = onResult;
}

export function examNotice() {
  const { official } = exam2Config;
  if (official.status !== 'confirmed') return `<div class="callout warning" role="note">${esc(provisionalNotice)}</div>`;
  return `<div class="callout" role="note"><strong>Formato oficial confirmado</strong>
    ${official.date ? `<p>Fecha del examen: ${esc(official.date)}</p>` : ''}
    ${official.exerciseTypes.length ? `<p>Tipos de ejercicios: ${esc(official.exerciseTypes.join(', '))}</p>` : ''}
    ${official.teacherNotes.length ? list(official.teacherNotes) : ''}
    ${official.sources.length ? `<p class="small">${esc(official.sources.join(' · '))}</p>` : ''}</div>`;
}

const input = (name, label, value, min, max, step = 1) => `<div><label for="mock-${name}">${esc(label)}</label><input id="mock-${name}" name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></div>`;
const select = (name, label, value, entries) => `<div><label for="mock-${name}">${esc(label)}</label><select id="mock-${name}" name="${name}">${entries.map(([key, text]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;

function settingsView() {
  const defaults = examDefaults();
  const priorities = exam2Config.official.priorityTopics;
  root.innerHTML = title('Segundo examen · Prácticas 3 y 4', 'Simulacro completo del temario P3–P4', 'Combina preguntas y ejercicios escritos de todo el temario, incluido iPerf.', `<a class="btn secondary" href="${path('simulacro-especifico')}">Simulacro específico</a>`) + examNotice() + `
    <form class="card" data-mock="configure">
      <h2>Configurar un intento</h2>
      <div class="fields">
        ${input('minutes', 'Duración (minutos)', defaults.minutes, 1, 180)}
        ${input('count', 'Total de preguntas y ejercicios', defaults.count, 1, 100)}
        ${input('writtenPercent', 'Ejercicios escritos (%)', defaults.writtenPercent, 0, 100)}
        ${select('difficulty', 'Dificultad', defaults.difficulty, [['all','Todas'],['facil','Fácil'],['media','Media'],['dificil','Difícil']])}
        ${select('distribution', 'Distribución por bloques', defaults.distribution, [['balanced','Equilibrada'],['proportional','Proporcional al banco'],['custom','Pesos personalizados']])}
        ${select('correction', 'Mostrar corrección', defaults.correction, [['end','Al finalizar'],['immediate','Tras corregir cada respuesta']])}
        ${input('testWeight', 'Puntos por pregunta de test', defaults.testWeight, 0.1, 100, 'any')}
        ${input('writtenWeight', 'Puntos por ejercicio escrito', defaults.writtenWeight, 0.1, 100, 'any')}
        ${input('wrongPenalty', 'Puntos de penalización por fallo', defaults.wrongPenalty, 0, 100, 'any')}
      </div>
      <fieldset id="mock-weights" ${defaults.distribution !== 'custom' ? 'hidden' : ''}>
        <legend>Peso relativo de cada bloque (0 excluye el bloque)</legend>
        <div class="fields two">${topics.map(topic => input(topic.id, topic.title, priorities.includes(topic.id) ? 2 : 1, 0, 10)).join('')}</div>
      </fieldset>
      <p class="small muted">Un ejercicio escrito reparte su puntuación y penalización entre sus campos. Las respuestas en blanco puntúan cero.</p>
      <p class="small" id="mock-preview" aria-live="polite"></p>
      <p class="error" id="mock-error" role="alert"></p>
      <button class="btn" type="submit">Empezar simulacro</button>
    </form>`;
  preview();
}

function settingsFrom(form) {
  const data = new FormData(form);
  return {
    minutes: +data.get('minutes'), count: +data.get('count'), writtenPercent: +data.get('writtenPercent'),
    difficulty: data.get('difficulty'), distribution: data.get('distribution'), correction: data.get('correction'),
    testWeight: +data.get('testWeight'), writtenWeight: +data.get('writtenWeight'), wrongPenalty: +data.get('wrongPenalty'),
    weights: Object.fromEntries(topics.map(topic => [topic.id, +data.get(topic.id)])),
  };
}

function preview() {
  const { count, writtenPercent, distribution } = settingsFrom(root.querySelector('[data-mock="configure"]'));
  const written = Math.round(count * writtenPercent / 100);
  root.querySelector('#mock-preview').textContent = `Combinación solicitada: ${count - written} de test y ${written} escritos.`;
  root.querySelector('#mock-weights').hidden = distribution !== 'custom';
}

function options(item, answer, checked) {
  return `<div class="options" role="group" aria-label="Opciones">${item.options.map((option, index) => `<label class="option ${checked && index === item.answer ? 'correct' : ''} ${checked && index === answer && index !== item.answer ? 'wrong' : ''}">
    <input type="radio" name="${item.id}" data-option value="${index}" ${index === answer ? 'checked' : ''} ${checked ? 'disabled' : ''}>${esc(option)}
  </label>`).join('')}</div>`;
}

function attemptView() {
  root.innerHTML = title('Segundo examen · Prácticas 3 y 4', 'Simulacro en curso', 'Puedes cambiar de sección y volver a este intento en la misma pestaña.') + examNotice() + `
    <div class="exam-top"><div><div id="e2-timer" class="timer" aria-label="Tiempo restante"></div><span class="small muted" id="e2-answer-count"></span></div>
    <button class="btn" type="button" data-mock="finish">Entregar simulacro</button></div>
    ${active.items.some(item => item.revision === 1) ? '<p class="callout" role="note">Este intento conserva los criterios con que se inició. Después de entregar podrás consultar las actividades actualizadas.</p>' : ''}
    ${active.items.map((item, index) => {
      const answer = active.answers[item.id];
      const checked = active.checked.includes(item.id);
      return `<article class="card exam-item" data-item="${item.id}">
        <div class="eyebrow">${index + 1} / ${active.items.length} · ${esc(topicName(item.topic))} · ${item.fields ? 'Escrito' : 'Test'}</div>
        <h3>${paragraphs(item.prompt)}</h3>
        ${item.fields ? `${scenario(item)}${fieldsFor(item, item.id, answer, checked)}` : options(item, answer, checked)}
        ${active.settings.correction === 'immediate' && !checked ? '<button class="btn secondary" type="button" data-mock="check">Corregir respuesta</button>' : ''}
        ${checked ? itemFeedback(item, gradeItem(item, answer, active.settings), false) : ''}
        <p class="small error" role="status" data-mock-feedback></p>
      </article>`;
    }).join('')}`;
  updateClock();
}

function itemFeedback(item, entry, studyLink = true) {
  if ((entry.revision ?? 1) !== assessmentRevision(item.id)) return `<p class="small">${entry.correct} de ${entry.total} respuestas correctas según los criterios del intento.</p><a href="${item.fields ? path('practicos', item.id) : path('entrenamiento', item.id)}">Consultar actividad actualizada</a>`;
  if (!item.fields) return correctQuestion(item, entry.given, studyLink);
  return `<p class="small">${entry.correct} de ${entry.total} campos correctos.</p>${solution(item)}`;
}

function resultView(result) {
  const counters = new Map();
  for (const item of result.items) {
    const current = counters.get(item.topic) ?? { points: 0, max: 0 };
    current.points += item.points;
    current.max += item.max;
    counters.set(item.topic, current);
  }
  root.innerHTML = title('Segundo examen · Prácticas 3 y 4', 'Resultado del simulacro', newDate(result.date)) + examNotice() + `
    <section class="card result-center"><div class="score">${result.score}%</div>
      <p>${result.expired ? 'Entregado al agotarse el tiempo.' : 'Intento entregado.'} Resultado de entrenamiento.</p>
      <p>${result.items.reduce((sum, item) => sum + item.correct, 0)} aciertos · ${result.items.reduce((sum, item) => sum + item.total - item.correct - blankCount(item), 0)} fallos · ${result.items.reduce((sum, item) => sum + blankCount(item), 0)} en blanco.</p>
      <p class="small muted">Cada pregunta de test y cada campo escrito cuentan como una respuesta en este recuento.</p>
      <div class="actions">${active ? `<a class="btn" href="${path('simulacro')}">Volver a mi intento</a>` : '<button class="btn" type="button" data-mock="new">Nuevo simulacro</button>'}<a class="btn secondary" href="${path('estadisticas')}">Ver historial</a></div>
    </section>
    <div class="section-title"><h2>Puntuación por bloque</h2></div><div class="card"><ul>${[...counters].map(([id, value]) => `<li>${esc(topicName(id))} · ${formatPoints(value.points)} / ${formatPoints(value.max)}</li>`).join('')}</ul></div>
    <div class="section-title"><h2>Revisión de respuestas</h2></div>
    ${result.items.map((entry, index) => {
      const item = bank.get(entry.id);
      const given = entry.given;
      const previousRevision = (entry.revision ?? 1) !== assessmentRevision(entry.id);
      if (item && previousRevision) return `<details class="card e2-review"><summary>${index + 1}. ${esc(topicName(entry.topic))} · ${formatPoints(entry.points)} / ${formatPoints(entry.max)} puntos</summary>
        <h3>${paragraphs(item.prompt)}</h3><p>Actividad corregida con los criterios vigentes en la fecha del intento. Se conserva la puntuación histórica.</p>
        <p>Respuesta registrada: ${esc(Array.isArray(given) ? given.map(value => value || 'En blanco').join(' · ') : (given === null ? 'En blanco' : `Opción ${given + 1}`))}</p>
        <a href="${item.fields ? path('practicos', item.id) : path('entrenamiento', item.id)}">Consultar actividad actualizada</a></details>`;
      const answer = item?.fields ? `<ul>${item.fields.map((field, position) => `<li>${esc(field.label)} · ${esc(given[position] || 'En blanco')}</li>`).join('')}</ul>`
        : `<p>Tu respuesta: ${esc(item?.options[given] ?? 'En blanco')}</p>`;
      return `<details class="card e2-review"><summary>${index + 1}. ${esc(topicName(entry.topic))} · ${formatPoints(entry.points)} / ${formatPoints(entry.max)} puntos</summary>
        ${item ? `<h3>${paragraphs(item.prompt)}</h3>${item.fields ? scenario(item) : ''}${answer}${itemFeedback(item, entry)}` : '<p>La actividad se retiró del banco. Su puntuación se conserva en el historial.</p>'}
      </details>`;
    }).join('')}`;
}

function answered(value) {
  return Array.isArray(value) ? value.some(entry => String(entry ?? '').trim()) : Number.isInteger(value);
}

function blankCount(item) {
  return Array.isArray(item.given) ? item.given.filter(value => !value.trim()).length : Number(item.given === null);
}

function updateClock(seconds = remainingSeconds(active.deadline)) {
  const clock = root?.isConnected && root.querySelector('#e2-timer');
  if (!clock) return;
  clock.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  root.querySelector('#e2-answer-count').textContent = `${Object.values(active.answers).filter(answered).length}/${active.items.length} respondidas`;
}

function deliver(expired = false) {
  if (!active) return;
  result = finishResult(active.items, active.answers, active.settings, expired);
  saveResult(result);
  active = null;
  persist();
  if (root?.isConnected && root.querySelector('#e2-timer')) {
    resultView(result);
    root.querySelector('h1').tabIndex = -1;
    root.querySelector('h1').focus();
  }
}

export function tickMock() {
  if (!active) return;
  const seconds = remainingSeconds(active.deadline);
  if (seconds === 0) deliver(true);
  else updateClock(seconds);
}

export function mountMock(element, past) {
  root = element;
  if (past) resultView(past);
  else if (active) attemptView();
  else if (result) resultView(result);
  else settingsView();

  element.addEventListener('submit', event => {
    if (event.target.dataset.mock !== 'configure') return;
    event.preventDefault();
    try {
      const settings = settingsFrom(event.target);
      const items = createExam(questions, exercises, settings);
      active = { items, settings, deadline: Date.now() + settings.minutes * 60000, checked: [], answers: {} };
      result = null;
      persist();
      attemptView();
      root.querySelector('[data-mock="finish"]').focus();
    } catch (error) { root.querySelector('#mock-error').textContent = error.message; }
  });
  element.addEventListener('input', event => {
    const target = event.target;
    if (target.closest('[data-mock="configure"]')) return preview();
    if (!active || !(target.hasAttribute('data-option') || target.hasAttribute('data-field'))) return;
    const id = target.closest('[data-item]').dataset.item;
    if (active.checked.includes(id)) return;
    if (target.hasAttribute('data-option')) active.answers[id] = +target.value;
    else {
      active.answers[id] ??= [];
      active.answers[id][+target.dataset.field] = target.value;
    }
    persist();
    updateClock();
  });
  element.addEventListener('click', event => {
    const action = event.target.closest('button[data-mock]');
    if (!action) return;
    if (action.dataset.mock === 'new') {
      result = null;
      if (location.hash !== path('simulacro')) location.hash = path('simulacro');
      else settingsView();
    }
    if (action.dataset.mock === 'finish' && confirm('¿Entregar y corregir este simulacro?')) deliver();
    if (action.dataset.mock === 'check' && active) {
      const article = action.closest('[data-item]');
      const id = article.dataset.item;
      if (!answered(active.answers[id])) {
        article.querySelector('[data-mock-feedback]').textContent = 'Responde al menos un campo antes de corregir.';
        return;
      }
      active.checked.push(id);
      persist();
      const item = active.items.find(item => item.id === id);
      if (item.fields) article.querySelectorAll('input').forEach(input => { input.disabled = true; });
      else article.querySelector('.options').outerHTML = options(item, active.answers[id], true);
      article.querySelector('[data-mock-feedback]').remove();
      action.insertAdjacentHTML('beforebegin', itemFeedback(item, gradeItem(item, active.answers[id], active.settings), false));
      action.remove();
      article.tabIndex = -1;
      article.focus();
    }
  });
}
