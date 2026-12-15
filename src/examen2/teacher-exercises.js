const field = (label, value, feedback, alternatives = []) => ({
  label, answers: [String(value), ...alternatives], feedback,
});

function mss(id, a, b, path, bytes) {
  const local = a - 40;
  const peer = b - 40;
  const initial = Math.min(local, peer);
  const limit = Math.min(initial, path - 40);
  const segments = Math.ceil(bytes / limit);
  const last = bytes - (segments - 1) * limit;
  return {
    id: 'E2-S1-' + id, topic: 'p3-3', pool: 'mss', notes: ['mss','segment'],
    title: 'De la apertura al envío de ' + bytes + ' B', difficulty: path < b ? 'media' : 'facil',
    prompt: `PC1 (MTU ${a}) conecta con PC2 (MTU ${b}). Cada uno anuncia el MSS calculado con su MTU local. La apertura sin datos no descubre límites intermedios. Después PC1 envía ${bytes} B de aplicación a PC2. La MTU de ruta conocida tras PMTUD es ${path} B. Usa IPv4 y TCP sin opciones en los datos, sin otros límites y llena cada segmento salvo el último. Responde en bytes, sin unidades.`,
    fields: [
      field('MSS que anuncia PC1', local, `PC1 anuncia lo que recibe, ${a} − 40.`),
      field('MSS que recibe PC1 de PC2', peer, `PC2 anuncia ${b} − 40.`),
      field('MSS de apertura según el modelo de clase', initial, 'Toma el menor de los dos anuncios.'),
      field('Carga TCP máxima de PC1 tras PMTUD', limit, `Compara el MSS recibido con ${path} − 40.`),
      field('Número mínimo de segmentos de datos', segments, `Redondea ${bytes} / ${limit} hacia arriba.`),
      field('Datos del último segmento', last, `Resta ${segments - 1} × ${limit} a los ${bytes} B.`),
    ],
    hint: 'Calcula primero los dos anuncios sin usar la red de tránsito. Luego comprueba qué cabe al enviar.',
    solution: `Los extremos anuncian ${local} y ${peer} B. En clase se toma ${initial} B al abrir. La ruta permite ${path} − 40 = ${path - 40} B. Al limitar también por el anuncio de PC2, caben ${limit} B.\nReparto de datos en ${segments} segmentos (B) → ${[...Array(segments - 1).fill(limit), last].join(' + ')} = ${bytes}. Cada uno añade 40 B de cabeceras a nivel IP.`,
    source: 'RFC 9293 §3.7.1 y RFC 1191 §§2–3.',
  };
}

function fragment(id, bytes, mtu, identification) {
  const length = bytes + 8;
  const step = Math.floor((mtu - 20) / 8) * 8;
  const fields = [
    field('UDP Length original (B)', length, 'Suma una cabecera UDP de 8 B a los datos.'),
    field('IPv4 Total Length antes de fragmentar (B)', length + 20, 'Añade la cabecera IP de 20 B al datagrama UDP.'),
  ];
  const rows = [];
  const solution = [`UDP mide ${bytes} + 8 = ${length} B. Con IPv4 son ${length + 20} B. Cada fragmento no final lleva 8 × ⌊(${mtu} − 20) / 8⌋ = ${step} B de carga IP.`];
  for (let start = 0; start < length; start += step) {
    const n = rows.length + 1;
    const size = Math.min(length - start, step);
    const mf = Number(start + size < length);
    const data = size - (start ? 0 : 8);
    const index = fields.length;
    const prefix = 'F' + n + ' · ';
    fields.push(
      field(prefix + 'Datos de aplicación (B)', data, start ? 'Toda esta carga IP son datos de aplicación.' : 'La primera carga IP contiene también la cabecera de UDP.'),
      field(prefix + 'Total IPv4 (B)', size + 20, `Suma 20 a ${size} B de carga IP.`),
      field(prefix + 'Inicio (B)', start, 'Acumula las cargas IP anteriores, incluida la primera cabecera UDP.'),
      field(prefix + 'Offset codificado', start / 8, `Divide ${start} B entre 8.`),
      field(prefix + 'MF', mf, mf ? 'Queda al menos un fragmento.' : 'Es el último fragmento.'),
      field(prefix + 'Identification', identification, 'Los fragmentos proceden del mismo datagrama IPv4.'),
    );
    rows.push(Array.from({ length: 6 }, (_, j) => index + j));
    solution.push(`F${n} · ${size} B de carga IP (${data} B de aplicación), total ${size + 20} B. Empieza en ${start} B → campo ${start / 8}. MF = ${mf}. ID = ${identification}.`);
  }
  return {
    id: 'E2-S2-' + id, topic: 'p3-4', pool: 'fragment', notes: ['offset'],
    title: `Fragmenta ${bytes} B de aplicación con MTU ${mtu}`, difficulty: rows.length > 2 ? 'dificil' : 'media',
    prompt: `Se envían ${bytes} B de aplicación por UDP con MTU ${mtu} B, IPv4 de 20 B, DF = 0 e Identification = ${identification} en decimal. Forma fragmentos del mayor tamaño posible. Completa las filas por orden de envío, con números decimales sin unidades. El inicio se mide en bytes y el campo Offset en bloques de ocho.`,
    fields, answerTables: [{ title: 'Fragmentos en orden desde F1', headers: ['Datos app (B)','Total IP (B)','Inicio (B)','Offset (bloques)','MF','ID'], rows }],
    hint: 'Cuenta la cabecera UDP una sola vez. Cada fragmento tiene su propia cabecera IPv4.',
    solution: solution.join('\n'), source: 'RFC 768 y RFC 791 §§2.3 y 3.1.',
  };
}

function capture(id, seq, ack, win, words, bytes, flags) {
  const syn = flags.includes('SYN');
  const end = flags.includes('FIN');
  const advance = Number(syn) + Number(end);
  const next = seq + bytes + advance;
  const options = words * 4 - 20;
  const destination = '192.168.1.136';
  const sender = '192.168.1.20';
  const fields = [
    field('ACK que enviará ' + destination, next, `${seq} + ${bytes} B de datos + ${advance} por SYN o FIN. PSH no consume secuencia.`),
    field('SEQ que usará ' + destination, ack, 'El ACK observado indica el siguiente byte esperado de ese equipo, sin envíos pendientes.'),
    field('Window del emisor capturado (valor sin escalar)', win, 'Lee el valor de la cabecera visible.'),
    field('Window de la respuesta (valor o «desconocida»)', 'desconocida', 'Solo se ve lo anunciado en el sentido opuesto.', ['desconocido','no se sabe','no se puede saber','no se puede conocer','no se puede deducir','indeterminada','no consta']),
    field('Opciones TCP y relleno (B)', options, `Data Offset indica ${words} palabras. Resta los 20 B fijos a ${words * 4}.`),
  ];
  if (syn) fields.push(field('SEQ del SYN previo de ' + destination, ack - 1, 'El SYN inicial sin datos consumió una posición antes de este ACK.'));
  return {
    id: 'E2-S3-' + id, topic: 'p3-2', pool: syn ? 'opening' : 'data', notes: syn ? [] : ['ack'],
    title: `Paquete ${id} · ${flags} hacia el cliente`, difficulty: 'media',
    prompt: `Interpreta el paquete ${id} con números absolutos. ${syn ? 'La apertura ordinaria no lleva datos.' : 'Los datos son nuevos, contiguos y se reciben en orden. La MTU es suficiente.'} El destinatario no tiene datos pendientes de confirmación y contesta con un ACK puro, sin tráfico intermedio. Usa números sin unidades o «desconocida» si la ventana no se deduce.`,
    capture: {
      title: 'Wireshark · TCP', columns: ['N.º','Origen','Destino','Información'],
      rows: [[id,sender,destination,`443 → 51000 [${flags}] Len=${bytes}`]],
      layers: [
        { title: 'Internet Protocol Version 4', fields: [['Source Address',sender],['Destination Address',destination]] },
        { title: 'Transmission Control Protocol', fields: [['Flags',flags],['Sequence Number',seq],['Acknowledgment Number',ack],['TCP Segment Len',bytes],['Window',win],['Data Offset (palabras de 4 B)',words]] },
      ],
    },
    fields, hint: 'Separa los sentidos. El ACK observado se refiere a la secuencia del otro equipo.',
    solution: `El próximo ACK es ${seq} + ${bytes} + ${advance} = ${next}. El destinatario usa SEQ ${ack}.${syn ? ' Su SYN previo usó ' + (ack - 1) + '.' : ''}\nSolo conocemos la ventana del emisor (${win}). La cabecera TCP ocupa ${words} × 4 = ${words * 4} B, de los que ${options} B corresponden a opciones y relleno.`,
    source: 'RFC 9293 §§3.1, 3.4 y 3.5. Valores simulados para practicar.',
  };
}

export const calculations = {
  'syn-mss': [mss(101,1500,1000,500,600), mss(102,2500,2500,2500,2500), mss(103,1600,1400,900,1900), mss(104,1200,1500,1200,2320)],
  'udp-ip': [fragment(101,1500,1500,412), fragment(102,3000,1500,713), fragment(103,1800,1000,932), fragment(104,2400,1200,531)],
  'tcp-ack': [
    capture(101,7000,401,8192,8,0,'SYN, ACK'), capture(102,31001,9801,16384,10,0,'SYN, ACK'),
    capture(103,500,2101,4096,6,0,'SYN, ACK'), capture(104,1000,701,12000,5,2000,'PSH, ACK'),
    capture(105,9010,301,6400,8,160,'FIN, ACK'), capture(106,1220,910,4096,5,80,'PSH, FIN, ACK'),
  ],
};
