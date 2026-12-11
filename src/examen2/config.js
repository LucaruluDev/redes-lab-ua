export const exam2Config = {
  official: {
    status: 'provisional',
    date: null,
    durationMinutes: null,
    questionCount: null,
    exerciseTypes: [],
    writtenPercent: null,
    weights: null,
    wrongPenalty: null,
    priorityTopics: [],
    teacherNotes: [],
    sources: ['Evaluación 2026–2027, p. 2 (dos exámenes de laboratorio y reparto de la nota de prácticas).'],
    specific: { minutes: null, types: null },
  },
  guidance: {
    source: 'Orientaciones transmitidas por un estudiante de otro grupo de prácticas, diciembre de 2026.',
    notice: 'Prioridades basadas en las orientaciones de otro grupo. Pendientes de confirmación por el profesor de nuestro grupo.',
  },
  specific: {
    minutes: 45,
    types: [
      { id: 'syn-mss', count: 1, weight: 1, priority: 'normal' },
      { id: 'udp-ip', count: 1, weight: 1, priority: 'normal' },
      { id: 'tcp-ack', count: 1, weight: 1, priority: 'alta' },
      { id: 'nat-pat', count: 1, weight: 1, priority: 'normal' },
      { id: 'dhcp', count: 1, weight: 1, priority: 'normal' },
      { id: 'rutas', count: 1, weight: 1, priority: 'alta' },
    ],
  },
  training: {
    minutes: 40,
    count: 20,
    writtenPercent: 40,
    difficulty: 'all',
    distribution: 'balanced',
    testWeight: 1,
    writtenWeight: 2,
    wrongPenalty: 0,
    correction: 'end',
  },
};

export const provisionalNotice = 'Simulacro de entrenamiento. Formato oficial del segundo examen pendiente de confirmación.';

export function specificDefaults({ official, specific } = exam2Config) {
  return {
    minutes: official.status === 'confirmed' ? official.specific?.minutes ?? specific.minutes : specific.minutes,
    types: official.status === 'confirmed' ? official.specific?.types ?? specific.types : specific.types,
  };
}

export function examDefaults({ official, training } = exam2Config) {
  if (official.status !== 'confirmed') return { ...training };
  return {
    ...training,
    minutes: official.durationMinutes ?? training.minutes,
    count: official.questionCount ?? training.count,
    writtenPercent: official.writtenPercent ?? training.writtenPercent,
    testWeight: official.weights?.test ?? training.testWeight,
    writtenWeight: official.weights?.written ?? training.writtenWeight,
    wrongPenalty: official.wrongPenalty ?? training.wrongPenalty,
    distribution: official.priorityTopics.length ? 'custom' : training.distribution,
  };
}
