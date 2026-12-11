const natSource = 'Práctica 4, pp. 1–4 y 10–13 (§5.1). REDES2627-P4S1, diap. 2–4. RFC 2663, §4.1.2.';
const dhcpSource = 'Práctica 4, pp. 8–10 y 16–17 (§5.3). REDES2627-P4S3, diap. 2–6. RFC 2131, §§2–4. RFC 2132, §§3 y 9.';

const field = (label, answers, feedback) => ({ label, answers: [answers].flat(), feedback });
const minutesField = (value, feedback) => field('Duración de la concesión (minutos)', [String(value), `${value} min`, `${value} minutos`], feedback);
const macField = (label, value, feedback) => field(label, [value, value.replaceAll(':', '-'), value.replaceAll(':', '')], feedback);
const messageField = (label, value, feedback) => field(label, [value, `DHCP ${value}`, `DHCP${value}`], feedback);
const questionIds = numbers => numbers.map(number => `E2-P4-${String(number).padStart(3, '0')}`);

function exercise(kind, number, difficulty, title, prompt, evidence, fields, hint, solution, source = kind === 4 ? natSource : dhcpSource) {
  return {
    id: `E2-S${kind}-${String(number).padStart(3, '0')}`,
    topic: kind === 4 ? 'p4-1' : 'p4-3',
    type: kind === 4 ? 'Interpretación de tabla NAT/PAT' : 'Interpretación de captura DHCP',
    title, difficulty, prompt, ...evidence, fields, hint, solution, source,
  };
}

function translationTable(rows, extraTables = []) {
  return {
    context: { headers: ['Pro', 'Inside global', 'Inside local', 'Outside local', 'Outside global'], rows },
    ...(extraTables.length ? { tables: extraTables } : {}),
  };
}

const natExercises = [
  exercise(4, 1, 'facil', 'Separa los destinos TCP y UDP', 'Las tres filas muestran tráfico originado en la LAN. Indica qué IP exterior recibe el tráfico TCP de la fila 1 y el UDP de la fila 2. Identifica también la IP privada que originó ese UDP.', translationTable([
    ['tcp', '198.51.100.27:5100', '10.20.1.8:40200', '203.0.113.64:443', '203.0.113.64:443'],
    ['udp', '198.51.100.27:5101', '10.20.1.9:40200', '203.0.113.53:53', '203.0.113.53:53'],
    ['tcp', '198.51.100.27:5102', '10.20.1.10:40200', '203.0.113.90:80', '203.0.113.90:80'],
  ]), [
    field('IP exterior de destino en la fila TCP 1', '203.0.113.64', 'Outside global identifica el destino exterior real. Inside global es la IP del cliente traducida.'),
    field('IP exterior de destino en la fila UDP 2', '203.0.113.53', 'Lee Outside global de la fila cuyo protocolo es udp. El valor después de los dos puntos es el puerto.'),
    field('IP privada de origen en la fila UDP 2', '10.20.1.9', 'El emisor privado se identifica con la parte IP de Inside local.'),
  ], 'Localiza primero la fila con Pro = udp. En esa fila, Inside local y Outside global responden a preguntas distintas.', 'La columna Pro distingue el transporte. Obtén de Outside global 203.0.113.64 para TCP y 203.0.113.53 para UDP. En Inside local de la fila UDP figura 10.20.1.9, el emisor antes de la traducción.'),

  exercise(4, 2, 'facil', 'Devuelve una respuesta UDP al cliente correcto', 'Ambos clientes enviaron datagramas al mismo servidor. Llega una respuesta UDP de 203.0.113.111:53 a 192.0.2.44:5403. Indica el destino IP y puerto dentro de la LAN y la IP de origen que verá el cliente.', translationTable([
    ['udp', '192.0.2.44:5402', '192.168.36.12:42000', '203.0.113.111:53', '203.0.113.111:53'],
    ['udp', '192.0.2.44:5403', '192.168.36.13:42000', '203.0.113.111:53', '203.0.113.111:53'],
    ['tcp', '192.0.2.44:5404', '192.168.36.14:42000', '203.0.113.122:443', '203.0.113.122:443'],
  ]), [
    field('IP de destino dentro de la LAN', '192.168.36.13', 'La IP destino al volver es la de Inside local en la fila udp cuyo Inside global termina en 5403.'),
    field('Puerto de destino dentro de la LAN', '42000', 'El puerto original del cliente es 42000 en Inside local. 5403 solo aparece como puerto traducido.'),
    field('IP de origen al entregar al cliente', '203.0.113.111', 'El origen de retorno en el lado interior se lee en Outside local. En esta tabla coincide con Outside global.'),
  ], 'Usa el destino completo de la respuesta en Inside global y comprueba la fila UDP.', 'En la segunda fila coinciden UDP, 192.0.2.44:5403 y 203.0.113.111:53. Dentro de la LAN el destino pasa a 192.168.36.13:42000. El origen exterior es 203.0.113.111 y en este caso se conserva.'),

  exercise(4, 3, 'facil', 'Un mismo número de puerto en TCP y UDP', 'Llegan dos paquetes de respuesta a 198.51.100.112:6100. Un segmento TCP proviene de 203.0.113.81:443. Un datagrama UDP proviene de 203.0.113.81:443. Escribe el destino ya traducido de cada uno como IP:puerto.', translationTable([
    ['tcp', '198.51.100.112:6100', '10.55.0.20:32044', '203.0.113.81:443', '203.0.113.81:443'],
    ['udp', '198.51.100.112:6100', '10.55.0.31:45012', '203.0.113.81:443', '203.0.113.81:443'],
    ['udp', '198.51.100.112:6101', '10.55.0.32:45012', '203.0.113.81:443', '203.0.113.81:443'],
  ]), [
    field('Destino de la respuesta TCP (IP:puerto)', '10.55.0.20:32044', 'Selecciona la fila tcp, aunque las IP y puertos exteriores de las primeras dos filas coincidan.'),
    field('Destino de la respuesta UDP (IP:puerto)', '10.55.0.31:45012', 'Selecciona udp y exige Inside global = 198.51.100.112:6100. La tercera fila usa 6101.'),
  ], 'Dos filas tienen la misma IP y el mismo puerto en Inside global. Usa también Pro.', 'El protocolo de transporte distingue las dos filas con puerto 6100. Aplica Inside local de la fila TCP (10.55.0.20:32044) y de la fila UDP (10.55.0.31:45012). El número de puerto por sí solo no identifica el transporte.'),

  exercise(4, 4, 'media', 'Dos direcciones exteriores con el mismo puerto', 'Un paquete UDP llega desde 203.0.113.123:5000 a 198.51.100.33:6400. Identifica el destino dentro de la LAN. Para el segundo caso, otro paquete con igual protocolo, origen y puerto destino llega a 198.51.100.32. Identifica su destino en la LAN.', translationTable([
    ['udp', '198.51.100.32:6400', '172.20.40.2:30000', '203.0.113.123:5000', '203.0.113.123:5000'],
    ['udp', '198.51.100.33:6400', '172.20.40.3:30000', '203.0.113.123:5000', '203.0.113.123:5000'],
    ['tcp', '198.51.100.33:6400', '172.20.40.4:31000', '203.0.113.240:443', '203.0.113.240:443'],
  ]), [
    field('Destino LAN del paquete que llega a la dirección terminada en .33 (IP:puerto)', '172.20.40.3:30000', 'La IP exterior terminada en .33 y UDP determinan la segunda fila, cuyo Inside local termina en .3:30000.'),
    field('Destino LAN del paquete que llega a la dirección terminada en .32 (IP:puerto)', '172.20.40.2:30000', 'La columna Inside global incluye la IP y el puerto. Con .32 coincide la primera fila.'),
  ], 'Aplica primero el protocolo. Compara los dos valores completos de Inside global restantes.', 'UDP elimina la última fila. Entre las otras dos, el paquete que llega a .33 usa 172.20.40.3:30000 y el que llega a .32 usa 172.20.40.2:30000. Un traductor puede usar más de una dirección en su lado exterior.'),

  exercise(4, 5, 'media', 'Un equipo privado contacta a dos destinos', 'El PC 10.85.2.15 usa UDP con puerto local 53010. Escribe el origen IP:puerto que se verá en el exterior cuando el destino es 203.0.113.55:5353 y cuando es 203.0.113.56:53. Indica además cuál es el destino de la salida para el segundo caso, visto fuera.', translationTable([
    ['udp', '192.0.2.81:7012', '10.85.2.15:53010', '203.0.113.55:5353', '203.0.113.55:5353'],
    ['udp', '192.0.2.81:7013', '10.85.2.15:53010', '203.0.113.56:53', '203.0.113.56:53'],
    ['udp', '192.0.2.81:7014', '10.85.2.16:53010', '203.0.113.56:53', '203.0.113.56:53'],
    ['tcp', '192.0.2.81:7015', '10.85.2.15:53010', '203.0.113.56:53', '203.0.113.56:53'],
  ]), [
    field('Origen exterior hacia 203.0.113.55:5353 (IP:puerto)', '192.0.2.81:7012', 'Selecciona por Pro, Inside local y Outside local. El origen exterior es Inside global.'),
    field('Origen exterior hacia 203.0.113.56:53 (IP:puerto)', '192.0.2.81:7013', 'La segunda fila coincide en UDP, cliente y destino. La cuarta usa TCP y la tercera otro cliente.'),
    field('Destino exterior en el segundo caso (IP:puerto)', '203.0.113.56:53', 'El destino visto fuera se lee en Outside global y coincide aquí con Outside local.'),
  ], 'Una comparación por cliente y puerto local deja más de una fila. Usa también la pareja de destino.', 'Para 203.0.113.55:5353 corresponde 192.0.2.81:7012. Para 203.0.113.56:53 corresponde 192.0.2.81:7013. En ambos casos el destino del lado exterior es el de Outside global. Los puertos traducidos pertenecen a los orígenes.'),

  exercise(4, 6, 'media', 'La IP del traductor y la IP del servidor cumplen funciones distintas', 'En este escenario de dos dominios de laboratorio sin acceso a Internet, identifica el emisor UDP interno y el receptor UDP en el lado exterior. Escribe cómo queda el origen IP:puerto visto por ese receptor. ¿Afirmarías a partir de la etiqueta Inside global que esa IP es públicamente enrutable? Responde sí o no.', translationTable([
    ['tcp', '172.25.40.5:6253', '192.168.72.15:43100', '198.51.100.176:443', '198.51.100.176:443'],
    ['udp', '172.25.40.5:6254', '192.168.72.21:43100', '198.51.100.177:123', '198.51.100.177:123'],
    ['tcp', '172.25.40.5:6255', '192.168.72.35:43100', '198.51.100.177:443', '198.51.100.177:443'],
  ]), [
    field('IP del emisor UDP privado', '192.168.72.21', 'El emisor es interno y su valor original está en Inside local.'),
    field('IP del receptor UDP en el lado exterior', '198.51.100.177', 'Outside global identifica al receptor en el lado exterior. El puerto de servicio en la fila UDP es 123.'),
    field('Origen UDP visto por el receptor (IP:puerto)', '172.25.40.5:6254', 'Inside global es el origen traducido y es la pareja que verá el destinatario.'),
    field('¿Inside global garantiza alcance público?', 'no', '172.25.40.5 pertenece a 172.16.0.0/12. Global describe la perspectiva del lado exterior al traductor.'),
  ], 'Global describe el lado de observación de la dirección. Comprueba también si la dirección pertenece a un rango privado.', 'La fila UDP vincula 192.168.72.21:43100 con 172.25.40.5:6254. El servidor exterior ve ese origen traducido y recibe en 198.51.100.177:123. El segmento que se denomina exterior puede pertenecer a otro dominio de laboratorio. 172.25.40.5 es privada según RFC 1918.'),

  exercise(4, 7, 'dificil', 'Completa una fila a partir de dos puntos de captura', 'Las dos observaciones muestran el mismo datagrama de ida, uno antes y otro después del router. Completa las cuatro columnas de la fila UDP que falta. Usa IP:puerto en cada campo. Se capturó en ambas interfaces del mismo traductor.', translationTable([
    ['tcp', '198.51.100.182:7300', '10.64.1.21:48124', '203.0.113.196:443', '203.0.113.196:443'],
    ['udp', '?', '?', '?', '?'],
    ['tcp', '198.51.100.182:7302', '10.64.1.23:48124', '203.0.113.198:80', '203.0.113.198:80'],
  ], [{ title: 'Extracto de capturas didácticas de la ida', headers: ['Punto', 'Protocolo', 'Origen', 'Destino'], rows: [
    ['Interior', 'udp', '10.64.1.22:48124', '203.0.113.197:5300'],
    ['Exterior', 'udp', '198.51.100.182:7301', '203.0.113.197:5300'],
  ] }]), [
    field('Inside global (IP:puerto)', '198.51.100.182:7301', 'En una captura de ida se toma el origen visto en la interfaz exterior.'),
    field('Inside local (IP:puerto)', '10.64.1.22:48124', 'En la ida se toma el origen visto en la interfaz interior.'),
    field('Outside local (IP:puerto)', '203.0.113.197:5300', 'Es el destino leído en la interfaz interior.'),
    field('Outside global (IP:puerto)', '203.0.113.197:5300', 'Es el destino leído en la interfaz exterior. En este ejercicio, el destino se conserva.'),
  ], 'Inside identifica al emisor en la ida. Para elegir local o global, mira en qué interfaz se observó el valor.', 'Antes del router, la pareja origen 10.64.1.22:48124 es Inside local y el destino 203.0.113.197:5300 es Outside local. Fuera del router, el origen pasa a 198.51.100.182:7301 (Inside global) y el mismo destino se anota en Outside global.'),

  exercise(4, 8, 'dificil', 'Asigna primeros puertos libres en el modelo del aula', 'Este traductor siempre asigna el primer puerto libre desde 4096. En este ejercicio usa una única lista de puertos ocupados para TCP y UDP, y una sola IP exterior. Primero llega un nuevo datagrama UDP de 10.83.1.41:55555 a 203.0.113.112:53. Después vence la fila TCP con Inside global :4096. Por último llega un nuevo SYN TCP de 10.83.1.42:55555 a 203.0.113.113:443. Indica ambos orígenes traducidos y el puerto de destino del SYN.', translationTable([
    ['tcp', '192.0.2.209:4096', '10.83.1.29:56001', '203.0.113.113:443', '203.0.113.113:443'],
    ['udp', '192.0.2.209:4098', '10.83.1.30:56002', '203.0.113.112:53', '203.0.113.112:53'],
    ['tcp', '192.0.2.209:4099', '10.83.1.31:56003', '203.0.113.115:80', '203.0.113.115:80'],
  ]), [
    field('Origen exterior del nuevo UDP (IP:puerto)', '192.0.2.209:4097', 'El primer libre es el hueco 4097, porque 4096 sigue ocupado cuando llega el datagrama.'),
    field('Origen exterior del nuevo TCP (IP:puerto)', '192.0.2.209:4096', 'La fila caducada deja libre 4096 antes de llegar el SYN. Se vuelve a buscar desde 4096.'),
    field('Puerto de destino del SYN en el exterior', '443', 'En el PAT de origen de este escenario, el puerto del servidor se conserva.'),
  ], 'Anota el conjunto de puertos ocupados después de cada evento. La política descrita es la de este ejercicio.', 'Los puertos ocupados son primero 4096, 4098 y 4099. UDP toma 4097. Al caducar la fila TCP se libera 4096, que se asigna al nuevo SYN. Ambos orígenes traducidos usan 192.0.2.209. El destino del SYN permanece en el puerto 443.'),

  exercise(4, 9, 'dificil', 'Sigue a un servidor que tiene dos representaciones', 'Este caso complementario modela traducción de ambos extremos. Un datagrama UDP enviado desde 10.77.0.8:33501 lleva destino 192.0.2.190:5300 dentro de la LAN. Reconstruye origen y destino vistos fuera. Después reconstruye origen y destino vistos dentro en el caso de que llegue la respuesta desde el servidor por la misma fila.', translationTable([
    ['udp', '198.51.100.92:8300', '10.77.0.8:33501', '192.0.2.190:5300', '203.0.113.190:5300'],
    ['tcp', '198.51.100.92:8301', '10.77.0.8:33501', '192.0.2.190:443', '203.0.113.190:443'],
    ['udp', '198.51.100.92:8302', '10.77.0.9:33501', '192.0.2.190:5300', '203.0.113.190:5300'],
  ]), [
    field('Ida exterior · Origen (IP:puerto)', '198.51.100.92:8300', 'En la ida, el cliente se representa fuera mediante Inside global.'),
    field('Ida exterior · Destino (IP:puerto)', '203.0.113.190:5300', 'En la ida, el servidor se representa fuera mediante Outside global. Outside local solo se veía en la LAN.'),
    field('Vuelta interior · Origen (IP:puerto)', '192.0.2.190:5300', 'Quien responde es el servidor. Dentro de la LAN vuelve a verse como Outside local.'),
    field('Vuelta interior · Destino (IP:puerto)', '10.77.0.8:33501', 'Quien recibe es el cliente. Dentro de la LAN vuelve a verse como Inside local.'),
  ], 'Ida exterior usa dos valores global. Vuelta interior usa dos valores local, con los papeles de origen y destino intercambiados.', 'La fila correcta es UDP, de 10.77.0.8:33501 a 192.0.2.190:5300. Al salir se lee Inside global → Outside global: 198.51.100.92:8300 → 203.0.113.190:5300. Al regresar se lee Outside local → Inside local: 192.0.2.190:5300 → 10.77.0.8:33501.', `${natSource} Variante complementaria: RFC 2663, §4.3.`),
];

const none = '—';
const zeroIP = '0.0.0.0';
const broadcast = '255.255.255.255';
const broadcastMac = 'ff:ff:ff:ff:ff:ff';

function dhcpCapture(rows, packets) {
  return { capture: {
    title: 'Intercambio DHCPv4',
    columns: ['N.º', 'Tiempo (s)', 'Origen IPv4', 'Destino IPv4', 'Protocolo', 'Información'],
    rows,
    layers: packets.flatMap(({ no, ports, message, xid, mac, ciaddr = zeroIP, yiaddr = zeroIP, giaddr = zeroIP, requested = none, server = none, mask, router, lease, destinationMac }) => [
      ...(destinationMac ? [{ title: `Trama ${no} · Ethernet II`, fields: [['Destination', destinationMac]] }] : []),
      { title: `Trama ${no} · UDP`, fields: [['Source Port', ports[0]], ['Destination Port', ports[1]]] },
      { title: `Trama ${no} · DHCP`, fields: [
        ['Option 53 · DHCP Message Type', message], ['Transaction ID (xid)', xid],
        ['Client IP Address (ciaddr)', ciaddr], ['Your IP Address (yiaddr)', yiaddr],
        ['Relay Agent IP Address (giaddr)', giaddr], ['Client MAC Address (chaddr)', mac],
        ['Option 50 · Requested IP Address', requested], ['Option 54 · DHCP Server Identifier', server],
        ...(mask ? [['Option 1 · Subnet Mask', mask]] : []),
        ...(router ? [['Option 3 · Router', router]] : []),
        ...(lease ? [['Option 51 · IP Address Lease Time', `${lease} s`]] : []),
      ] },
    ]),
  } };
}

const dhcpExercises = [
  exercise(5, 1, 'facil', 'Un Discover puede pedir una IP anterior', 'Esta captura se tomó en la LAN de un cliente que está iniciando la adquisición. Escribe su IP actual según ciaddr, la IP solicitada, la MAC real del cliente y el puerto UDP de destino. Si ciaddr vale cero, escribe 0.0.0.0.', dhcpCapture([
    ['4', '0.000', zeroIP, broadcast, 'DHCP', 'Discover · xid 0x35200842'],
  ], [
    { no: 4, ports: ['68', '67'], message: 'Discover (1)', xid: '0x35200842', mac: '02:24:11:00:00:0a', requested: '10.43.2.72', destinationMac: broadcastMac },
  ]), [
    field('IP actual según ciaddr', zeroIP, 'Un Discover inicial tiene ciaddr en cero. La opción 50 es una preferencia del cliente.'),
    field('IP solicitada en la opción 50', '10.43.2.72', 'La opción 50 lleva la dirección que el cliente sugiere pedir. Aún necesita una respuesta del servidor.'),
    macField('MAC del cliente (chaddr)', '02:24:11:00:00:0a', 'chaddr conserva la MAC del cliente en el cuerpo DHCP. La MAC de destino es la de difusión.'),
    field('Puerto UDP de destino', '67', 'Discover viaja del cliente, puerto 68, al puerto 67 del servidor.'),
  ], 'Separa cabecera UDP, dirección de difusión y campos internos de DHCP.', 'En la capa UDP la solicitud va de 68 a 67. En DHCP, ciaddr=0.0.0.0 indica que el cliente carece de una dirección utilizable en este arranque. La opción 50 propone 10.43.2.72 y chaddr identifica la MAC 02:24:11:00:00:0a.'),

  exercise(5, 2, 'facil', 'Una oferta propone una IPv4', 'Observas una única trama de respuesta en una red local. Escribe el tipo DHCP, la IP ofrecida, la IP del servidor identificado y el puerto UDP de destino. Escribe sí o no para indicar si la asignación final se puede establecer a partir de esta trama.', dhcpCapture([
    ['8', '0.024', '10.13.4.2', broadcast, 'DHCP', 'Offer · xid 0x08ca10d5'],
  ], [
    { no: 8, ports: ['67', '68'], message: 'Offer (2)', xid: '0x08ca10d5', mac: '02:44:2a:00:01:99', yiaddr: '10.13.4.55', server: '10.13.4.2', lease: 3600 },
  ]), [
    messageField('Tipo de mensaje', 'Offer', 'La opción 53 tiene el valor 2, que identifica DHCP Offer.'),
    field('IP ofrecida (yiaddr)', '10.13.4.55', 'En un Offer, yiaddr es la dirección que ese servidor propone al cliente.'),
    field('Servidor DHCP identificado por opción 54', '10.13.4.2', 'La opción 54 identifica al servidor. En esta respuesta directa coincide con la IP de origen.'),
    field('Puerto UDP destino', '68', 'El paquete llega al segmento del cliente desde el puerto 67 hacia el 68.'),
    field('¿Se puede establecer la IP asignada solo con esta trama?', 'no', 'Para confirmar una asignación inicial se necesita el ACK de la adquisición correspondiente.'),
  ], 'Abre las opciones 53 y 54 e interpreta yiaddr en el contexto del tipo DHCP.', 'El tipo Offer propone 10.13.4.55 en yiaddr. Su servidor es 10.13.4.2 (opción 54) y entrega al puerto UDP 68. Esta oferta documenta una propuesta, aún pendiente de selección y confirmación.'),

  exercise(5, 3, 'facil', 'El cliente elige una de dos ofertas', 'Dos servidores contestan al mismo cliente. A partir del Request, indica servidor seleccionado, IP solicitada, IP de destino del paquete y ciaddr. El cliente está en la selección inicial.', dhcpCapture([
    ['11', '0.013', '10.46.5.2', broadcast, 'DHCP', 'Offer · xid 0x2231a93d'],
    ['12', '0.017', '10.46.5.3', broadcast, 'DHCP', 'Offer · xid 0x2231a93d'],
    ['13', '0.095', zeroIP, broadcast, 'DHCP', 'Request · xid 0x2231a93d'],
  ], [
    { no: 11, ports: ['67', '68'], message: 'Offer (2)', xid: '0x2231a93d', mac: '02:e1:34:11:00:8c', yiaddr: '10.46.5.95', server: '10.46.5.2' },
    { no: 12, ports: ['67', '68'], message: 'Offer (2)', xid: '0x2231a93d', mac: '02:e1:34:11:00:8c', yiaddr: '10.46.5.94', server: '10.46.5.3' },
    { no: 13, ports: ['68', '67'], message: 'Request (3)', xid: '0x2231a93d', mac: '02:e1:34:11:00:8c', server: '10.46.5.3', requested: '10.46.5.94' },
  ]), [
    field('IP del servidor seleccionado', '10.46.5.3', 'El Request de selección lleva Server Identifier con el servidor elegido, aun si el destino IPv4 es broadcast.'),
    field('IP solicitada', '10.46.5.94', 'Requested IP Address del Request coincide con el yiaddr de la segunda oferta.'),
    field('Destino IPv4 del Request', broadcast, 'En esta adquisición inicial el Request se envía en difusión para anunciar la elección.'),
    field('Client IP Address (ciaddr) del Request', zeroIP, 'El cliente aún no está configurado. ciaddr vale cero y la IP deseada viaja en la opción 50.'),
  ], 'La fila Request contiene tanto la dirección destino de la capa IPv4 como dos opciones DHCP con funciones distintas.', 'Sigue el Request de la trama 13. La opción 54 elige 10.46.5.3, servidor de la trama 12. La opción 50 solicita 10.46.5.94, que esa oferta llevaba en yiaddr. El paquete se dirige a 255.255.255.255 con ciaddr=0.0.0.0.'),

  exercise(5, 4, 'media', 'Extrae la configuración confirmada por DHCP', 'El ACK de la traza corresponde al Request de selección del cliente. Identifica la dirección IPv4 confirmada, la máscara en decimal con puntos, la puerta de enlace, el servidor y la duración de la concesión en minutos.', dhcpCapture([
    ['19', '0.210', zeroIP, broadcast, 'DHCP', 'Request · xid 0x81d0a377'],
    ['20', '0.223', '192.168.109.66', broadcast, 'DHCP', 'ACK · xid 0x81d0a377'],
  ], [
    { no: 19, ports: ['68', '67'], message: 'Request (3)', xid: '0x81d0a377', mac: '02:aa:17:90:00:34', requested: '192.168.109.90', server: '192.168.109.66' },
    { no: 20, ports: ['67', '68'], message: 'ACK (5)', xid: '0x81d0a377', mac: '02:aa:17:90:00:34', yiaddr: '192.168.109.90', server: '192.168.109.66', mask: '255.255.255.192', router: '192.168.109.65', lease: 4500 },
  ]), [
    field('IPv4 confirmada', '192.168.109.90', 'En el ACK de adquisición, la dirección asignada se lee en Your IP Address (yiaddr).'),
    field('Máscara decimal', '255.255.255.192', 'La opción 1 contiene la máscara. El valor 192 en el último octeto indica /26.'),
    field('Puerta de enlace', '192.168.109.65', 'La puerta de enlace está en la opción 3. El servidor DHCP se identifica en la opción 54.'),
    field('Servidor DHCP', '192.168.109.66', 'La opción 54 del ACK identifica al servidor. En el enlace de esta captura coincide con la fuente IPv4.'),
    minutesField(75, 'La opción 51 va en segundos. 4500 ÷ 60 = 75 minutos.'),
  ], 'Consulta la trama ACK y clasifica las opciones 1, 3, 51 y 54.', 'Empareja Request y ACK por xid y chaddr. En el ACK, yiaddr=192.168.109.90, opción 1=255.255.255.192, opción 3=192.168.109.65 y opción 54=192.168.109.66. La concesión es 4500 s ÷ 60 = 75 min.'),

  exercise(5, 5, 'media', 'Reconoce la dirección ya configurada durante una renovación', 'El primer mensaje se envió en unicast a un servidor conocido para extender una concesión activa. Identifica la IP actual del cliente, el campo DHCP que la contiene, la dirección del servidor contactado a nivel IPv4 y si el Request incluye la opción 50. Responde sí o no en ese último apartado.', dhcpCapture([
    ['24', '2.001', '10.88.4.128', '10.88.4.6', 'DHCP', 'Request · xid 0x175e5041'],
    ['25', '2.018', '10.88.4.6', '10.88.4.128', 'DHCP', 'ACK · xid 0x175e5041'],
  ], [
    { no: 24, ports: ['68', '67'], message: 'Request (3)', xid: '0x175e5041', mac: '02:58:04:00:00:87', ciaddr: '10.88.4.128' },
    { no: 25, ports: ['67', '68'], message: 'ACK (5)', xid: '0x175e5041', mac: '02:58:04:00:00:87', ciaddr: '10.88.4.128', yiaddr: '10.88.4.128', server: '10.88.4.6', lease: 7200 },
  ]), [
    field('IP actual usada en el Request', '10.88.4.128', 'El Request de renovación sale con la IP que el cliente ya utiliza, también reflejada en ciaddr.'),
    field('Campo DHCP de la IP actual en el Request', ['ciaddr', 'client ip address', 'client ip address (ciaddr)'], 'En renovación, Client IP Address (ciaddr) es la dirección actual. yiaddr vale cero en este Request.'),
    field('IP del servidor contactado en IPv4', '10.88.4.6', 'El Request es unicast hacia el servidor conocido. En este estado no incluye opción 54 en el Request.'),
    field('¿Contiene el Request la opción 50?', ['no', 'ausente'], 'En renovación, la opción Requested IP Address está ausente. El cliente usa ciaddr.'),
  ], 'Una solicitud de renovación presupone que el cliente ya tiene una IP. Distingue los valores de la trama Request de los del ACK.', 'La trama 24 sale de 10.88.4.128 y usa ese mismo valor en ciaddr. Su destino IPv4 es el servidor 10.88.4.6. Requested IP Address figura ausente y tampoco se incluye identificador de servidor en ese Request. La trama 25 confirma la renovación.'),

  exercise(5, 6, 'media', 'Lee la IP que el cliente acaba de liberar', 'La captura directa se hizo al liberar la concesión desde un PC. Identifica el tipo de mensaje, la IPv4 liberada, la IPv4 del servidor y si esa última coincide con el destino IPv4 de esta trama. Responde sí o no en el último campo.', dhcpCapture([
    ['31', '0.000', '172.22.90.54', '172.22.90.4', 'DHCP', 'Release · xid 0x23deb844'],
  ], [
    { no: 31, ports: ['68', '67'], message: 'Release (7)', xid: '0x23deb844', mac: '02:21:98:00:20:15', ciaddr: '172.22.90.54', server: '172.22.90.4' },
  ]), [
    messageField('Tipo de mensaje', 'Release', 'La opción 53 tiene el valor 7. El cliente está liberando su concesión.'),
    field('IPv4 que se libera', '172.22.90.54', 'Client IP Address (ciaddr) lleva la dirección que el cliente está devolviendo.'),
    field('IPv4 del servidor en la opción 54', '172.22.90.4', 'Server Identifier indica el servidor que concedió la dirección.'),
    field('¿El destino IPv4 coincide con el servidor de opción 54?', ['sí', 'si'], 'En esta trama directa ambos campos tienen 172.22.90.4. Haz la comparación con lo observado.'),
  ], 'Mira la opción 53 y comprueba ciaddr, el destino de la capa IPv4 y la opción 54 de la misma trama.', 'El mensaje 7 es DHCP Release. El cliente libera 172.22.90.54, su ciaddr. Tanto IP destino como la opción 54 apuntan a 172.22.90.4 en esta captura directa.'),

  exercise(5, 7, 'dificil', 'Distingue dos clientes con el mismo xid', 'Recupera el ACK correspondiente al cliente 02:60:2e:00:00:01. Los dos clientes coinciden por azar en xid y ambos solicitaron la opción de difusión. Identifica el número de trama correcto, la IP del cliente confirmada en esa trama y la duración de su concesión en minutos.', dhcpCapture([
    ['51', '1.000', zeroIP, broadcast, 'DHCP', 'Request · xid 0x1e90002f'],
    ['52', '1.005', zeroIP, broadcast, 'DHCP', 'Request · xid 0x1e90002f'],
    ['53', '1.025', '10.91.10.2', broadcast, 'DHCP', 'ACK · xid 0x1e90002f'],
    ['54', '1.035', '10.91.10.2', broadcast, 'DHCP', 'ACK · xid 0x1e90002f'],
  ], [
    { no: 51, ports: ['68', '67'], message: 'Request (3)', xid: '0x1e90002f', mac: '02:60:2e:00:00:01', requested: '10.91.10.120', server: '10.91.10.2' },
    { no: 52, ports: ['68', '67'], message: 'Request (3)', xid: '0x1e90002f', mac: '02:60:2e:00:00:02', requested: '10.91.10.121', server: '10.91.10.2' },
    { no: 53, ports: ['67', '68'], message: 'ACK (5)', xid: '0x1e90002f', mac: '02:60:2e:00:00:02', yiaddr: '10.91.10.121', server: '10.91.10.2', lease: 3000 },
    { no: 54, ports: ['67', '68'], message: 'ACK (5)', xid: '0x1e90002f', mac: '02:60:2e:00:00:01', yiaddr: '10.91.10.120', server: '10.91.10.2', lease: 6600 },
  ]), [
    field('Trama ACK de la MAC solicitada', '54', 'Las dos respuestas coinciden en xid. Solo la trama 54 tiene el chaddr terminado en :01.'),
    field('IPv4 confirmada para ese cliente', '10.91.10.120', 'Lee yiaddr de la trama 54. La dirección terminada en .121 corresponde a la otra MAC.'),
    minutesField(110, 'La opción 51 de la trama 54 vale 6600 s. 6600 ÷ 60 = 110 min.'),
  ], 'Comprueba xid y MAC del cliente antes de interpretar una respuesta. El orden de llegada por sí solo no establece la pareja.', 'La trama 51 tiene chaddr terminado en :01. Entre los ACK con el mismo xid, solo la trama 54 conserva esa MAC. En ella yiaddr es 10.91.10.120 y el lease es 6600 s, equivalentes a 110 min.'),

  exercise(5, 8, 'dificil', 'Dos ofertas pasan por un relay', 'La captura se tomó entre el relay y los servidores. Indica la IP del relay por la que se identifica la red del cliente, la MAC del cliente, la IP que ofrece el servidor 10.180.9.4, el puerto UDP de destino de la respuesta en este enlace y cuántos servidores distintos realizaron ofertas.', dhcpCapture([
    ['61', '0.000', '10.180.6.1', '10.180.9.4', 'DHCP', 'Discover reenviado · xid 0x595b0168'],
    ['62', '0.001', '10.180.6.1', '10.180.9.5', 'DHCP', 'Discover reenviado · xid 0x595b0168'],
    ['63', '0.030', '10.180.9.5', '10.180.6.1', 'DHCP', 'Offer al relay · xid 0x595b0168'],
    ['64', '0.045', '10.180.9.4', '10.180.6.1', 'DHCP', 'Offer al relay · xid 0x595b0168'],
  ], [
    { no: 61, ports: ['67', '67'], message: 'Discover (1)', xid: '0x595b0168', mac: '02:06:01:fe:00:81', giaddr: '10.180.6.1' },
    { no: 62, ports: ['67', '67'], message: 'Discover (1)', xid: '0x595b0168', mac: '02:06:01:fe:00:81', giaddr: '10.180.6.1' },
    { no: 63, ports: ['67', '67'], message: 'Offer (2)', xid: '0x595b0168', mac: '02:06:01:fe:00:81', giaddr: '10.180.6.1', yiaddr: '10.180.6.80', server: '10.180.9.5' },
    { no: 64, ports: ['67', '67'], message: 'Offer (2)', xid: '0x595b0168', mac: '02:06:01:fe:00:81', giaddr: '10.180.6.1', yiaddr: '10.180.6.83', server: '10.180.9.4' },
  ]), [
    field('IP del relay para la red del cliente (giaddr)', '10.180.6.1', 'giaddr contiene la IP que el relay indicó para este enlace del cliente.'),
    macField('MAC del cliente', '02:06:01:fe:00:81', 'El relay conserva chaddr. La fuente IPv4 en el enlace relay↔servidor pertenece al emisor en ese enlace.'),
    field('IP que ofrece 10.180.9.4', '10.180.6.83', 'Selecciona el Offer con opción 54 = 10.180.9.4 y lee su yiaddr.'),
    field('Puerto UDP destino en el viaje servidor → relay', '67', 'El servidor responde al puerto 67 del relay. El 68 se usa al entregar al cliente.'),
    field('Número de servidores que ofrecieron IP', '2', 'Los dos Offer tienen opciones 54 distintas: 10.180.9.4 y 10.180.9.5.'),
  ], 'Primero identifica el tramo de captura. Observa giaddr y cuenta identificadores distintos en los Offer.', 'giaddr y chaddr identifican la red del cliente y su MAC. Entre las dos ofertas, la opción 54=10.180.9.4 identifica la trama 64, cuyo yiaddr=10.180.6.83. Como el destino es el relay, UDP conserva 67→67. Hay dos servidores identificados.'),

  exercise(5, 9, 'dificil', 'Una captura incompleta deja la concesión por confirmar', 'Esta captura empieza en Discover y termina después de un Offer. Indica la IP actual según el primer ciaddr, la IP preferida indicada por el cliente, la IP que ofrece el servidor y si se conoce la IP efectivamente asignada. Si el primer ciaddr vale cero, escribe 0.0.0.0. Para el último apartado escribe «no consta» si la captura no la confirma.', dhcpCapture([
    ['71', '0.000', zeroIP, broadcast, 'DHCP', 'Discover · xid 0x50ac9682'],
    ['72', '0.042', '192.168.146.4', broadcast, 'DHCP', 'Offer · xid 0x50ac9682'],
  ], [
    { no: 71, ports: ['68', '67'], message: 'Discover (1)', xid: '0x50ac9682', mac: '02:46:b1:22:05:55', requested: '192.168.146.80', destinationMac: broadcastMac },
    { no: 72, ports: ['67', '68'], message: 'Offer (2)', xid: '0x50ac9682', mac: '02:46:b1:22:05:55', yiaddr: '192.168.146.81', server: '192.168.146.4' },
  ]), [
    field('IP actual según ciaddr del Discover', zeroIP, 'En el Discover, ciaddr vale cero porque se está iniciando la configuración.'),
    field('IP preferida por el cliente', '192.168.146.80', 'La preferencia se comunica en la opción 50 del Discover.'),
    field('IP ofrecida', '192.168.146.81', 'La propuesta de configuración se lee en yiaddr del Offer, que puede diferir de la preferida.'),
    field('IP finalmente asignada', ['no consta', 'desconocida', 'sin confirmar', 'no se puede determinar'], 'La captura termina en Offer. La IP efectiva requiere observar la confirmación adecuada.'),
  ], 'Cada dirección responde a una pregunta distinta. Comprueba si la captura contiene un ACK.', 'ciaddr empieza en 0.0.0.0. La opción 50 solicita 192.168.146.80, y el Offer propone 192.168.146.81. Faltan tanto la selección como la confirmación del servidor. La dirección finalmente asignada no consta en el extracto.'),

  exercise(5, 10, 'dificil', 'Recupera la concesión definitiva de dos ofertas', 'El reloj del cliente marca 10:17:30 al enviar la trama 83. Para calcular el vencimiento, cuenta desde el envío del Request confirmado. Supón que no se renueva. Determina el servidor elegido, la IPv4 asignada, la puerta de enlace, la duración de la concesión en minutos y la hora de vencimiento (HH:MM:SS).', dhcpCapture([
    ['81', '0.000', '10.39.1.5', broadcast, 'DHCP', 'Offer · xid 0x309475ad'],
    ['82', '0.011', '10.39.1.6', broadcast, 'DHCP', 'Offer · xid 0x309475ad'],
    ['83', '0.020', zeroIP, broadcast, 'DHCP', 'Request · xid 0x309475ad'],
    ['84', '0.295', '10.39.1.6', broadcast, 'DHCP', 'ACK · xid 0x309475ad'],
  ], [
    { no: 81, ports: ['67', '68'], message: 'Offer (2)', xid: '0x309475ad', mac: '02:39:42:00:00:1a', yiaddr: '10.39.1.22', server: '10.39.1.5', router: '10.39.1.1', lease: 5400 },
    { no: 82, ports: ['67', '68'], message: 'Offer (2)', xid: '0x309475ad', mac: '02:39:42:00:00:1a', yiaddr: '10.39.1.30', server: '10.39.1.6', router: '10.39.1.2', lease: 6300 },
    { no: 83, ports: ['68', '67'], message: 'Request (3)', xid: '0x309475ad', mac: '02:39:42:00:00:1a', requested: '10.39.1.30', server: '10.39.1.6' },
    { no: 84, ports: ['67', '68'], message: 'ACK (5)', xid: '0x309475ad', mac: '02:39:42:00:00:1a', yiaddr: '10.39.1.30', server: '10.39.1.6', mask: '255.255.255.0', router: '10.39.1.2', lease: 6300 },
  ]), [
    field('Servidor seleccionado', '10.39.1.6', 'La opción 54 del Request elige 10.39.1.6. No presupongas que se elige la primera oferta.'),
    field('IPv4 asignada', '10.39.1.30', 'El ACK de ese servidor confirma la dirección en yiaddr.'),
    field('Puerta de enlace definitiva', '10.39.1.2', 'La configuración final se toma de la opción 3 del ACK seleccionado.'),
    minutesField(105, 'La opción 51 definitiva es 6300 s. Los 5400 s pertenecen a la oferta de otro servidor. 6300 ÷ 60 = 105 min.'),
    field('Hora de vencimiento (HH:MM:SS)', '12:02:30', 'Suma al instante local de envío del Request 1 h 45 min. 10:17:30 + 1:45:00 = 12:02:30.'),
  ], 'Usa el Request para identificar el servidor y el ACK para la concesión efectiva. El instante inicial se da en el enunciado.', 'En la trama 83, la opción 54 selecciona 10.39.1.6. Su ACK confirma yiaddr=10.39.1.30 y gateway=10.39.1.2. La duración confirmada es 6300 s = 105 min. Con inicio a las 10:17:30 y sin renovación, vence a las 12:02:30.'),
];

export const specificServices = [
  {
    id: 'nat-pat',
    title: 'NAT/PAT y tablas de traducciones',
    description: 'Sigue quién envía tráfico TCP o UDP, qué destino lo recibe y cómo vuelve cada respuesta.',
    concepts: ['Dirección IPv4 privada', 'Dirección enrutable en Internet', 'Puerto de transporte', 'NAT y PAT', 'Inside local y global', 'Outside local y global'],
    sections: [
      { title: 'Una dirección privada y una identidad exterior', body: 'Una dirección privada pertenece a 10.0.0.0/8, 172.16.0.0/12 o 192.168.0.0/16. Estos bloques se reutilizan en redes privadas y no se anuncian como destinos globales de Internet. Una IPv4 pública globalmente enrutable pertenece a un espacio anunciado de forma global. También existen rangos especiales destinados a documentación y otros usos. Las direcciones exteriores de los ejercicios son didácticas.' },
      { title: 'Qué cambia NAT y qué añade PAT', body: 'Un traductor NAT cambia una dirección IPv4 al pasar un paquete de un dominio a otro. PAT añade la posibilidad de cambiar puertos de transporte. Un puerto es un identificador de 16 bits que el transporte usa para entregar datos al extremo de una aplicación. Con PAT, varios equipos pueden salir con una misma IP y distinguirse por su traducción. TCP establece una conexión. UDP envía datagramas, y el router puede guardar una traducción para ese tráfico aun cuando UDP carece de una apertura de conexión.' },
      { title: 'Las cuatro columnas vistas desde cada lado', body: 'Inside nombra al equipo de la LAN y Outside al que está fuera. Local es la representación en el ámbito interior y global la vista en el ámbito exterior. En la ida por la LAN, origen=Inside local y destino=Outside local. Fuera, origen=Inside global y destino=Outside global. En la vuelta, el servidor es el origen y el cliente el destino. Con PAT de origen, Outside local y Outside global suelen coincidir.' },
      { title: 'Cómo escoger una fila si se repiten IP o puertos', body: 'Pro identifica el transporte, y la pareja IP:puerto ubica cada extremo. Para una respuesta, usa el protocolo y el destino traducido, y corrobora el extremo remoto de la fila. Si la actividad declara una política de asignación, aplícala en ese escenario. En el laboratorio se usa el primer puerto libre desde 4096. Otros traductores pueden seguir políticas diferentes.' },
    ],
    procedure: [
      'Decide si el paquete va de la LAN hacia fuera o vuelve desde un servidor. Indica el protocolo.',
      'En la ida interior, busca el emisor en Inside local y el receptor en Outside local. Dentro de la misma fila lee Inside global y Outside global para la vista exterior.',
      'En el retorno exterior, compara destino con Inside global y origen con Outside global. Lee Outside local → Inside local para reconstruir el retorno interior.',
      'Comprueba IP y puerto por separado y verifica si el enunciado pide un valor anterior o posterior a la traducción.',
    ],
    example: {
      prompt: 'Una fila indica tcp | 198.51.100.60:5201 | 10.26.3.8:43300 | 203.0.113.71:443 | 203.0.113.71:443. Un paquete TCP llega como respuesta. ¿Quién lo recibe dentro?',
      steps: ['La tabla usa el orden Pro, Inside global, Inside local, Outside local y Outside global.', 'La respuesta en el exterior va de 203.0.113.71:443 a 198.51.100.60:5201. La pareja de destino coincide con Inside global.', 'Dentro se aplica la pareja de Inside local como destino. La fuente se lee en Outside local.'],
      answer: 'La respuesta entra en la LAN de 203.0.113.71:443 a 10.26.3.8:43300.',
    },
    traps: ['Inside global es la representación del cliente fuera, incluso si el exterior es otro dominio privado de laboratorio.', 'Un puerto repetido entre TCP y UDP se desambigua con la columna Pro.', 'La presencia de una fila TCP prueba que se registró una traducción. Para confirmar una conexión hay que observar el intercambio correspondiente.', 'En el retorno se invierte quién es origen y quién es destino, pero cada columna sigue representando al mismo extremo.'],
    cheat: ['Ida: LAN Inside local → Outside local. Exterior Inside global → Outside global.', 'Vuelta: exterior Outside global → Inside global. LAN Outside local → Inside local.', 'Busca por Pro y por la pareja IP:puerto, y verifica el remoto. Varias filas pueden compartir una IP exterior.', 'Ejemplo: si UDP :5101 figura como Inside global y Inside local es 10.20.1.9:40200, una respuesta que coincide se entrega a 10.20.1.9:40200.'],
    source: natSource,
    questionIds: questionIds([4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 22, 24, 26, 27, 28]),
    exercises: natExercises,
  },
  {
    id: 'dhcp',
    title: 'DHCPv4 y lectura de capturas',
    description: 'Distingue la IPv4 actual, la solicitada, la ofrecida y la confirmada en una traza.',
    concepts: ['Cliente y servidor DHCP', 'Discover, Offer, Request y ACK', 'Broadcast y unicast', 'Concesión', 'ciaddr, yiaddr y chaddr', 'Opciones DHCP y relay'],
    sections: [
      { title: 'Por qué existe DHCP', body: 'El cliente es el equipo que pide configuración y el servidor es el que administra las asignaciones. DHCPv4 puede entregar la dirección, la máscara de subred, la puerta de enlace y los servidores DNS con una concesión temporal. Se usa UDP. En el enlace del cliente, su puerto es 68 y el servidor usa 67.' },
      { title: 'Descubrir, ofertar, solicitar, confirmar', body: 'Al arrancar sin IP, el cliente suele difundir Discover en la LAN. Difusión significa enviar a todos los equipos del enlace, mientras que unicast se dirige a un destinatario. Uno o varios servidores envían Offer. Luego, un Request en selección anuncia la dirección solicitada y el servidor elegido. El ACK correspondiente confirma la configuración. Los campos y el modo de entrega pueden cambiar cuando un cliente renueva una concesión.' },
      { title: 'Una dirección distinta según el mensaje y el campo', body: 'Client IP Address (ciaddr) expresa la IP que el cliente ya utiliza cuando el estado lo permite, como al renovar. En Discover y Request de selección inicial vale 0.0.0.0. Your IP Address (yiaddr) contiene la IP ofrecida en Offer o asignada en el ACK de adquisición. Requested IP Address (opción 50) es la IP que pide el cliente. Client MAC Address (chaddr) identifica su interfaz. Server Identifier (opción 54) identifica el servidor. En la fase de selección aparece en el Request.' },
      { title: 'Vincula mensajes y confirma los parámetros', body: 'El identificador de transacción xid ayuda a agrupar paquetes. Verifica también el cliente y, si procede, el servidor seleccionado. La opción 53 indica el tipo de mensaje. En el ACK de la transacción lee máscara (opción 1), puerta de enlace (opción 3) y tiempo de concesión en segundos (opción 51). Con relay, giaddr permite relacionar el mensaje con el enlace del cliente. El tramo servidor↔relay puede usar UDP 67 en ambos extremos.' },
    ],
    procedure: [
      'Identifica el tipo mediante la opción 53 y el tramo de captura (cliente o relay).',
      'Agrupa las tramas por xid y comprueba chaddr. Si ves varios Offer, identifica sus servidores mediante la opción 54.',
      'Para responder sobre una IP, precisa si es la actual (ciaddr), solicitada (opción 50), ofrecida (yiaddr de Offer) o confirmada (yiaddr de ACK en adquisición).',
      'Usa el ACK vinculado a la solicitud para determinar máscara, puerta de enlace y concesión. Convierte sus segundos a minutos dividiendo por 60, si se pide.',
    ],
    example: {
      prompt: 'Discover lleva ciaddr 0.0.0.0 y pide 10.30.5.19. Dos Offer proponen 10.30.5.23 (servidor 10.30.5.2) y 10.30.5.24 (servidor 10.30.5.3). Request lleva opción 50 = 10.30.5.24 y opción 54 = 10.30.5.3. El ACK asociado indica yiaddr 10.30.5.24 y una concesión de 5400 s. ¿Qué termina usando el cliente?',
      steps: ['El Discover inicia sin IP utilizable. El valor .19 es una preferencia.', 'El Request indica que el cliente seleccionó el servidor terminado en .3, que ofreció .24.', 'El ACK confirma .24 en yiaddr. Al dividir 5400 entre 60 se obtienen 90 min.'],
      answer: 'El cliente termina con 10.30.5.24 concedida por 10.30.5.3 durante 90 minutos.',
    },
    traps: ['Una oferta aporta una propuesta. La IP finalmente asignada requiere identificar el ACK adecuado.', 'La MAC de destino en una difusión es ff:ff:ff:ff:ff:ff. La MAC del cliente está en chaddr.', 'La IP destino del Request en selección puede ser de difusión a la vez que la opción 54 identifica un servidor concreto.', 'La puerta de enlace y el servidor son funciones distintas. Comprueba las opciones 3 y 54 por separado.', 'Una renovación puede usar ciaddr y unicast. No apliques el esquema de selección inicial a esa trama.'],
    cheat: ['Discover → Offer → Request → ACK. En el enlace del cliente, UDP 68→67 ida y 67→68 vuelta.', 'ciaddr: dirección actual cuando procede. yiaddr: IP ofrecida en Offer o confirmada en ACK. chaddr: MAC del cliente.', 'Opción 50 solicita IP, 54 identifica al servidor, 53 identifica el tipo. En ACK, opción 1 máscara, 3 puerta de enlace y 51 duración en segundos.', 'Relaciona xid y chaddr. Con relay, revisa giaddr. Ejemplo: 4500 s en la opción 51 del ACK = 75 min.'],
    source: dhcpSource,
    questionIds: questionIds([57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 69, 71, 72, 73, 74, 75, 77, 79, 80]),
    exercises: dhcpExercises,
  },
];
