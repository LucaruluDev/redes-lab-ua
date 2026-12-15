import { specificTransport } from './specific-transport.js';
import { specificServices } from './specific-services.js';
import { calculations } from './teacher-exercises.js';
import { teacherTests } from './teacher-tests.js';
import { guide } from './teacher-guide.js';
import { specificRouting, partialRoutes } from './specific-routing.js';
import { questions } from './data.js';

const additions = { ...calculations, rutas: partialRoutes };

export const specificBlocks = [...specificTransport, ...specificServices, ...specificRouting].map((block, index) => {
  const items = [...(additions[block.id] ?? []), ...(teacherTests[block.id] ?? []), ...block.exercises];
  return {
    ...block,
    description: block.id === 'rutas' ? 'Completa los huecos de destino, máscara y puerta. Identifica la salida y practica también con tablas completas.' : block.description,
    cheat: [...guide.filter(unit => unit.ids[0].startsWith((index + 1) + '-')).map(unit => unit.formula), ...block.cheat],
    exercises: items.map(exercise => ({ ...exercise, formatId: block.id })),
  };
});

export const specificByType = new Map(specificBlocks.map(block => [block.id, block]));
export const specificExercises = new Map(specificBlocks.flatMap(block => block.exercises.map(exercise => [exercise.id, exercise])));
export const specificTitle = id => specificByType.get(id)?.title ?? id;

const auditedBank = new Map(questions.map(question => [question.id, question]));
export const relatedQuestions = block => block.questionIds.map(id => auditedBank.get(id)).filter(Boolean);
