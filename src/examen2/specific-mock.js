import { remainingSeconds } from '../progress.js';
import { checkFields } from './assessment.js';
import { exam2Config, specificDefaults } from './config.js';
import { examNotice } from './mock.js';
import { compareCriteria, esc, fieldFeedback, fieldsFor, paragraphs, path, scenario, title } from './components.js';
import { failedSlots, gradeSpecific, maxSpecificItems, recordSpecific, selectSpecific } from './specific-assessment.js';
import { specificByType, specificExercises, specificTitle } from './specific-data.js';

const sessionKey = 'redes-exam2-specific-session';
const heading = 'Simulacro específico del examen';
const label = 'Segundo examen · Preparación específica';
const points = value => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(value);
const minutesLimit = minutes => Number.isInteger(minutes) && minutes >= 1 && minutes <= 180;
const route = (id = '') => path('simulacro-especifico', id);
let active = readSession();
let root;
let currentResultId;
let repository;

export function guidanceNote() {
  if (exam2Config.official.status === 'confirmed') return examNotice();
  return `<p class="specific-guidance" role="note">${esc(exam2Config.guidance.notice)}</p>`;
}

function readSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(sessionKey));
    if (!stored || typeof stored.id !== 'string' || !/^[\da-f-]{36}$/i.test(stored.id) ||
        !Number.isFinite(stored.deadline) || !['screen', 'paper'].includes(stored.mode) ||
        !['attempt', 'transcribe'].includes(stored.phase) || !Array.isArray(stored.slots) || !stored.slots.length || stored.slots.length > maxSpecificItems ||
        !stored.answers || typeof stored.answers !== 'object') return null;
    const ids = new Set();
    for (const { id, weight } of stored.slots) {
      const item = specificExercises.get(id);
      if (!item || ids.has(id) || !Number.isFinite(weight) || weight < 0.1 || weight > 100) return null;
      ids.add(id);
      const answers = stored.answers[id];
      if (answers !== undefined && (!Array.isArray(answers) || answers.length > item.fields.length || !answers.every(value => value === null || typeof value === 'string' && value.length <= 500))) return null;
    }
    return stored;
  } catch { return null; }
}

function persist() {
  try {
    if (!active) sessionStorage.removeItem(sessionKey);
    else sessionStorage.setItem(sessionKey, JSON.stringify(active));
  } catch { /* The open tab can still finish the attempt. */ }
}

export function connectSpecific(getProgress, save) {
  repository = { getProgress, save };
}

function settingsView() {
  const { minutes, types } = specificDefaults();
  const composition = types.filter(type => type.count > 0);
  const total = composition.reduce((sum, type) => sum + type.count, 0);
  const tests = composition.filter(type => type.pool === 'test').reduce((n, type) => n + type.count, 0);
  const history = repository.getProgress().exams;
  root.innerHTML = title(label, heading, 'Resuelve los formatos priorizados con tiempo limitado y consulta la corrección al finalizar.') + guidanceNote() + `
    <div class="grid two specific-setup"><form class="card" data-specific-mock="configure"><h2>Preparar intento</h2>
      <p>${tests} preguntas tipo test y ${total - tests} ejercicios. Cada acierto suma. En los ejercicios, los puntos se reparten por igual entre los campos.</p>
      <div class="fields two"><div><label for="specific-duration">Minutos de práctica (examen real de 45 min)</label>
        <input id="specific-duration" name="minutes" type="number" min="1" max="180" value="${esc(minutes)}" required></div></div>
      <label class="check-label"><input type="checkbox" name="paper"> Resolver en papel y transcribir al entregar</label>
      <p class="small muted">Durante el intento tienes el enunciado, los datos y las casillas. La corrección y las ayudas quedan para después.</p>
      <div class="actions"><button class="btn" type="submit">Empezar simulacro específico</button>
      <a class="btn secondary" href="${path('simulacro')}">Simulacro completo del temario P3–P4</a></div>
      <p id="specific-mock-error" class="error" role="alert"></p></form>
    <section class="card"><h2>Composición de entrenamiento</h2><ul class="specific-composition">${composition.map(type => `<li><span>${esc(type.label ?? specificTitle(type.id))}</span><strong>${type.count} · ${points(type.weight)} pt${type.weight === 1 ? '' : 's'} c/u</strong></li>`).join('')}</ul></section></div>
    ${history.length ? `<section class="card specific-history"><h2>Historial de simulacros específicos</h2><div class="rounded-list">${history.map(result => `<a href="${route(result.id)}">${esc(new Date(result.date).toLocaleString('es-ES'))} · ${result.score}% · ${result.items.length} ejercicios${result.retry ? ' · Repetición' : ''}</a>`).join('')}</div></section>` : ''}`;
}

function attemptView() {
  const transcribing = active.phase === 'transcribe';
  const paper = active.mode === 'paper' && !transcribing;
  const description = transcribing ? 'Copia lo que escribiste en la hoja. Puedes dejar casillas en blanco y consultar la corrección al terminar.'
    : paper ? 'Resuelve los enunciados en papel. Al entregar podrás transcribir tus respuestas para corregirlas.'
      : 'Guarda tus respuestas mientras el reloj está en marcha. Podrás corregirlas al entregar.';
  root.innerHTML = title(label, transcribing ? 'Transcribir respuestas del simulacro' : heading, description) + `
    <form data-specific-mock="deliver">
      <div class="exam-top">${transcribing ? '<strong>Tiempo finalizado · Entrega en papel</strong>' : '<div><div class="timer" id="specific-clock" aria-label="Tiempo restante"></div><span class="small muted" id="specific-answered"></span></div>'}
        <button class="btn" type="submit">${transcribing ? 'Corregir respuestas' : 'Entregar simulacro'}</button></div>
      ${active.slots.map(({ id, weight }, index) => {
        const exercise = specificExercises.get(id);
        return `<article class="card exam-item" data-specific-item="${id}"><div class="eyebrow">${index + 1} de ${active.slots.length} · ${esc(specificTitle(exercise.formatId))} · ${points(weight)} ${weight === 1 ? 'punto' : 'puntos'}</div>
          <h2>${esc(exercise.title)}</h2><p>${paragraphs(exercise.prompt)}</p>${scenario(exercise)}${fieldsFor(exercise, id, active.answers[id], false, paper)}</article>`;
      }).join('')}
    </form>`;
  if (!transcribing) updateClock();
}

function resultView(result) {
  const groups = new Map();
  for (const item of result.items) {
    const group = groups.get(item.format) ?? { correct: 0, total: 0, points: 0, max: 0 };
    group.correct += item.correct;
    group.total += item.total;
    group.points += item.points;
    group.max += item.max;
    groups.set(item.format, group);
  }
  const retry = failedSlots(result).some(slot => specificExercises.has(slot.id));
  root.innerHTML = title(label, 'Resultado del simulacro específico', `${new Date(result.date).toLocaleString('es-ES')}${result.expired ? ' · Tiempo agotado' : ''}${result.mode === 'paper' ? ' · Papel y boli' : ''}`) + `
    <section class="card result-center"><div class="score">${result.score}%</div><p>Puntuación de entrenamiento</p><div class="actions">
      ${active ? `<a class="btn" href="${route()}">Volver a mi intento</a>` : `<a class="btn" href="${route()}">Preparar un nuevo intento</a>
        ${retry && !active ? `<button class="btn secondary" type="button" data-specific-retry="${result.id}">Repetir solo los fallados</button>` : ''}`}
      <a class="btn ghost" href="${path('preparacion')}">Volver a la preparación</a></div></section>
    <section class="card specific-history"><h2>Estadísticas por tipo</h2><ul class="specific-composition">${[...groups].map(([id, group]) => `<li><span>${esc(specificTitle(id))}</span><strong>${group.correct}/${group.total} campos · ${points(group.points)}/${points(group.max)} pts</strong></li>`).join('')}</ul></section>
    <div class="section-title"><h2>Corrección de ejercicios</h2></div>
    ${result.items.map((entry, index) => {
      const exercise = specificExercises.get(entry.id);
      const content = exercise ? `<h3>${esc(exercise.title)}</h3><p>${paragraphs(exercise.prompt)}</p>${scenario(exercise)}
        ${fieldFeedback(checkFields(exercise, entry.given))}${exercise.choices ? '' : `<h3>Solución paso a paso</h3><p>${paragraphs(exercise.solution)}</p>`}${compareCriteria(exercise.notes)}<p class="small muted">${esc(exercise.source)}</p>`
        : '<p>La variante se retiró del banco. Su puntuación se conserva en el historial.</p>';
      return `<details class="card e2-review"><summary>${index + 1}. ${esc(specificTitle(entry.format))} · ${entry.correct}/${entry.total} campos · ${points(entry.points)}/${points(entry.max)} pts</summary>${content}</details>`;
    }).join('')}`;
}

function updateClock(seconds = remainingSeconds(active.deadline)) {
  const timer = root?.isConnected && root.querySelector('#specific-clock');
  if (!timer) return;
  timer.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const answered = active.slots.filter(({ id }) => active.answers[id]?.some(value => value?.trim())).length;
  root.querySelector('#specific-answered').textContent = active.mode === 'paper' ? 'Modo papel y boli' : `${answered}/${active.slots.length} ejercicios con respuesta`;
}

function finish(expired = false) {
  if (!active) return;
  if (active.phase === 'attempt') active.expired = expired;
  if (active.mode === 'paper' && active.phase === 'attempt') {
    active.phase = 'transcribe';
    persist();
    if (root?.isConnected && !currentResultId) attemptView();
    return;
  }
  const result = gradeSpecific(active, specificExercises);
  const progress = repository.getProgress();
  if (!progress.exams.some(entry => entry.id === result.id)) {
    for (const item of result.items) recordSpecific(progress, specificExercises.get(item.id), item.given);
    progress.exams = [result, ...progress.exams].slice(0, 100);
    repository.save();
  }
  active = null;
  persist();
  if (root?.isConnected && !currentResultId) location.hash = route(result.id);
}

export function tickSpecificMock() {
  if (active?.phase !== 'attempt') return;
  const seconds = remainingSeconds(active.deadline);
  if (!seconds) finish(true);
  else updateClock(seconds);
}

function start(slots, minutes, mode, retry = false) {
  active = { id: crypto.randomUUID(), mode, phase: 'attempt', slots, answers: {}, retry, deadline: Date.now() + minutes * 60000 };
  persist();
  if (location.hash !== route()) location.hash = route();
  else attemptView();
}

export function mountSpecificMock(element, id) {
  root = element;
  const progress = repository.getProgress();
  const result = progress.exams.find(entry => entry.id === id);
  currentResultId = result?.id;
  if (result) resultView(result);
  else if (active) attemptView();
  else settingsView();

  element.addEventListener('submit', event => {
    const { specificMock } = event.target.dataset;
    if (!specificMock) return;
    event.preventDefault();
    if (specificMock === 'deliver' && active) {
      if (active.phase === 'attempt' && !remainingSeconds(active.deadline)) return finish(true);
      if (active.phase === 'transcribe' || confirm('¿Entregar este simulacro?')) finish();
      return;
    }
    if (specificMock !== 'configure' || active) return;
    try {
      const data = new FormData(event.target);
      const minutes = Number(data.get('minutes'));
      if (!minutesLimit(minutes)) throw Error('Introduce un tiempo entre 1 y 180 minutos.');
      const previous = progress.exams.find(record => !record.retry)?.items.map(item => item.id) ?? [];
      start(selectSpecific(specificDefaults().types, specificByType, previous), minutes, data.has('paper') ? 'paper' : 'screen');
    } catch (error) { element.querySelector('#specific-mock-error').textContent = error.message; }
  });
  element.addEventListener('input', event => {
    const field = event.target.closest('[data-field]');
    if (!active || !field) return;
    if (active.phase === 'attempt' && !remainingSeconds(active.deadline)) return finish(true);
    const id = event.target.closest('[data-specific-item]').dataset.specificItem;
    active.answers[id] ??= [];
    active.answers[id][Number(field.dataset.field)] = event.target.value;
    persist();
    if (active.phase === 'attempt') updateClock();
  });
  element.addEventListener('click', event => {
    const button = event.target.closest('[data-specific-retry]');
    if (!button || !result || active) return;
    const slots = failedSlots(result).filter(slot => specificExercises.has(slot.id));
    if (slots.length) start(slots, specificDefaults().minutes, result.mode, true);
  });
}
