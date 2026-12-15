const teacherSource = 'Explicación del profesor de prácticas, diciembre de 2026.';
const confirmedRules = '45 minutos · Los errores no restan.';
const trainingNotice = 'La cantidad, el reparto y los puntos son de entrenamiento. La composición exacta sigue pendiente de confirmación.';

export const exam2Config = {
  official: {
    status: 'partial',
    date: null,
    durationMinutes: 45,
    questionCount: null,
    exerciseTypes: ['Test', 'Interpretación de capturas de Wireshark', 'Cálculos de transporte e IPv4', 'Encaminamiento'],
    writtenPercent: null,
    weights: null,
    wrongPenalty: 0,
    priorityTopics: [],
    teacherNotes: [
      'Se han explicado cabeceras, MSS, segmentación TCP, fragmentación IPv4, SEQ y ACK, NAT/PAT y DHCP.',
      'En encaminamiento se suelen completar campos de una tabla parcialmente rellena.',
    ],
    sources: [teacherSource, 'Evaluación 2026–2027, p. 2 (reparto de la nota de prácticas).'],
    specific: { minutes: null, types: null },
  },
  guidance: {
    source: teacherSource,
    notice: 'Confirmado por el profesor · ' + confirmedRules + ' ' + trainingNotice,
  },
  specific: {
    minutes: 45,
    types: [
      { id: 'syn-mss', pool: 'mss', label: 'MSS y segmentación', count: 1, weight: 2, priority: 'alta' },
      { id: 'syn-mss', pool: 'test', label: 'Test de TCP', count: 2, weight: 1 },
      { id: 'udp-ip', pool: 'test', label: 'Test de UDP e IPv4', count: 1, weight: 1 },
      { id: 'udp-ip', pool: 'fragment', label: 'Fragmentación IPv4', count: 1, weight: 2, priority: 'alta' },
      { id: 'tcp-ack', pool: 'opening', label: 'Captura de apertura TCP', count: 1, weight: 2, priority: 'alta' },
      { id: 'tcp-ack', pool: 'data', label: 'Captura con datos', count: 1, weight: 2 },
      { id: 'nat-pat', pool: 'test', label: 'Test de NAT/PAT', count: 2, weight: 1 },
      { id: 'nat-pat', pool: 'legacy', label: 'Tabla de traducciones', count: 1, weight: 2 },
      { id: 'dhcp', pool: 'test', label: 'Test de DHCP', count: 1, weight: 1 },
      { id: 'dhcp', pool: 'legacy', label: 'Captura DHCP', count: 1, weight: 2 },
      { id: 'rutas', pool: 'partial', label: 'Tabla de rutas con huecos', count: 1, weight: 2, priority: 'alta' },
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

export const provisionalNotice = confirmedRules + ' ' + trainingNotice;

export function specificDefaults({ official, specific } = exam2Config) {
  return {
    minutes: official.status === 'provisional' ? specific.minutes : official.specific?.minutes ?? official.durationMinutes ?? specific.minutes,
    types: official.status === 'confirmed' ? official.specific?.types ?? specific.types : specific.types,
  };
}

export function examDefaults({ official, training } = exam2Config) {
  if (official.status === 'provisional') return { ...training };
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
