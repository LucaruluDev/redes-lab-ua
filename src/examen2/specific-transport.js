const sources = {
  syn: 'Práctica 3, §2.2, pp. 4–8 y §5.1.1–3, pp. 16–17. Sesión P3S1, diap. 4–13. RFC 9293 §§3.5, 3.7.1 y 3.10.7. RFC 6691 §2.',
  udp: 'Práctica 3, §2.3, p. 8 y §5.2.1–4, pp. 17–18. Sesión P3S2, diap. 4–6. RFC 768 y RFC 791 §3.1.',
  ack: 'Práctica 3, §2.2, pp. 4–8 y §5.1.1–2 y §5.1.4–5, pp. 16–17. Sesión P3S1, diap. 4–8 y 14. RFC 9293 §§3.4–3.5 y 3.10.7. Wireshark: tcp.seq, tcp.seq_raw, tcp.ack, tcp.ack_raw y tcp.len.',
};

const titles = {
  syn: 'Respuesta TCP a un SYN y cálculo del MSS',
  udp: 'Cabeceras UDP e IPv4',
  ack: 'Cálculo de SEQ y ACK en Wireshark',
};

function exercise(number, group, title, difficulty, detail, topic) {
  const ordinal = { syn: 1, udp: 2, ack: 3 }[group];
  const legacyTopic = { syn: 'p3-3', udp: 'p3-4', ack: 'p3-2' }[group];
  return {
    id: `E2-S${ordinal}-${String(number).padStart(3, '0')}`,
    topic: topic ?? legacyTopic,
    type: titles[group],
    title,
    difficulty,
    source: sources[group],
    ...detail,
  };
}

const field = (label, answers, feedback) => ({ label, answers, feedback });
const number = (label, value, feedback, variants = []) => field(label, [String(value), ...variants], feedback);
const bytes = (label, value, feedback) => number(label, value, feedback, [`${value} B`, `${value} bytes`]);
const synAck = (label, feedback) => field(label, ['SYN/ACK', 'SYN+ACK', 'SYN + ACK', 'SYN ACK', 'SYN, ACK', 'SYN,ACK', '[SYN, ACK]', 'ACK+SYN', 'ACK / SYN', 'ACK,SYN', 'ACK, SYN', 'ACK/SYN', 'SYN / ACK'], feedback);
const rstAck = (label, feedback) => field(label, ['RST/ACK', 'RST+ACK', 'RST + ACK', 'RST ACK', 'RST, ACK', 'RST,ACK', '[RST, ACK]', 'ACK+RST', 'ACK / RST', 'ACK,RST', 'ACK, RST', 'ACK/RST', 'RST / ACK'], feedback);
const silent = (label, feedback) => field(label, ['Sin respuesta', 'Ninguna', 'Ninguno', 'No responde', 'No hay respuesta', 'No se envía respuesta', 'No'], feedback);
const refs = (...ids) => ids.map(id => `E2-P3-${String(id).padStart(3, '0')}`);

const synExercises = [
  exercise(1, 'syn', 'Un servicio escucha con MTU 1000', 'facil', {
    prompt: 'A envía un SYN unicast inicial, sin datos ni ACK, de 49152 a 8080. B escucha en 8080 y acepta la conexión. La MTU efectiva local de B para anunciar su MSS IPv4 es 1000 B. B anuncia la opción MSS y no se aplican límites adicionales. Indica las banderas de la primera respuesta de B, su puerto origen y el MSS anunciado.',
    hint: 'Las banderas salen del estado del puerto. El MSS anunciado se calcula con las partes fijas de ambas cabeceras.',
    fields: [
      synAck('Banderas de B', 'B escucha. Su SYN inicia su lado del intercambio y su ACK reconoce el SYN de A.'),
      number('Puerto TCP origen de B', 8080, 'El puerto de destino de la petición pasa a ser el puerto origen de la respuesta.'),
      bytes('MSS anunciado por B', 960, 'Resta las partes fijas IPv4 y TCP: 1000 − 20 − 20.'),
    ],
    solution: 'B responde SYN/ACK de 8080 a 49152. La MTU limita el tamaño del datagrama IPv4. Para la opción MSS, 1000 − 20 − 20 = 960 B de datos TCP. La opción de MSS hace que la cabecera real del SYN/ACK mida al menos 24 B, pero no cambia ese cálculo.',
  }),
  exercise(2, 'syn', 'Puerto cerrado sin filtrado', 'facil', {
    prompt: 'En IPv4, llega al TCP de B un SYN inicial unicast con SEQ absoluto 8000, sin datos ni ACK. B no tiene conexión previa ni aplicación escuchando en el puerto y no hay filtros. La MTU es 1280 B. Indica las banderas de la respuesta, el SEQ absoluto que pone B y si aparece una opción MSS.',
    hint: 'En estado CLOSED la respuesta es un rechazo. Busca la regla para un segmento inicial con ACK desactivado.',
    fields: [
      rstAck('Banderas de la respuesta', 'Para el SYN inicial sin ACK, el reset lleva RST y ACK activados.'),
      number('SEQ absoluto de la respuesta', 0, 'En el caso CLOSED con ACK desactivado en la entrada, el SEQ absoluto del reset es cero.'),
      field('¿Aparece una opción MSS? (sí o no)', ['No'], 'La opción MSS solo se envía en segmentos con SYN. Un RST/ACK carece de SYN.'),
    ],
    solution: 'El TCP de B está en CLOSED para ese segmento. Responde RST/ACK con SEQ absoluto 0 y ACK 8000 + 1 = 8001. El segmento no abre conexión y no lleva MSS. La MTU de 1280 B no determina cómo responde el puerto.',
  }, 'p3-2'),
  exercise(3, 'syn', 'Un filtro descarta el SYN', 'facil', {
    prompt: 'Un SYN unicast va hacia el puerto 8443 de B. El enunciado especifica que un filtro de entrada descarta silenciosamente cada copia antes de que llegue a TCP y que ningún equipo origina un rechazo. Escribe qué respuesta a ese SYN aparece en la captura y si esta observación permite afirmar que el puerto de B estaba cerrado.',
    hint: 'Distingue un rechazo generado por un TCP de un descarte que impide que el segmento llegue a ese TCP.',
    fields: [
      silent('Respuesta observable', 'El filtro descarta el segmento antes de que llegue a TCP y el supuesto excluye cualquier rechazo.'),
      field('¿Se puede afirmar que estaba cerrado? (sí o no)', ['No'], 'La observación documenta el descarte. No aporta el estado del puerto tras el filtro.'),
    ],
    solution: 'No se observa una respuesta a ninguno de los SYN. B no recibe el segmento en su pila TCP. El silencio bajo el supuesto de filtrado no distingue un puerto abierto de uno cerrado.',
  }, 'p3-2'),
  exercise(4, 'syn', 'Una opción cambia el espacio para datos', 'media', {
    prompt: 'B escucha y responde a un SYN inicial en IPv4. En ambos extremos la MTU efectiva de anuncio y la PMTU son 1500 B, ambos anuncian el MSS habitual de IPv4 con cabeceras fijas y no hay otros límites. En un paquete de datos de B, IPv4 tiene 20 B y TCP 32 B. Calcula el MSS que anuncia B y la carga TCP máxima del paquete de datos.',
    hint: 'Haz un cálculo para el anuncio y otro para el paquete concreto. Cuenta los bytes de opciones solamente donde corresponda.',
    fields: [
      bytes('MSS anunciado por B', 1460, 'El anuncio usa 1500 − 20 − 20 y no anticipa las opciones de futuros paquetes.'),
      bytes('Datos en el paquete real de B', 1448, 'El paquete lleva 12 B extra de TCP. Quedan 1500 − 20 − 32 B.'),
    ],
    solution: 'El MSS anunciado es 1500 − 20 − 20 = 1460 B. Para este envío, la cabecera TCP real mide 32 B. El máximo de datos es 1460 − 12 = 1448 B y el IPv4 completo mide 20 + 32 + 1448 = 1500 B.',
  }),
  exercise(5, 'syn', 'Dos sentidos con límites distintos', 'media', {
    prompt: 'A y B anuncian MSS IPv4 restando las cabeceras fijas a sus MTU locales. A tiene MTU local 1500 B y B tiene 1280 B. La PMTU A → B es 1100 B y B → A es 1250 B. Ambos usan cabeceras IPv4/TCP de 20 B cada una. Desprecia otros límites. Calcula los dos MSS anunciados y la mayor cantidad de datos TCP que puede enviarse en cada sentido.',
    context: { headers: ['Sentido', 'PMTU'], rows: [['A → B', '1100 B'], ['B → A', '1250 B']] },
    hint: 'El MSS relevante para enviar es el que anunció quien va a recibir. Cada sentido tiene su propia PMTU.',
    fields: [
      bytes('MSS anunciado por A', 1460, 'A anuncia 1500 − 40 B, que servirá de referencia para B cuando envíe a A.'),
      bytes('MSS anunciado por B', 1240, 'B anuncia 1280 − 40 B, que servirá de referencia para A cuando envíe a B.'),
      bytes('Datos máximos A → B', 1060, 'Compara el MSS de B (1240) con la capacidad de la ruta (1100 − 40).'),
      bytes('Datos máximos B → A', 1210, 'Compara el MSS de A (1460) con la capacidad de la ruta (1250 − 40).'),
    ],
    solution: 'A anuncia 1460 B y B, 1240 B. A puede enviar min(1240, 1100 − 40) = 1060 B. B puede enviar min(1460, 1250 − 40) = 1210 B. La limitación en cada sentido se deduce con el MSS del receptor y la PMTU de esa dirección.',
  }),
  exercise(6, 'syn', 'MSS del par más restrictivo que la ruta', 'dificil', {
    prompt: 'En una conexión IPv4, A envía a B. B anunció MSS 800 B y la PMTU A → B es 1400 B. En el paquete concreto, la cabecera IPv4 ocupa 24 B y la TCP 32 B. Aplica la regla de MSS efectivo de envío de RFC 9293. Desprecia otros límites. Indica los bytes extra respecto a las cabeceras fijas, el máximo de datos y el Total Length IPv4 resultante.',
    hint: 'Primero toma el menor límite calculado con cabeceras fijas. Luego descuenta el espacio extra que ocupan las dos cabeceras reales.',
    fields: [
      bytes('Bytes extra de IPv4 y TCP', 16, 'IPv4 aporta 4 B extra y TCP 12 B extra respecto a los tamaños fijos.'),
      bytes('Datos TCP máximos', 784, 'El menor límite con cabeceras fijas es min(800, 1400 − 40) = 800 B. Resta los 16 B extra.'),
      bytes('Total Length IPv4', 840, 'Suma cabecera IPv4, cabecera TCP y datos: 24 + 32 + 784.'),
    ],
    solution: 'Las opciones suman (24 − 20) + (32 − 20) = 16 B. El límite con cabeceras fijas es min(800, 1360) = 800 B. La carga efectiva es 784 B. El Total Length de IPv4 queda en 24 + 32 + 784 = 840 B.',
  }),
  exercise(7, 'syn', 'Tres puertos, tres estados', 'media', {
    prompt: 'En una red didáctica se envían tres SYN unicast independientes hacia B. Son SYN iniciales, sin datos ni ACK, y cada uno alcanza el componente indicado en la tabla. B aplica los estados descritos. Escribe las banderas de respuesta o «sin respuesta», siguiendo el orden de las filas.',
    context: { headers: ['Puerto destino', 'Condición en B'], rows: [['3100', 'Llega a un TCP que escucha y acepta'], ['3200', 'Llega a TCP y no hay escucha'], ['3300', 'Un filtro lo descarta silenciosamente antes de TCP']] },
    hint: 'Identifica qué componente recibe el SYN y si hay un servicio en escucha antes de pensar en las banderas.',
    fields: [
      synAck('Respuesta al puerto 3100', 'El TCP escucha y acepta. Se inicia el intercambio con SYN/ACK.'),
      rstAck('Respuesta al puerto 3200', 'El TCP recibe un SYN inicial sin ACK en estado CLOSED. Devuelve RST/ACK.'),
      silent('Respuesta al puerto 3300', 'El filtro descarta antes de TCP y la política indicada es silenciosa.'),
    ],
    solution: 'En 3100 hay SYN/ACK. En 3200 hay RST/ACK. En 3300 no hay respuesta. Ni el tamaño de un paquete ni el número concreto del puerto determinan por sí mismos estos resultados.',
  }, 'p3-2'),
  exercise(8, 'syn', 'Anuncio local y capacidad en ambos sentidos', 'dificil', {
    prompt: 'A anuncia MSS 900 B. B anuncia el MSS IPv4 habitual para su MTU efectiva local de 1200 B. Tras abrir la conexión, B → A tiene PMTU 1040 B y cabeceras IPv4 de 24 B y TCP de 28 B. A → B tiene PMTU 1100 B y cabeceras mínimas. Calcula el MSS anunciado por B, la carga máxima por sentido y el Total Length del datagrama de B a plena carga. Usa MSS efectivo de envío de RFC 9293 y desprecia otros límites.',
    hint: 'Calcula por separado el anuncio local y la limitación en cada sentido. El MSS de A se usa para los datos destinados a A.',
    fields: [
      bytes('MSS anunciado por B', 1160, 'El anuncio usa 1200 − 20 − 20 B.'),
      bytes('Datos máximos B → A', 888, 'min(900, 1040 − 40) es 900 B. Resta 4 + 8 B extra de las cabeceras reales.'),
      bytes('Datos máximos A → B', 1060, 'El mínimo entre 1160 y 1100 − 40 es 1060 B. Las cabeceras son mínimas.'),
      bytes('Total Length IPv4 B → A', 940, 'Agrega las cabeceras reales a la carga: 24 + 28 + 888.'),
    ],
    solution: 'B anuncia 1160 B. De B a A limita el MSS 900 B de A antes de descontar (24−20)+(28−20) = 12 B extra. B puede enviar 888 B y su IPv4 mide 940 B. De A a B limita la PMTU: min(1160, 1100−40) = 1060 B.',
  }),
];

const udpExercises = [
  exercise(1, 'udp', 'UDP Length 1000 en Ethernet', 'facil', {
    prompt: 'Un receptor ve UDP Length = 1000 en un datagrama IPv4 completo sin opciones. La Ethernet II de la captura tiene MTU 1500 B, no usa VLAN y la captura excluye FCS y preámbulo. Calcula los datos de aplicación, Total Length IPv4, Protocol IPv4 y bytes Ethernet capturados.',
    hint: 'UDP Length cuenta la cabecera UDP. Ethernet añade una cabecera de 14 B al datagrama que transporta.',
    fields: [bytes('Datos de aplicación', 992, 'UDP Length incluye 8 B de cabecera: 1000 − 8.'), bytes('Total Length IPv4', 1020, 'Añade la cabecera IPv4 de 20 B al datagrama UDP de 1000 B.'), number('Protocol IPv4 (valor numérico)', 17, 'IPv4 identifica UDP con Protocol 17.', ['17 (UDP)', '0x11']), bytes('Bytes Ethernet capturados', 1034, 'Añade 14 B Ethernet a 1020 B IP. La captura excluye el FCS.')],
    solution: 'UDP contiene 1000 − 8 = 992 B de aplicación. IPv4 tiene Total Length 20 + 1000 = 1020 B, Protocol 17, MF 0 y offset 0. La captura registra 14 + 1020 = 1034 B, sin FCS ni relleno.',
  }),
  exercise(2, 'udp', 'Deduce UDP a partir de IPv4 con opciones', 'media', {
    prompt: 'Un datagrama sin fragmentar muestra IPv4 Total Length = 744, IHL = 7 y Protocol = 17. Viaja en Ethernet II sin VLAN. Para el tamaño de trama incluye la cabecera Ethernet y el FCS de 4 B, y excluye preámbulo y separador. Averigua el tamaño de cabecera IPv4, UDP Length, los datos de aplicación y los bytes de trama.',
    hint: 'IHL se expresa en palabras de cuatro bytes. Retira cada envoltorio por separado.',
    fields: [bytes('Cabecera IPv4', 28, 'IHL 7 representa 7 × 4 bytes.'), bytes('UDP Length', 716, 'Resta 28 B de cabecera IPv4 a 744 B.'), bytes('Datos de aplicación', 708, 'Resta 8 B de cabecera UDP a 716 B.'), bytes('Longitud de trama con FCS', 762, '14 B de cabecera + 744 B de paquete + 4 B de FCS.')],
    solution: 'IHL de 7 significa 28 B. UDP Length es 744 − 28 = 716 B, y los datos de aplicación miden 716 − 8 = 708 B. La trama ocupa 14 + 744 + 4 = 762 B. No necesita relleno.',
  }),
  exercise(3, 'udp', 'Un datagrama que cabe justo', 'facil', {
    prompt: 'La MTU del enlace de salida es 1280 B. Una aplicación entrega 1252 B a UDP. IPv4 usa IHL = 5, DF=0 y no hay fragmentación anterior. Indica UDP Length, Total Length IPv4 y el valor de MF tras cruzar ese enlace.',
    hint: 'Solo se necesita dividir si Total Length supera el límite del enlace.',
    fields: [bytes('UDP Length', 1260, 'El mensaje gana 8 B de cabecera UDP.'), bytes('Total Length IPv4', 1280, 'IHL 5 añade 20 B al datagrama UDP.'), number('MF', 0, 'El tamaño coincide con la MTU, así que sale completo.', ['mf=0'])],
    solution: 'UDP Length = 1252 + 8 = 1260 B. Total Length = 1260 + 20 = 1280 B. Coincide con la MTU y cabe íntegro, con MF=0 y offset=0.',
  }),
  exercise(4, 'udp', 'Una trama mínima con relleno', 'media', {
    prompt: 'Una aplicación envía 6 B con UDP sobre IPv4 sin opciones. En Ethernet II sin VLAN se exigen al menos 46 B en el campo de datos Ethernet. Calcula UDP Length, Total Length IPv4, el relleno Ethernet y el tamaño de trama desde MAC destino hasta el final del FCS de 4 B. Excluye preámbulo y espacio entre tramas.',
    hint: 'El relleno completa el campo Ethernet. No forma parte de IPv4 ni de UDP.',
    fields: [bytes('UDP Length', 14, '6 B de datos + 8 B de cabecera UDP.'), bytes('Total Length IPv4', 34, '20 B de cabecera IP + 14 B de UDP.'), bytes('Relleno Ethernet', 12, 'El paquete IP ocupa 34 B. Faltan 46 − 34 B para el mínimo Ethernet.'), bytes('Longitud de trama con FCS', 64, 'La trama contiene 14 B de cabecera, 46 B de campo de datos y 4 B de FCS.')],
    solution: 'UDP Length = 14 B y Total Length IPv4 = 34 B. Se agregan 12 B de relleno Ethernet hasta llegar a 46 B de campo de datos. Se obtienen 14 + 46 + 4 = 64 B de trama. IPv4 sigue indicando 34 B.',
    source: `${sources.udp} Práctica 1, encapsulación Ethernet II.`,
  }),
  exercise(5, 'udp', 'UDP 1000 en un enlace con MTU 1000', 'media', {
    prompt: 'Un datagrama UDP Length 1000 va sobre IPv4 sin opciones por una salida con MTU 1000 B. DF=0. El router crea fragmentos sucesivos llenando al máximo los no finales. Completa Total Length de ambos fragmentos, offset del segundo en unidades de 8 B y MF de cada fragmento.',
    context: { headers: ['Fragmento', 'Total Length', 'Offset', 'MF'], rows: [['1', 'Por calcular', '0', 'Por calcular'], ['2', 'Por calcular', 'Por calcular', 'Por calcular']] },
    hint: 'Tras restar 20 B de IPv4, el primer fragmento necesita que su carga sea un múltiplo de ocho.',
    fields: [bytes('Fragmento 1 · Total Length', 996, 'La carga máxima alineada es 976 B. Añade 20 B de cabecera del fragmento.'), bytes('Fragmento 2 · Total Length', 44, 'Quedan 1000 − 976 = 24 B de carga. Añade 20 B de cabecera.'), number('Fragmento 2 · offset codificado', 122, 'Empieza tras 976 B de la carga original: 976 ÷ 8.'), number('Fragmento 1 · MF', 1, 'Hay más fragmentos después del primero.', ['mf=1']), number('Fragmento 2 · MF', 0, 'Es la última parte del datagrama.', ['mf=0'])],
    solution: 'La capacidad sin alineación es 980 B. El mayor múltiplo de 8 que cabe es 976, de modo que el primero mide 996 B, offset 0 y MF=1. Al segundo le corresponden 24 B de carga, Total Length 44 B, offset 122 y MF=0. Ambos conservan Protocol=17. La cabecera UDP de Length 1000 empieza en el primero.',
  }),
  exercise(6, 'udp', 'Completa tres filas de fragmentación', 'dificil', {
    prompt: 'Un UDP Length 1768 se envía con IPv4 IHL=5, DF=0 e Identification 4136. La MTU siguiente es 620 B. Los fragmentos no finales se llenan al máximo. Escribe Total Length y offset codificado de F2 y F3, y MF de F3. Asume que los fragmentos se numeran por posición en el datagrama original.',
    context: { headers: ['Fragmento', 'Identification', 'Total Length', 'Offset', 'MF'], rows: [['F1', '4136', '620 B', '0', '1'], ['F2', '4136', '—', '—', '1'], ['F3', '4136', '—', '—', '—']] },
    hint: 'La carga de F1 y F2 es la misma. F3 empieza donde terminan ambas cargas IP, sin contar sus cabeceras.',
    fields: [bytes('F2 · Total Length', 620, '620 − 20 = 600 B de carga. 600 ya es múltiplo de 8.'), number('F2 · offset codificado', 75, 'F2 empieza tras los primeros 600 B de carga: 600 ÷ 8.'), bytes('F3 · Total Length', 588, 'Quedan 1768 − 2 × 600 = 568 B. Añade la cabecera IP de 20 B.'), number('F3 · offset codificado', 150, 'F3 empieza tras 1200 B de carga: 1200 ÷ 8.'), number('F3 · MF', 0, 'F3 termina el datagrama.', ['mf=0'])],
    solution: 'Las cargas IPv4 son 600, 600 y 568 B. Los tamaños totales son 620, 620 y 588 B. Los offsets son 0, 75 y 150, y MF vale 1, 1 y 0. Identification 4136 y Protocol 17 se conservan en las tres cabeceras IPv4.',
  }),
  exercise(7, 'udp', 'DF impide el reenvío', 'media', {
    prompt: 'Un router recibe un datagrama con IPv4 sin opciones, DF=1 y UDP Length 1240. La única salida tiene MTU 1100 B. El paquete es unicast y se cumplen las condiciones para devolver el error ICMPv4 correspondiente. Indica el Total Length original, cuántos fragmentos de ese datagrama salen y el tipo y código de ICMPv4 (en campos separados).',
    hint: 'DF pide que el IPv4 no se fragmente. Busca qué aviso anuncia que se necesita fragmentación.',
    fields: [bytes('Total Length IPv4 original', 1260, 'UDP Length 1240 más los 20 B de cabecera IPv4.'), number('Fragmentos de ese datagrama que salen', 0, 'No cabe y DF impide partirlo. El mensaje ICMP es un paquete distinto.'), number('Tipo ICMPv4 de respuesta', 3, 'Es un mensaje ICMPv4 de destino inalcanzable.'), number('Código ICMPv4 de respuesta', 4, 'Dentro de tipo 3, el código 4 señala fragmentación necesaria con DF.')],
    solution: 'El datagrama original mide 20 + 1240 = 1260 B. Como no cabe en 1100 B y DF=1, el router lo descarta y no reenvía ningún fragmento. Devuelve ICMPv4 tipo 3, código 4 bajo las condiciones declaradas.',
    source: `${sources.udp} RFC 1191 §2.`,
  }),
  exercise(8, 'udp', 'Reconstruye el tamaño a partir del último fragmento', 'dificil', {
    prompt: 'El último fragmento de un datagrama UDP original tiene IHL=5, Total Length=268, Protocol=17, MF=0 y Fragment Offset=97 en unidades de 8 B. Todos los fragmentos pertenecen a un único datagrama bien formado que finalmente se reensambla. La longitud UDP coincide con la carga IPv4 reensamblada. Calcula la posición inicial de este fragmento en bytes, UDP Length original, datos de aplicación y si la cabecera UDP empieza en este último fragmento.',
    hint: 'Una vez en bytes, el offset indica el comienzo del último fragmento. Su carga termina donde termina la carga original.',
    fields: [bytes('Posición inicial del fragmento en bytes', 776, 'Offset 97 representa 97 × 8 B.'), bytes('UDP Length original', 1024, 'Este fragmento aporta 268 − 20 = 248 B. La carga original ocupa 776 + 248.'), bytes('Datos de aplicación originales', 1016, 'El datagrama UDP reconstruido tiene una única cabecera de 8 B.'), field('¿Empieza aquí la cabecera UDP? (sí o no)', ['No'], 'La cabecera UDP comienza en el offset cero de la carga IPv4 original.')],
    solution: 'El fragmento comienza en el byte 776 y lleva 248 B. La carga original, y por tanto UDP Length, mide 1024 B. La aplicación recibe 1016 B tras excluir la cabecera UDP de 8 B, situada al inicio del primer fragmento.',
  }),
  exercise(9, 'udp', 'Opciones IPv4 presentes solo en el primer fragmento', 'dificil', {
    prompt: 'UDP Length es 1304 B. Un router fragmenta IPv4 con DF=0 por MTU 620 B. El primero conserva dos palabras extra de opciones y tiene cabecera IPv4 de 28 B. El enunciado fija que esas opciones no se copian: las cabeceras de los fragmentos siguientes son de 20 B. Se llenan al máximo los no finales. Calcula la carga del primero, el offset codificado de F2 y F3, y el Total Length de F3.',
    context: { headers: ['Fragmento', 'Cabecera IPv4'], rows: [['F1', '28 B'], ['F2', '20 B'], ['F3', '20 B']] },
    hint: 'Resta en cada fila el tamaño de su propia cabecera. Los offsets acumulan solo cargas de fragmentos anteriores.',
    fields: [bytes('F1 · carga IPv4', 592, '620 − 28 B ya es múltiplo de 8.'), number('F2 · offset codificado', 74, 'F2 comienza después de 592 B de carga: 592 ÷ 8.'), number('F3 · offset codificado', 149, 'F2 añade 600 B. F3 comienza tras (592 + 600) ÷ 8.'), bytes('F3 · Total Length', 132, 'Quedan 1304 − 592 − 600 = 112 B. Añade los 20 B de cabecera de F3.')],
    solution: 'F1 lleva 592 B de carga y F2, 600 B. Los dos miden 620 B y tienen MF=1. F2 comienza en offset 74. F3 empieza en offset 149, lleva 112 B y mide 132 B con MF=0. Solo se cuenta una cabecera UDP en el original.',
  }),
];

const client = '192.0.2.10';
const server = '198.51.100.20';

function tcpCapture({ mode, seq, ack = '—', data = 0, ipHeader = 20, tcpHeader = 20, total = ipHeader + tcpHeader + data, flags, source = client, destination = server, sport = 49162, dport = 8080, hiddenData = false }) {
  return {
    title: `Wireshark simulado · numeración ${mode}`,
    columns: ['N.º', 'Origen', 'Destino', 'Protocolo', 'Información'],
    rows: [['1', source, destination, 'TCP', `${sport} → ${dport} [${flags}] Seq=${seq} Ack=${ack} Len=${hiddenData ? '—' : data}`]],
    layers: [
      { title: 'Internet Protocol Version 4', fields: [['Header Length (IHL)', `${ipHeader} B (${ipHeader / 4} palabras)`], ['Total Length', `${total} B`], ['Protocol', 'TCP (6)'], ['Fragment Offset', '0'], ['More Fragments', '0']] },
      { title: 'Transmission Control Protocol', fields: [['Source Port', String(sport)], ['Destination Port', String(dport)], ['Sequence Number', String(seq)], ['Acknowledgment Number', String(ack)], ['TCP Segment Len', hiddenData ? '—' : `${data} B`], ['Header Length', `${tcpHeader} B (Data Offset ${tcpHeader / 4})`], ['Flags', flags]] },
    ],
  };
}

function tcpConversation(rows, mode = 'relativa') {
  return {
    title: `Wireshark simulado · conversación TCP con numeración ${mode}`,
    columns: ['N.º', 'Sentido', 'Flags', 'Sequence Number', 'Acknowledgment Number', 'TCP Segment Len'],
    rows,
    layers: [],
  };
}

const ackExercises = [
  exercise(1, 'ack', 'Reconoce el SYN inicial', 'facil', {
    prompt: 'La captura usa numeración relativa. El SYN inicial llega sin datos a un B que escucha. B envía SYN/ACK. Indica el Acknowledgment Number relativo de B y sus puertos de origen y destino, en ese orden.',
    capture: tcpCapture({ mode: 'relativa', seq: 0, flags: 'SYN', tcpHeader: 24 }),
    hint: 'SYN ocupa una posición. Los puertos se invierten al cambiar el sentido.',
    fields: [number('ACK relativo de B', 1, 'B confirma la posición del SYN y espera la siguiente: 0 + 1.'), number('Puerto origen de B', 8080, 'El destino del SYN pasa a ser el origen de la respuesta.'), number('Puerto destino de B', 49162, 'El origen del SYN pasa a ser el destino de la respuesta.')],
    solution: 'El SYN de A consume una posición aunque tcp.len sea 0. En SYN/ACK, B escribe ACK relativo 1 y envía desde 8080 hacia 49162.',
  }),
  exercise(2, 'ack', 'Una captura con datos y un ACK en la misma cabecera', 'facil', {
    prompt: 'A envía a B el segmento ilustrado. Los valores son absolutos. B recibe los bytes en orden, no hay huecos ni datos posteriores guardados y después confirma este segmento. Calcula el primer y último número de sus bytes de aplicación y el ACK absoluto que B pondrá en la respuesta.',
    capture: tcpCapture({ mode: 'absoluta', seq: 24000, ack: 15100, data: 310, flags: 'PSH, ACK' }),
    hint: 'Usa Sequence Number del segmento recibido para sus propios datos. Su Acknowledgment Number describe el sentido contrario.',
    fields: [number('Primer byte de A', 24000, 'SEQ señala el primer byte del segmento cuando SYN está desactivado.'), number('Último byte de A', 24309, 'Con 310 bytes, el último está a 309 posiciones del primero.'), number('ACK absoluto de B', 24310, 'ACK indica el siguiente byte esperado, 24000 + 310.')],
    solution: 'Los 310 bytes de A empiezan en 24000 y llegan a 24000 + 310 − 1 = 24309. El ACK de B es 24310. El ACK 15100 que A llevaba era una confirmación de bytes del sentido B → A.',
  }),
  exercise(3, 'ack', 'Un ACK puro en ventana', 'facil', {
    prompt: 'La conexión está establecida y B espera el SEQ 4521 de A. Recibe este ACK puro válido: está en ventana, contiene un ACK aceptable, no transporta datos y no tiene SYN ni FIN. Indica cuánto avanza el siguiente SEQ esperado de A, cuál queda siendo y si B tiene que emitir de inmediato otro ACK únicamente por haber recibido este.',
    capture: tcpCapture({ mode: 'absoluta', seq: 4521, ack: 7130, flags: 'ACK' }),
    hint: 'Un campo ACK y una respuesta ACK son conceptos distintos. Identifica si se recibió algo que ocupe espacio de secuencia.',
    fields: [number('Incremento del siguiente SEQ esperado', 0, 'Un ACK puro válido no consume posiciones de secuencia.'), number('Siguiente SEQ esperado de A', 4521, 'Como no hubo consumo de secuencia, B sigue esperando el mismo valor.'), field('¿B debe responder con otro ACK? (sí o no)', ['No', 'No requiere ACK', 'Sin respuesta'], 'Una confirmación pura válida no exige otra confirmación por el solo hecho de recibirse.')],
    solution: 'El segmento no contiene datos ni SYN/FIN. El avance es 0, B sigue esperando 4521 y no se genera en condiciones normales un ACK de ese ACK puro. Si B enviara más tarde un segmento con ACK por otro motivo y no hubieran llegado más bytes, seguiría indicando 4521.',
  }),
  exercise(4, 'ack', 'Cierre de un sentido sin datos', 'media', {
    prompt: 'B recibe en orden el FIN/ACK de A mostrado en esta captura absoluta. No hay huecos ni datos posteriores. B confirma el FIN sin cerrar todavía su propio sentido de envío. Calcula el ACK de B y la única bandera que lleva esa confirmación sin datos.',
    capture: tcpCapture({ mode: 'absoluta', seq: 22100, ack: 600, flags: 'FIN, ACK' }),
    hint: 'FIN consume una posición. B puede confirmar el cierre de A sin enviar todavía su propio FIN.',
    fields: [number('ACK absoluto de B', 22101, 'SEQ 22100 más un FIN sin datos da 22101.'), field('Bandera activa en esta respuesta', ['ACK', '[ACK]'], 'La respuesta solo confirma. El enunciado especifica que no cierra el otro sentido.')],
    solution: 'Los datos miden 0 B y FIN ocupa una posición. B emite ACK con Acknowledgment Number 22100 + 1 = 22101. Su propio FIN podrá llegar después.',
  }),
  exercise(5, 'ack', 'Datos y FIN en un solo segmento', 'media', {
    prompt: 'A envía el último bloque de datos y su FIN al mismo tiempo. B lo recibe en orden, sin huecos ni datos posteriores ya almacenados. Total Length IPv4 es el del datagrama completo. Usa la captura absoluta para calcular la carga TCP y el ACK absoluto de B.',
    capture: tcpCapture({ mode: 'absoluta', seq: 5000, ack: 230, total: 196, ipHeader: 24, tcpHeader: 32, flags: 'FIN, PSH, ACK', hiddenData: true }),
    hint: 'Resta las dos cabeceras a Total Length y suma al SEQ tanto la carga como la posición de FIN.',
    fields: [bytes('Datos TCP', 140, 'Total Length 196 menos 24 de IPv4 y 32 de TCP deja 140 B.'), number('ACK absoluto de B', 5141, 'B confirma 140 bytes y un FIN: 5000 + 140 + 1.')],
    solution: 'La carga es 196 − 24 − 32 = 140 B. Sus bytes van de 5000 a 5139. FIN ocupa la posición 5140. B confirma todo con ACK 5141.',
  }),
  exercise(6, 'ack', 'Separa opciones de IPv4 y TCP de los datos', 'media', {
    prompt: 'El paquete IPv4 no está fragmentado. La captura absoluta oculta TCP Segment Len, pero conserva las dos cabeceras. B recibe en orden, sin huecos ni bytes posteriores almacenados, y confirma el bloque. Calcula cuántos bytes de datos TCP contiene y el ACK de B.',
    capture: tcpCapture({ mode: 'absoluta', seq: 6500, ack: 2020, total: 1120, ipHeader: 28, tcpHeader: 36, flags: 'ACK', hiddenData: true }),
    hint: 'IHL y Data Offset expresan palabras de cuatro bytes. Ambos encabezados ocupan espacio aunque no sean datos TCP.',
    fields: [bytes('Datos TCP', 1056, 'IHL 7 y Data Offset 9 dan 28 B y 36 B. Resta ambos de 1120.'), number('ACK absoluto de B', 7556, 'El segmento no lleva SYN ni FIN. B suma los 1056 bytes a SEQ 6500.')],
    solution: 'IPv4 ocupa 7×4 = 28 B y TCP, 9×4 = 36 B. Quedan 1120 − 28 − 36 = 1056 B de datos. El ACK esperado es 6500 + 1056 = 7556.',
  }),
  exercise(7, 'ack', 'Completa la apertura relativa y pásala a absoluta', 'media', {
    prompt: 'Las tres filas forman una apertura TCP sin datos. Las bases absolutas son 700000 para A y 300000 para B. En la tabla se ve numeración relativa. Calcula el ACK relativo de la fila 2, el SEQ y ACK relativos de la fila 3 y el ACK absoluto de esta última hacia B.',
    capture: tcpConversation([['1', 'A → B', 'SYN', '0', '—', '0'], ['2', 'B → A', 'SYN, ACK', '0', '—', '0'], ['3', 'A → B', 'ACK', '—', '—', '0']]),
    hint: 'Cada sentido tiene su propia base. El ACK de un emisor usa la base de la secuencia del otro extremo.',
    fields: [number('Fila 2 · ACK relativo', 1, 'B confirma el SYN relativo 0 de A, que consume una posición.'), number('Fila 3 · SEQ relativo', 1, 'A consumió una posición antes de enviar este ACK.'), number('Fila 3 · ACK relativo', 1, 'A confirma el SYN relativo 0 de B.'), number('Fila 3 · ACK absoluto', 300001, 'El ACK de A reconoce el espacio de secuencia de B: 300000 + 1.', ['300 001', '300.001'])],
    solution: 'En la fila 2, SEQ de B es 0 y ACK de B es 1, porque confirma el SYN de A. A ya consumió su propio SYN y en la fila 3 usa SEQ 1. También usa ACK 1 para reconocer el SYN de B. Ese ACK equivale a 300001 en numeración absoluta.',
  }),
  exercise(8, 'ack', 'Un único ACK para dos bloques en orden', 'media', {
    prompt: 'En esta conexión establecida, A envía dos bloques consecutivos. B recibe ambos en orden, sin huecos ni nada posterior, y espera a tener ambos para emitir una sola confirmación. Usa la numeración absoluta. Completa el SEQ del segundo bloque y el ACK acumulativo de B.',
    capture: tcpConversation([['1', 'A → B', 'ACK', '11000', '6000', '220'], ['2', 'A → B', 'ACK', '—', '6000', '180'], ['3', 'B → A', 'ACK', '6000', '—', '0']], 'absoluta'),
    hint: 'El segundo bloque empieza justo después del primero. El ACK acumulativo apunta al primer byte todavía ausente.',
    fields: [number('Fila 2 · SEQ de A', 11220, 'El primer bloque ocupa 220 posiciones desde 11000.'), number('Fila 3 · ACK de B', 11400, 'Ya llegaron 220 + 180 bytes consecutivos desde SEQ 11000.')],
    solution: 'El segundo bloque tiene SEQ 11000 + 220 = 11220. De ese punto llegan 180 B más. B reconoce los 400 bytes contiguos con ACK 11400. El siguiente byte de B sigue siendo 6000, porque este ACK sin carga no consume secuencia.',
  }),
  exercise(9, 'ack', 'El ACK se detiene ante un hueco', 'dificil', {
    prompt: 'B espera el byte absoluto 3500 de A. La captura registra el orden de llegada. B guarda el primer segmento fuera de orden, después llega el otro y los dos quedan contiguos. Suponemos que B emite un ACK tras cada llegada. Calcula ambos ACK y el tamaño del hueco tras el primer segmento.',
    capture: tcpConversation([['1', 'A → B', 'ACK', '3600', '2000', '130'], ['2', 'A → B', 'ACK', '3500', '2000', '100']], 'absoluta'),
    hint: 'Un ACK acumulativo sigue indicando el primer byte ausente, aunque el receptor guarde datos que llegaron más allá.',
    fields: [number('ACK tras la primera llegada', 3500, 'B aún no tiene los bytes 3500–3599.'), number('ACK tras la segunda llegada', 3730, 'Los bytes 3500–3729 ya forman un bloque continuo.'), bytes('Tamaño del hueco inicial', 100, 'El intervalo ausente empieza en 3500 y termina justo antes de 3600.')],
    solution: 'Al recibir SEQ 3600, falta el intervalo 3500–3599 de 100 B, así que ACK queda en 3500. Cuando llega ese intervalo, el receptor puede confirmar ambos bloques: 3500 + 100 + 130 = 3730.',
  }),
  exercise(10, 'ack', 'Vuelta al cero en SEQ absoluto', 'dificil', {
    prompt: 'La secuencia absoluta TCP usa 32 bits sin signo. B espera el SEQ mostrado, recibe en orden el bloque de la captura y no guardaba datos posteriores. Sin SYN ni FIN, calcula el SEQ absoluto del último byte del bloque y el ACK absoluto que responde B. Escribe ambos números en decimal.',
    capture: tcpCapture({ mode: 'absoluta', seq: 4294967280, ack: 1200, data: 48, flags: 'ACK' }),
    hint: 'Al pasar de 4 294 967 295, el contador vuelve a cero. ACK señala la posición que sigue al último byte.',
    fields: [number('SEQ absoluto del último byte', 31, 'Tras las primeras 16 posiciones, la numeración vuelve a cero. Las otras 32 posiciones incluyen 0–31.'), number('ACK absoluto de B', 32, 'La suma 4 294 967 280 + 48 excede 2³² por 32.')],
    solution: 'Entre 4 294 967 280 y 4 294 967 295 caben 16 bytes. De los 48 totales quedan otros 32, numerados de 0 a 31. B espera el valor 32 y lo indica en ACK.',
  }),
  exercise(11, 'ack', 'De la apertura al cierre en ambos sentidos', 'dificil', {
    prompt: 'Completa las cinco casillas numeradas en esta conversación TCP. Cada lado abre con SEQ relativo 0. Los datos se entregan en orden y se confirman según muestra la captura. El cierre de cada sentido se hace por separado. No hay otros segmentos ni huecos.',
    capture: tcpConversation([
      ['1', 'A → B', 'SYN', '0', '—', '0'], ['2', 'B → A', 'SYN, ACK', '0', '1', '0'], ['3', 'A → B', 'ACK', '1', '1', '0'],
      ['4', 'A → B', 'PSH, ACK', '1', '1', '240'], ['5', 'B → A', 'PSH, ACK', '1', '(a)', '55'], ['6', 'A → B', 'FIN, ACK', '(b)', '(c)', '0'],
      ['7', 'B → A', 'ACK', '56', '(d)', '0'], ['8', 'B → A', 'FIN, ACK', '56', '242', '0'], ['9', 'A → B', 'ACK', '242', '(e)', '0'],
    ]),
    hint: 'Anota un contador por sentido. Suma datos, SYN y FIN en la columna del emisor. El ACK mira siempre la columna del receptor de ese ACK.',
    fields: [number('(a) · ACK de la fila 5', 241, 'B confirma el bloque de A desde 1 con 240 bytes.'), number('(b) · SEQ de la fila 6', 241, 'A empieza el FIN después de sus 240 bytes, desde 1.'), number('(c) · ACK de la fila 6', 56, 'A ya recibió los 55 bytes de B desde SEQ 1.'), number('(d) · ACK de la fila 7', 242, 'B confirma el FIN de A en la posición 241.'), number('(e) · ACK de la fila 9', 57, 'A confirma el FIN de B, que usó SEQ 56.')],
    solution: 'Tras los SYN, ambos contadores van en 1. A envía 240 B y pasa a 241. B confirma 241 y envía 55 B, por lo que su próximo SEQ es 56. A confirma 56 y envía FIN con SEQ 241, que B reconoce con 242. El ACK puro de B no avanza su SEQ. Su FIN parte de 56. El último ACK de A vale 57.',
  }),
  exercise(12, 'ack', 'Una retransmisión ya confirmada', 'dificil', {
    prompt: 'B espera el SEQ absoluto 900 de A. A retransmite el segmento antiguo que aparece en esta captura. B ya recibió su contenido y sigue esperando 900, sin ningún dato posterior almacenado. Si B reitera el ACK acumulativo al detectar el duplicado, indica el final exclusivo del bloque retransmitido, el ACK de B y el SEQ de ese ACK. B tiene como SEQ de envío actual el valor 321 y responde sin datos.',
    capture: tcpCapture({ mode: 'absoluta', seq: 760, ack: 321, data: 80, flags: 'ACK' }),
    hint: 'Localiza el intervalo retransmitido. El primero que falta es el siguiente esperado por B, aunque la última captura muestre un segmento anterior.',
    fields: [number('Posición posterior al último byte del segmento', 840, 'El rango comienza en 760 y el final exclusivo es 760 + 80.'), number('ACK acumulativo de B', 900, 'B ya recibió todo el bloque antiguo y su primer byte pendiente sigue siendo 900.'), number('SEQ de la respuesta de B', 321, 'El SEQ de la respuesta pertenece a B y vale su contador de envío actual.')],
    solution: 'La retransmisión contiene los bytes 760–839. Se sitúa por completo por debajo de lo que B ya confirmó. Bajo el supuesto indicado, B repite ACK 900 y escribe su SEQ actual 321 en un ACK sin carga.',
  }),
];

export const specificTransport = [
  {
    id: 'syn-mss',
    title: titles.syn,
    description: 'Decide si habrá SYN/ACK, RST/ACK o silencio. Separa el MSS anunciado del espacio real para datos.',
    concepts: ['TCP', 'puerto', 'SYN', 'ACK', 'RST', 'MTU', 'MSS', 'PMTU'],
    sections: [
      { title: 'Qué intenta hacer un SYN', body: 'TCP transporta un flujo ordenado de bytes entre aplicaciones. Una IP identifica un extremo de red; un puerto TCP identifica un punto de comunicación dentro de ese extremo. Un servicio que espera solicitudes tiene un puerto en escucha. Para iniciar una conversación, el cliente envía SYN, una bandera de la cabecera que propone su número inicial de secuencia. ACK marca que el campo de reconocimiento es válido. RST rechaza o reinicia una comunicación en condiciones concretas.' },
      { title: 'La respuesta depende del estado del puerto', body: 'Si llega un SYN inicial unicast, con ACK desactivado, a un servicio que escucha y acepta, el servidor devuelve SYN/ACK. El cliente termina la apertura habitual con ACK. Si llega al TCP de un puerto cerrado y sin conexión previa, devuelve RST/ACK. Si un filtro descarta el SYN silenciosamente antes de TCP, no se observa respuesta a ese SYN. Si el enunciado solo da un puerto X y una MTU, falta información para escoger una única respuesta.' },
      { title: 'Cómo calcular el anuncio MSS', body: 'La MTU limita el tamaño del datagrama IP sobre el enlace. MSS expresa el máximo de datos TCP, en bytes, anunciado por el receptor mediante una opción en su SYN o SYN/ACK. Con IPv4, se descuentan los 20 B fijos de IPv4 y los 20 B fijos de TCP a la MTU efectiva local usada para anunciar. Las opciones del propio SYN aumentan su cabecera real. Para calcular lo que anuncia, solo cuentan las partes fijas de ambas cabeceras.' },
      { title: 'Cuántos datos caben de verdad', body: 'La PMTU es el menor tamaño que admite el camino en el sentido de envío. Con IPv4 y sin otros límites, calcula el mínimo entre el MSS anunciado por el receptor y la PMTU menos 40 B. Si este paquete lleva opciones, resta después los bytes en que las dos cabeceras reales exceden esos 40 B. El valor anunciado no se vuelve a negociar porque cambie la PMTU. Las ventanas y la aplicación pueden hacer que un segmento práctico lleve menos datos.' },
    ],
    procedure: [
      'Comprueba que es un SYN inicial, unicast y que llega a la pila TCP, o identifica el filtrado descrito.',
      'Si se acepta, responde SYN/ACK. Si TCP lo recibe en puerto cerrado, RST/ACK. Si se descarta silenciosamente, no hay respuesta.',
      'Para el MSS anunciado de quien responde con opción MSS, usa MTU efectiva local − 20 IPv4 − 20 TCP.',
      'Para un paquete de datos, toma MSS del receptor, PMTU de esa dirección y cabeceras reales. Descuenta los bytes de opciones al límite calculado con cabeceras mínimas.',
    ],
    example: {
      prompt: 'Un SYN llega a un puerto abierto de un equipo IPv4 con MTU efectiva local de 1000 B. Ambas partes anuncian un MSS de 960 B. Para un paquete de datos posterior, la PMTU del sentido de envío es de 920 B y TCP usa 32 B de cabecera. IPv4 tiene 20 B. Calcula la respuesta inicial, el MSS anunciado y la carga efectiva posterior.',
      steps: ['El puerto escucha y acepta. Responde SYN/ACK.', 'El anuncio a partir de la MTU local es 1000 − 20 − 20 = 960 B.', 'La dirección de datos tiene un límite fijo menor: min(960, 920 − 40) = 880 B. Descuenta 12 B extra de TCP para ese paquete.'],
      answer: 'Respuesta SYN/ACK. MSS anunciado 960 B. Caben como máximo 868 B de datos en el paquete descrito.',
    },
    traps: ['La MTU por sí sola no indica el estado del puerto.', 'Un RST/ACK carece de SYN y no anuncia MSS.', 'Un silencio solo apoya el descarte cuando se conoce el supuesto. Una captura sin respuesta no permite distinguir por sí sola pérdida, filtrado o problemas de conectividad.', 'Las cabeceras reales se usan para la carga efectiva. El MSS se anuncia con los tamaños fijos.'],
    cheat: ['SYN inicial que TCP acepta → SYN/ACK. Puerto cerrado que recibe el SYN → RST/ACK. Descarte silencioso explícito → sin respuesta.', 'SYN inicia sincronización, ACK confirma una posición esperada, FIN termina un sentido y RST rechaza o reinicia según el estado.', 'IPv4 fijo: 20 B. TCP fijo: 20 B. MSS anunciado con MTU 1000 = 960 B.', 'IPv4: techo para datos = min(MSS del receptor, PMTU − 40) − bytes extra de opciones, con los supuestos de esta preparación.'],
    source: sources.syn,
    questionIds: refs(13, 28, 29, 36, 37, 38, 39, 40, 41, 45, 48),
    exercises: synExercises,
  },
  {
    id: 'udp-ip',
    title: titles.udp,
    description: 'Calcula longitudes desde la aplicación hasta Ethernet, y completa los campos de los fragmentos IPv4.',
    concepts: ['UDP', 'UDP Length', 'IHL', 'Total Length', 'Protocol', 'Ethernet II', 'MTU', 'DF', 'MF', 'Fragment Offset'],
    sections: [
      { title: 'Tres envoltorios, tres tamaños', body: 'UDP añade una cabecera de 8 B al mensaje de la aplicación. Su campo Length cuenta cabecera y mensaje. IPv4 añade su propia cabecera. IHL da su tamaño en palabras de cuatro bytes, con 5 palabras o 20 B como mínimo. Total Length cuenta cabecera y carga de ese datagrama o fragmento IPv4. En IPv4, Protocol 17 identifica UDP.' },
      { title: 'La longitud que aparece en Ethernet', body: 'Ethernet II sin VLAN añade una cabecera de 14 B. Para la longitud de trama con FCS se añaden otros 4 B. Una captura puede excluir ese FCS. La trama puede necesitar relleno para que su campo de datos llegue a 46 B. El relleno permanece fuera de las longitudes de IPv4 y UDP. Lee el enunciado para saber si pide la longitud de captura o la longitud de trama y qué campo se incluye.' },
      { title: 'Cuándo se divide IPv4', body: 'Si el datagrama cabe en la MTU del enlace, puede pasar entero. Si supera la MTU y DF vale 0, un router IPv4 puede dividirlo. Cada fragmento tiene su cabecera IPv4 y su propio Total Length. MF indica que quedan fragmentos; el último tiene MF 0. Fragment Offset indica el comienzo de la carga de ese fragmento respecto de la original, en unidades de 8 B. Los no finales necesitan una cantidad de carga múltiplo de 8.' },
      { title: 'Qué queda visible en cada fragmento', body: 'El primer fragmento comienza con la cabecera UDP original. Su UDP Length sigue reflejando el datagrama UDP entero. Los otros fragmentos conservan Protocol 17 en sus cabeceras IPv4 y no incorporan otra cabecera UDP. Si DF vale 1 y el paquete no cabe, no se fragmenta ni puede salir por ese enlace. Un router que cumpla las condiciones indicadas puede devolver ICMPv4 tipo 3, código 4.' },
    ],
    procedure: [
      'Dibuja datos de aplicación dentro de UDP, IPv4 y Ethernet. Escribe el tamaño que suma cada capa.',
      'Pasa IHL a bytes. Usa UDP Length − 8 para calcular los datos de aplicación y añade la cabecera IPv4 para obtener Total Length del datagrama intacto.',
      'Compara el Total Length intacto con la MTU. Si hay fragmentación, limita la carga de cada fragmento con su cabecera propia y aplica el múltiplo de 8 a los no finales.',
      'Divide la carga acumulada anterior entre 8 para el campo Offset. Coloca MF=0 en el último y Protocol=17 en todos. Añade Ethernet únicamente si te piden la trama.',
    ],
    example: {
      prompt: 'Un UDP Length de 1000 viaja en IPv4 sin opciones sobre Ethernet II sin VLAN. La MTU es 1500 B y la captura excluye FCS y preámbulo. ¿Qué tamaños y campos verías?',
      steps: ['UDP reserva 8 B para la cabecera. Los datos de aplicación son 1000 − 8 = 992 B.', 'IPv4 añade 20 B. El Total Length de 1020 B cabe en la MTU y queda en un solo datagrama.', 'En la cabecera IP se lee Protocol 17, MF 0 y offset 0. Ethernet añade 14 B a los 1020 B del paquete IP.'],
      answer: 'Datos 992 B, IPv4 Total Length 1020 B, Protocol 17 y captura Ethernet de 1034 B.',
    },
    traps: ['UDP Length incluye 8 B de cabecera UDP.', 'Total Length IPv4 excluye cabeceras y relleno de Ethernet.', 'El offset se codifica en unidades de 8 B; sumar el Total Length del fragmento anterior cuenta indebidamente su cabecera.', 'UDP Length puede superar el Total Length del primer fragmento cuando solo parte de UDP cabe en él.'],
    cheat: ['UDP Length = 8 B + datos. IPv4 intacto: Total Length = 4 × IHL + UDP Length. UDP se identifica con Protocol 17.', 'UDP Length 1000 e IHL 5 → aplicación 992 B e IPv4 1020 B. Ethernet II sin VLAN: 1034 B sin FCS o 1038 B con FCS.', 'Fragmentación: redondea la carga no final al múltiplo de 8 que quepa. Offset = carga anterior ÷ 8. MF 1 salvo en el último.', 'Solo el primero empieza con la cabecera UDP. Si no cabe y DF=1, el router descarta el datagrama.'],
    source: sources.udp,
    questionIds: refs(52, 53, 54, 55, 56, 57, 58, 59, 60, 63, 64),
    exercises: udpExercises,
  },
  {
    id: 'tcp-ack',
    title: titles.ack,
    description: 'Lee capturas simuladas, calcula el siguiente número esperado y sigue conversaciones en ambos sentidos.',
    concepts: ['número de secuencia', 'ACK acumulativo', 'datos TCP', 'SYN', 'FIN', 'ACK puro', 'IHL', 'Data Offset', 'numeración relativa y absoluta'],
    sections: [
      { title: 'Un contador por cada sentido', body: 'TCP numera los bytes de su flujo. El equipo A lleva un contador de lo que envía y B lleva otro para su propio envío. En un segmento con datos y sin SYN, SEQ indica la posición de su primer byte. El campo Acknowledgment Number, cuando se activa la bandera ACK, indica el primer byte aún esperado del sentido contrario. Un ACK 301 indica que se ha recibido todo el tramo consecutivo hasta 300.' },
      { title: 'Datos, SYN y FIN ocupan posiciones', body: 'Si el segmento entra justo donde se esperaba, sin huecos ni datos posteriores previamente guardados, el siguiente esperado se calcula así: ACK = SEQ + datos TCP + SYN + FIN. SYN y FIN aportan 1 cada uno si están activos. Si el contador absoluto alcanza 2³², vuelve a cero. La bandera ACK por sí sola no consume secuencia. Un ACK puro válido en ventana no requiere que el receptor genere otro ACK por recibirlo.' },
      { title: 'Lee los campos correctos en Wireshark', body: 'Busca Sequence Number, TCP Segment Len, Header Length y Flags en la sección TCP. El Acknowledgment Number del segmento recibido pertenece al otro sentido. Para calcular datos cuando tcp.len no se muestra, resta ambas cabeceras a Total Length del datagrama IPv4 completo: datos TCP = Total Length − 4 × IHL − 4 × Data Offset. El tamaño Ethernet no sirve directamente para esa resta.' },
      { title: 'Modo de numeración y huecos', body: 'Wireshark puede mostrar SEQ y ACK relativos a la base de cada sentido, a menudo con SYN relativo 0 si se observa el inicio. En una captura absoluta, se leen números originales de 32 bits. Mantén el mismo modo todo el cálculo. Si llegan datos fuera de orden, el ACK acumulativo espera el primer hueco. En cuanto todos los bytes sean contiguos, puede avanzar también sobre los datos posteriores que se habían guardado.' },
    ],
    procedure: [
      'Anota el sentido del segmento, los puertos y si estás leyendo números relativos o absolutos.',
      'Identifica SEQ, carga TCP y banderas SYN/FIN. Obtén la carga restando cabeceras si solo tienes la longitud IPv4 completa.',
      'Si llega donde corresponde y sin bytes posteriores guardados, suma SEQ, datos y posiciones de SYN y FIN; reduce módulo 2³² en absoluto.',
      'Si hay un hueco, localiza el primer byte ausente. Si solo llega un ACK puro válido, no inventes una respuesta. Si hay varios segmentos, conserva dos contadores para no mezclar sentidos.',
    ],
    example: {
      prompt: 'Una captura absoluta muestra A → B con SEQ 4100, ACK 700, FIN y ACK activos, IPv4 Total Length 112, IHL 6 y Data Offset 8. B recibe en orden sin huecos ni datos posteriores y responde. ¿Cuál es su ACK?',
      steps: ['Cabeceras: IPv4 de 24 B y TCP de 32 B. El segmento transporta 112 − 24 − 32 = 56 B.', 'Sus datos ocupan posiciones de 4100 a 4155. FIN ocupa la posición 4156.', 'El ACK 700 de A confirmaba el otro sentido. El siguiente valor que B espera de A es 4157.'],
      answer: 'B envía ACK 4157.',
    },
    traps: ['No sumes el campo ACK de entrada al SEQ de entrada. Son contadores de sentidos distintos.', 'TCP Segment Len excluye ambas cabeceras. Un SYN de Len 0 sí consume una posición.', 'Un ACK acumulativo no avanza sobre un hueco, ni reinicia el contador cuando llega un duplicado antiguo.', 'No conviertas el valor que quedaría como próximo esperado en un ACK que necesariamente se enviará.'],
    cheat: ['En orden y sin bytes posteriores guardados: ACK = SEQ + datos TCP + SYN + FIN. Cada SYN o FIN activo suma 1.', 'Ejemplo: SEQ 4100, 56 B y FIN → ACK 4157. ACK puro válido: 0 posiciones y sin otro ACK por el solo hecho de recibirlo.', 'Datos TCP = IPv4 Total Length − 4 × IHL − 4 × Data Offset, usando el datagrama IPv4 completo.', 'En una traza completa usa dos contadores. El relativo se mide desde el inicio de su sentido. Conserva el primer byte ausente como ACK acumulativo.'],
    source: sources.ack,
    questionIds: refs(14, 15, 16, 17, 18, 19, 20, 21, 23, 26, 27, 31, 33, 34),
    exercises: ackExercises,
  },
];
