import * as p3 from './practica3.js';
import * as p4 from './practica4.js';

export const topics = [...p3.topics, ...p4.topics];
export const questions = [...p3.questions, ...p4.questions];
export const exercises = [...p3.exercises, ...p4.exercises];
export const flashcards = [...p3.flashcards, ...p4.flashcards];
export const glossary = [...new Map([...p3.glossary, ...p4.glossary].map(entry => [entry.term.toLowerCase(), entry])).values()];
export const topicName = id => topics.find(topic => topic.id === id)?.title ?? id;

export const courseSources = [
  ['Práctica 3', 'Practica3.pdf y REDES2627-P3S1, P3S2 y P3S3.'],
  ['Práctica 4', 'Practica4.pdf, REDES2627-P4S1, P4S2, P4S3 y el ejemplo de tabla de encaminamiento de P4S2.'],
  ['Documentos comunes', 'Topología L24 y evaluación del curso 2026–2027 (p. 2 para la evaluación de laboratorio).'],
];

export const technicalSources = [
  ['RFC 791 · IPv4 y fragmentación', 'https://www.rfc-editor.org/rfc/rfc791.html'],
  ['RFC 5382 · NAT para TCP', 'https://www.rfc-editor.org/rfc/rfc5382.html'],
  ['RFC 826 · ARP', 'https://www.rfc-editor.org/rfc/rfc826.html'],
  ['RFC 1122 · Requisitos de hosts', 'https://www.rfc-editor.org/rfc/rfc1122.html'],
  ['RFC 9293 · TCP', 'https://www.rfc-editor.org/rfc/rfc9293.html'],
  ['RFC 768 · UDP', 'https://www.rfc-editor.org/rfc/rfc768.html'],
  ['RFC 1191 · PMTUD IPv4', 'https://www.rfc-editor.org/rfc/rfc1191.html'],
  ['RFC 3022 · NAT y traducción de puertos', 'https://www.rfc-editor.org/rfc/rfc3022.html'],
  ['RFC 1812 · Encaminamiento IPv4', 'https://www.rfc-editor.org/rfc/rfc1812.html'],
  ['RFC 2131 · DHCPv4', 'https://www.rfc-editor.org/rfc/rfc2131.html'],
  ['iPerf 2 · Manual del proyecto', 'https://iperf2.sourceforge.io/iperf-manpage.html'],
  ['Wireshark · Campos TCP', 'https://www.wireshark.org/docs/dfref/t/tcp.html'],
];

export const cheatSections = [
  ['Conceptos imprescindibles', [
    'TCP ofrece un flujo de bytes con entrega ordenada. UDP envía datagramas y carece de confirmaciones en el propio protocolo.',
    'Un flujo se identifica por protocolo, IP y puerto de origen, e IP y puerto de destino. Una conexión TCP tiene secuencias independientes por sentido.',
    'PAT comparte una dirección externa mediante traducción de puertos. DHCPv4 asigna parámetros de red durante una concesión.',
  ]],
  ['Fórmulas y cálculos', [
    'ACK acumulativo = primer byte que todavía se espera. En una secuencia contigua, se suma la carga TCP y un valor por cada SYN o FIN.',
    'Carga TCP máxima = el menor valor entre la PMTU menos ambas cabeceras reales y el MSS del receptor menos los bytes adicionales de opciones IPv4/TCP.',
    'UDP Length = 8 B + carga UDP. El desplazamiento IPv4 se expresa en unidades de 8 B.',
    'Tasa en bit/s = bytes × 8 / segundos. Pérdida UDP (%) = 100 × datagramas perdidos / datagramas esperados.',
  ]],
  ['Cabeceras y campos', [
    'TCP: puertos de 16 bits, Seq y ACK de 32 bits, Data Offset en palabras de 32 bits y cabecera mínima de 20 B.',
    'UDP: puerto origen, puerto destino, Length y checksum. Cada campo ocupa 16 bits.',
    'DHCPv4 usa UDP 68 en el cliente y 67 en el servidor. Entre relay y servidor se usa UDP 67 en ambos extremos. xid identifica la transacción, yiaddr contiene la IPv4 ofrecida o asignada y giaddr identifica el enlace del cliente a través del relay.',
  ]],
  ['Procedimientos', [
    'TCP: escribe dos columnas, una por sentido. Suma a la secuencia del emisor y lee el ACK desde el receptor.',
    'Ruta: compara la IP destino con cada prefijo, elige la coincidencia más larga y determina interfaz de salida y siguiente salto. Comprueba el camino de vuelta.',
    'PAT: separa las tuplas antes y después de traducir. En el modelo del laboratorio, busca el protocolo, la IP y el puerto exteriores en la tabla. Según el traductor, también pueden intervenir los valores del extremo remoto.',
    'DHCP: ordena Discover, Offer, Request y ACK. Sigue xid y cliente antes de dar por pertenecientes a la misma transacción dos tramas.',
  ]],
  ['Comandos y filtros', [
    'En iPerf revisa la versión, el modo cliente o servidor y TCP o UDP antes de interpretar el puerto y las columnas.',
    'En Wireshark prueba tcp.flags.syn == 1, tcp.len > 0, udp.length, ip.flags.mf == 1 || ip.frag_offset > 0, icmp.type == 3 && icmp.code == 4 o dhcp. Son filtros de visualización.',
    'En Cisco IOS, show ip route permite consultar la tabla y show ip nat translations permite inspeccionar traducciones activas.',
  ]],
  ['Errores habituales', [
    'MSS excluye las cabeceras. MTU limita el paquete IP en un enlace. PMTU es el menor límite en el camino de esa dirección.',
    'Identifica si Wireshark muestra números de secuencia relativos. Para un RST sin datos, RST por sí solo consume cero posiciones de secuencia.',
    'El jitter es variación del retardo. Contrasta tasa ofrecida, tasa recibida y pérdidas, y conserva las unidades.',
    'En PAT, «global» describe la dirección en el exterior del traductor. Una dirección exterior de laboratorio puede seguir siendo privada.',
  ]],
  ['Repaso rápido', [
    'Dibuja SYN → SYN/ACK → ACK con cifras tuyas. Calcula cuánta carga TCP cabe con una PMTU y unas cabeceras dadas. Lee un fragmento IPv4.',
    'Escoge una ruta entre prefijos superpuestos. Invierte una entrada PAT. Escribe el orden de DHCP y la función del relay.',
    'Resuelve dos ejercicios a papel y boli y corrige por campos. Recomendación de entrenamiento.',
  ]],
];
