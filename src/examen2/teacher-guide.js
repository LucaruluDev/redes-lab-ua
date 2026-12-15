// Ejemplos propios. Cada contraste se reutiliza en el repaso y en la corrección.
export const contrasts = {
  mss: [
    'Durante la apertura se toma el menor MSS de los extremos. Al enviar datos se habla de ajustar ese valor a la red intermedia.',
    'Cada extremo anuncia lo que puede recibir. El emisor respeta el MSS recibido y el máximo de su ruta. PMTUD ajusta la carga efectiva en ese sentido sin renegociar la opción MSS. En el caso clásico con DF activo, el router descarta el paquete demasiado grande y envía un ICMP de tipo 3, código 4. El emisor puede reducir el tamaño si recibe el aviso.',
    [9293, 1191],
  ],
  header: [
    'Lo importante del ejemplo es que la apertura sin datos cabe en el enlace de 500 B. Se menciona un total de 46 B.',
    'IPv4 y TCP mínimos suman 40 B. Un SYN con solo la opción MSS suma 44 B a nivel IP. Las opciones y el relleno de Ethernet se contabilizan en su capa. Los 46 B no son un tamaño fijo de apertura.',
    [791, 9293],
  ],
  offline: [
    'Con el destino apagado no se establece la conexión. La explicación extiende esa conclusión al envío del propio SYN.',
    'En Ethernet, sin una MAC conocida ni respuesta ARP en la misma LAN, el SYN no sale en una trama. Con una entrada válida en caché o un router accesible hacia una red remota, sí puede salir. El equipo apagado no enviará SYN/ACK.',
    [826, 9293],
  ],
  login: [
    'La explicación asocia el inicio de la comunicación con un usuario y una contraseña.',
    'TCP establece la conexión ordinaria mediante SYN, SYN/ACK y ACK. La autenticación de un servicio pertenece a otra capa y no es un requisito de esa apertura.',
    [9293],
  ],
  broadcast: [
    'Se describe un SYN de difusión que quedaría esperando respuesta.',
    'TCP debe rechazar una apertura normal hacia una IP de difusión o multidifusión (RFC 9293, MUST-46). Observar un paquete aislado no implica que se pueda establecer esa conexión. UDP admite difusión local y no garantiza respuesta.',
    [9293, 1122],
  ],
  segment: [
    'En los ejercicios de segmentación TCP se trabaja con paquetes IPv4 sin fragmentar, con offset cero.',
    'TCP divide un flujo en segmentos, cada uno con su cabecera. IPv4 puede fragmentar un datagrama que lleve TCP o UDP si DF vale 0. Solo los fragmentos posteriores tienen desplazamiento positivo. TCP Data Offset mide la cabecera TCP en palabras de 4 B.',
    [791, 9293],
  ],
  offset: [
    'Los cortes se indican en bytes. El segundo empieza en 1480 B. Si se añade otro bloque igual, el tercer inicio se acumula hasta 2960 B.',
    'El campo Fragment Offset de IPv4 cuenta bloques de 8 B desde el principio de la carga IP original. Para 0, 1480 y 2960 B se codifican 0, 185 y 370. Comprueba qué unidad pide el enunciado o muestra el analizador.',
    [791],
  ],
  icmp: [
    'Ante un puerto UDP cerrado, la aplicación decide cómo reaccionar. IP no vuelve a enviar el mensaje.',
    'La pila procesa el error ICMP Port Unreachable y lo comunica al transporte. UDP debe pasarlo a la capa de aplicación. Su presentación depende del sistema y la API. Sin aviso tampoco se puede concluir que el datagrama se entregó.',
    [1122, 768],
  ],
  ack: [
    'Se supone una respuesta ACK sin datos tras recibir el segmento completo en orden.',
    'El ACK acumulativo indica el primer byte pendiente. Puede retrasarse o viajar con datos de respuesta. PSH no obliga a enviar un ACK puro inmediato ni consume secuencia.',
    [9293],
  ],
  ports: [
    'En el modelo de clase se admiten puertos iguales en equipos privados distintos y se descarta repetir el origen en un solo equipo.',
    'Dos conexiones TCP simultáneas pueden compartir IP y puerto locales si difiere la IP o el puerto remoto y el sistema permite esa reutilización. La misma cuádrupla completa no identifica dos conexiones simultáneas. NAT puede conservar la misma traducción para el mismo extremo interno frente a destinos diferentes.',
    [9293, 5382],
  ],
  internet: [
    'En la maqueta de prácticas NAT permite salir a Internet y la tabla muestra las traducciones hacia el exterior.',
    'Se presuponen puerta, rutas de ida y vuelta, traducción válida y tráfico permitido. Dos equipos que se comunican directamente en su LAN no pasan por NAT. En otras redes puede haber traducción entre zonas internas.',
    [3022, 5382],
  ],
};

export const guide = [
  {
    title: 'MSS al conectar y al enviar',
    intro: 'La MTU limita el paquete IP entero. El MSS anunciado indica cuántos bytes de datos TCP admite el receptor en un segmento. En estos cálculos usamos IPv4 de 20 B, TCP de 20 B en los datos y segmentos llenos salvo el último.',
    formula: 'Sin opciones, carga máxima = mínimo entre MSS recibido y MTU de ruta − 40. Segmentos = redondear hacia arriba (datos / carga máxima).',
    examples: [
      'Apertura con MTU 1500 y 1000 B y un enlace de 500 B. PC1 anuncia 1460 y PC2 anuncia 960. PC1 recibe 960. El mínimo de clase es 960 B. Los SYN pequeños atraviesan el enlace intermedio sin descubrir su límite.',
      'PC1 envía 600 B. Con DF activo, 640 B no caben en 500. Tras recibir el ICMP de fragmentación necesaria, PMTUD deja 500 − 40 = 460 B útiles. Se reenvían 460 + 140, en paquetes de 500 y 180 B.',
      'Ambos extremos y la ruta admiten 2500 B. Para 2500 B de datos caben 2460 B en el primer segmento y quedan 40 B para el segundo. Cada uno lleva su propia cabecera TCP.',
    ],
    notes: ['mss', 'header', 'segment'], ids: ['1-101','1-102','1-103','1-104','1-206','1-207','1-005'],
  },
  {
    title: 'Qué ocurre al enviar un SYN',
    intro: 'Antes de preguntar por la respuesta, comprueba si se puede alcanzar al siguiente salto y si el servidor está activo. Supón un SYN válido sin datos, sin filtrado ni pérdidas.',
    formula: 'SYN con SEQ = x → SYN/ACK con ACK = x + 1 → ACK del cliente que confirma el SYN del servidor.',
    examples: [
      'Un servidor que escucha y acepta la apertura responde con SYN/ACK. Si el puerto está cerrado, el host activo responde con RST/ACK. Si está apagado, ese host no responde. El silencio también puede deberse a pérdidas o filtros.',
      'Un PC apagado en otra LAN no responde a ARP en tu LAN. Para llegar a esa red, tu equipo busca la MAC de la puerta local. Si la conoce, puede enviar el SYN al router.',
    ],
    notes: ['offline','login','broadcast'], ids: ['1-201','1-202','1-203','1-204','1-205','1-007'],
  },
  {
    title: 'UDP y los dos significados de offset',
    intro: 'UDP añade una cabecera de 8 B al mensaje. Si IPv4 lo divide, cada fragmento lleva su propia cabecera IP. La de UDP solo aparece al comienzo del primero. Supón DF = 0 e IPv4 de 20 B.',
    formula: 'UDP Length = datos + 8. Carga no final máxima = 8 × parte entera de ((MTU − 20) / 8). Total Length = 20 + carga de ese fragmento.',
    examples: [
      '1500 B de aplicación y MTU 1500. UDP mide 1508 B e IPv4 original 1528 B. En el primero caben 1480 B de carga IP (8 de UDP y 1472 de datos). Quedan 28 B de datos.',
      'Los totales IP son 1500 y 48 B. MF vale 1 y 0. Ambos conservan la misma identificación. Los inicios son 0 y 1480 B, codificados como 0 y 185.',
      'Variante con 3000 B de datos. Reparte 3008 en 1480 + 1480 + 48. Totales de 1500, 1500 y 68 B. MF vale 1, 1 y 0. El tercer inicio es 2960 B, que se codifica como 370.',
      'Un envío UDP unicast a un puerto cerrado puede provocar ICMP de destino inalcanzable, código 3. En difusión local puede haber cero o varios receptores. Solo habrá respuestas si la aplicación y la red lo permiten.',
    ],
    notes: ['offset','icmp'], ids: ['2-101','2-102','2-103','2-104','2-201','2-202','2-203','2-204'],
  },
  {
    title: 'Una captura TCP, varias preguntas',
    intro: 'Cada sentido tiene su propia secuencia. Lee primero las direcciones y los flags. La ventana la anuncia quien envía ese paquete y expresa capacidad de recepción. Usa números absolutos en estos ejemplos recreados.',
    formula: 'En orden y sin huecos, ACK = SEQ + datos + SYN + FIN (módulo 2³²). Opciones y relleno = 4 × Data Offset − 20 B.',
    examples: [
      'Ejemplo simulado hacia 192.168.1.136. El SYN/ACK lleva SEQ 7000, ACK 401, ventana 8192 y Data Offset 8. Sin datos en la apertura, el destinatario contesta con ACK 7001 y SEQ 401. Había empezado con SYN de SEQ 400.',
      'La ventana visible del emisor es 8192. La ventana de la respuesta es desconocida. La cabecera TCP mide 8 × 4 = 32 B y hay 12 B para opciones y relleno. Los números de secuencia y ventana se han elegido para practicar.',
      'SEQ 1000, 2000 B de datos y PSH. Los bytes ocupan del 1000 al 2999. Si se reciben en orden, el ACK es 3000. Con FIN adicional sería 3001. Un ACK puro no avanza la secuencia.',
    ],
    notes: ['ack'], ids: ['3-101','3-102','3-103','3-104','3-105','3-106'],
  },
  {
    title: 'NAT/PAT y el puerto de origen',
    intro: 'NAT traduce direcciones. PAT también distingue puertos. Lee el protocolo antes de comparar las cuatro columnas de direcciones y puertos. UDP se estudia como flujo, sin apertura TCP.',
    formula: 'Flujo = protocolo + IP y puerto de origen + IP y puerto de destino.',
    examples: [
      'Dos equipos privados usan TCP 41000 hacia el mismo servidor. Al compartir dirección pública, PAT puede asignarles puertos públicos 41000 y 41001 para dirigir cada respuesta al equipo correcto.',
      'Ejemplo de cuatro columnas. Inside global es 198.51.100.8:41001, la traducción del Inside local 10.0.0.9:41000. Outside local es el servidor visto desde dentro y Outside global su extremo real. Ambos valen 203.0.113.7:443 si el exterior no se traduce.',
      'Un único cliente 10.0.0.9:41000 puede hablar por TCP con 203.0.113.7:443 y 203.0.113.8:443 si su sistema permite compartir el extremo local. Cambia la IP remota. Un flujo UDP con los mismos números se distingue por el protocolo.',
    ],
    notes: ['ports','internet'], ids: ['4-201','4-202','4-203','4-204','4-205','4-206','4-207','4-001','4-005'],
  },
  {
    title: 'DHCP y el origen 0.0.0.0',
    intro: 'El cliente necesita pedir una dirección antes de poder usarla. En una adquisición inicial sin configurar, 0.0.0.0 representa la ausencia de IP propia utilizable. No se asigna como dirección ordinaria de un host.',
    formula: 'Discover → Offer → Request → ACK. Distingue origen IPv4, ciaddr, yiaddr y opción 50.',
    examples: [
      'Un Discover sale de 0.0.0.0 hacia 255.255.255.255. Aunque la opción 50 pida 10.0.0.17, todavía no acredita una concesión.',
      'Si el Offer propone 10.0.0.20 y el cliente la selecciona, busca el ACK del mismo intercambio para confirmar la dirección en yiaddr. En una renovación el cliente ya puede usar su IP en ciaddr.',
    ],
    notes: [], ids: ['5-201','5-202','5-001','5-004','5-005'],
  },
  {
    title: 'Completar una tabla de rutas',
    intro: 'Empieza por las filas dadas. En el ejemplo de P4S2, las columnas son destino, máscara y puerta de enlace. Para una red directa se anota como puerta la IP propia. Para una remota se usa la IP del vecino en el enlace compartido.',
    formula: 'Destino = IP AND máscara. Elige la coincidencia de prefijo más largo. La interfaz de salida es local al router que estás completando.',
    examples: [
      'Ejemplo de práctica creado para este repaso. R1 tiene p12 con 10.0.0.1/30 y R2 tiene p21 con 10.0.0.2/30. La red del enlace es 10.0.0.0, máscara 255.255.255.252. Su puerta en la tabla de R1 es 10.0.0.1.',
      'R2 tiene otra interfaz 10.0.9.65/26. En R1 completa el destino 10.0.9.64, máscara 255.255.255.192 y puerta 10.0.0.2. La salida de R1 es p12. Comprueba también que R2 tenga ruta de regreso.',
    ],
    notes: [], ids: ['6-101','6-102','6-103','6-104','6-105','6-106','6-002'],
  },
];
