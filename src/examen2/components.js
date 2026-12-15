import { contrasts } from './teacher-guide.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, match => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[match]));
export const paragraphs = value => esc(Array.isArray(value) ? value.join('\n') : value).replace(/\n/g, '<br>');
export const path = (page = '', id = '') => `#examen2${page ? `/${page}` : ''}${id ? `/${id}` : ''}`;
export const list = (items, format = paragraphs) => `<ul>${items.map(item => `<li>${format(item)}</li>`).join('')}</ul>`;

export const academicReference = source => `<details class="academic-reference"><summary>Consultar fuentes</summary><p>${paragraphs(source)}</p></details>`;

export function answerComparison(question, given) {
  return `<dl class="answer-comparison"><div class="${given === question.answer ? 'answer-right' : 'answer-given'}"><dt>Tu respuesta</dt><dd>${esc(question.options[given] ?? 'En blanco')}</dd></div>
    <div class="answer-right"><dt>Respuesta correcta</dt><dd>${esc(question.options[question.answer])}</dd></div></dl>`;
}

export function title(label, heading, description, action = '') {
  return `<div class="page-head"><div><div class="eyebrow">${esc(label)}</div><h1>${esc(heading)}</h1><p>${esc(description)}</p></div>${action}</div>`;
}

export function diagram(figure) {
  if (!figure?.items?.length) return '';
  const { items, title: name } = figure;
  const height = items.length * 52 + 6;
  const column = Math.max(175, ...items.map(item => String(item.label).length * 9 + 56));
  const width = Math.max(640, ...items.map(item => String(item.detail).length * 7.5 + column + 32));
  return `<figure class="e2-diagram"><figcaption>${esc(name)}</figcaption>
    <div tabindex="0" class="diagram-wrap" role="region" aria-label="Diagrama desplazable">
      <svg class="diagram" style="min-width:${width}px" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(items.map(item => `${item.label} ${item.detail}`).join('. '))}">
        ${items.map(({ label, detail }, index) => {
          const y = index * 52 + 7;
          const connection = index < items.length - 1 && figure.type !== 'header'
            ? `<path d="M37 ${y + 40}v12m-4-4 4 4 4-4" fill="none" stroke="currentColor"/>` : '';
          return `<g>${connection}<rect x="18" y="${y}" width="${width - 36}" height="40" rx="8" class="e2-diagram-row"/>
            <rect x="18" y="${y}" width="7" height="40" rx="3" class="e2-diagram-mark"/>
            <text x="38" y="${y + 25}" class="e2-diagram-label">${esc(label)}</text>
            <text x="${column}" y="${y + 25}" class="e2-diagram-detail">${esc(detail)}</text></g>`;
        }).join('')}
      </svg>
    </div>
  </figure>`;
}

function dataTable({ title: name, headers, rows }) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(name ?? 'Datos del enunciado')}"><table>
    ${name ? `<caption>${esc(name)}</caption>` : ''}
    <thead><tr>${headers.map(value => `<th scope="col">${esc(value)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(value => `<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

export function scenario(exercise) {
  const tables = exercise.context?.headers?.length ? [exercise.context, ...(exercise.tables ?? [])] : (exercise.tables ?? []);
  const capture = exercise.capture;
  return `${tables.map(dataTable).join('')}${diagram(exercise.diagram)}${capture ? `<figure class="specific-capture">
    <figcaption>${esc(capture.title)} <span class="pill">Captura didáctica simulada</span></figcaption>
    ${dataTable({ title: 'Lista de paquetes', headers: capture.columns, rows: capture.rows })}
    <div class="specific-layers">${capture.layers.map(layer => `<details open><summary>${esc(layer.title)}</summary>
      <dl>${layer.fields.map(([label, value]) => `<div ${/window|data offset|sequence|acknowledg|segment len|header length|total length|flags|client ip|your ip|message type|requested ip|server identifier/i.test(label) ? 'class="capture-key"' : ''}><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></details>`).join('')}</div>
  </figure>` : ''}`;
}

export function compareCriteria(keys = []) {
  return keys.map(key => {
    const [lesson, technical, references] = contrasts[key];
    return `<section class="criteria"><h4>Criterio explicado en clase</h4><p>${esc(lesson)}</p>
      <h4>Funcionamiento técnicamente correcto</h4><p>${esc(technical)}</p>
      <div class="actions">${references.map(n => `<a href="https://www.rfc-editor.org/rfc/rfc${n}.html" target="_blank" rel="noopener noreferrer">RFC ${n} ↗</a>`).join('')}</div></section>`;
  }).join('');
}

export function solution(exercise) {
  return `<div class="e2-response"><h3>Solución y criterios</h3><p>${paragraphs(exercise.solution)}</p>
    ${exercise.choices ? `<p><strong>${esc(exercise.fields[0].answers[0])}</strong></p>` : exercise.fields.length ? `<dl>${exercise.fields.map(field => `<dt>${esc(field.label)}</dt><dd><strong>${esc(field.answers[0])}</strong> · ${esc(field.feedback)}</dd>`).join('')}</dl>` : ''}
    ${exercise.rubric?.length ? list(exercise.rubric) : ''}${compareCriteria(exercise.notes)}</div>`;
}

export function fieldsFor(item, group, answers = [], disabled = false, paper = false) {
  if (item.choices) {
    if (paper) return `<ol type="A" class="specific-paper-prompts">${item.choices.map(option => `<li>${esc(option)}</li>`).join('')}</ol>`;
    return `<fieldset class="specific-options" data-field="0" ${disabled ? 'disabled' : ''}><legend>Elige una respuesta</legend>
      ${item.choices.map((option, i) => `<label><input type="radio" name="${group}-0" value="${esc(option)}" ${answers?.[0] === option ? 'checked' : ''}><span>${'ABCD'[i]}. ${esc(option)}</span></label>`).join('')}
      <label class="muted"><input type="radio" name="${group}-0" value="" ${!answers?.[0] ? 'checked' : ''}>En blanco</label></fieldset>`;
  }
  const fieldInput = index => `<input id="${group}-${index}" name="${group}-${index}" data-field="${index}" value="${esc(answers?.[index])}" maxlength="500" autocomplete="off" ${disabled ? 'disabled' : ''}>`;
  const grouped = new Set();
  const tables = (item.answerTables ?? []).map(table => `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(table.title)}"><table class="${item.pool === 'fragment' || item.pool === 'partial' ? 'mobile-answers' : ''}">
    <caption>${esc(table.title)}</caption><thead><tr>${table.headers.map(header => `<th scope="col">${esc(header)}</th>`).join('')}</tr></thead>
    <tbody>${table.rows.map((row, r) => `<tr>${row.map((index, c) => {
      if (typeof index === 'string') return `<td class="given-cell" data-label="Fila ${r + 1} · ${esc(table.headers[c])}">${esc(index)}</td>`;
      grouped.add(index);
      return `<td data-label="${esc(item.fields[index].label)}">${paper ? '<span aria-label="Casilla para resolver en papel">____</span>' : `<label class="specific-visually-hidden" for="${group}-${index}">${esc(item.fields[index].label)}</label>${fieldInput(index)}`}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
  const individual = item.fields.flatMap((field, index) => grouped.has(index) ? [] : [{ field, index }]);
  const otherFields = paper
    ? (individual.length ? `<ol class="specific-paper-prompts">${individual.map(({ field }) => `<li>${esc(field.label)}</li>`).join('')}</ol>` : '')
    : (individual.length ? `<div class="fields two">${individual.map(({ field, index }) => `<div><label for="${group}-${index}">${esc(field.label)}</label>${fieldInput(index)}</div>`).join('')}</div>` : '');
  return item.pool === 'fragment' ? otherFields + tables : tables + otherFields;
}

export function correctQuestion(question, given, studyLink = true) {
  return `<div class="e2-response"><h3 tabindex="-1">${given === question.answer ? 'Respuesta correcta' : 'Corrección de tu respuesta'}</h3>
    ${answerComparison(question, given)}<div class="reading-text"><h4>Explicación</h4><p>${paragraphs(question.explanation)}</p></div>
    ${studyLink ? `<a href="${path('temario', question.topic)}">Repasar este bloque →</a>` : ''}${academicReference(question.source)}</div>`;
}

export function fieldFeedback(checks) {
  return `<div class="table-scroll specific-correction" tabindex="0" role="region" aria-label="Corrección por campos"><table>
    <caption>Corrección por campos</caption><thead><tr><th scope="col">Campo</th><th scope="col">Tu respuesta</th><th scope="col">Resultado</th><th scope="col">Valor esperado</th><th scope="col">Motivo</th></tr></thead>
    <tbody>${checks.map(field => `<tr><th scope="row">${esc(field.label)}</th><td data-label="Tu respuesta">${field.given.trim() ? paragraphs(field.given) : 'En blanco'}</td>
      <td data-label="Resultado" class="${field.correct ? 'specific-ok' : 'specific-error'}">${field.correct ? 'Correcto' : field.given.trim() ? 'Incorrecto' : 'Sin responder'}</td>
      <td data-label="Valor esperado">${esc(field.expected)}</td><td data-label="Motivo">${paragraphs(field.feedback)}</td></tr>`).join('')}</tbody></table></div>`;
}
