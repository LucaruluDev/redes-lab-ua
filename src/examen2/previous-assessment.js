// Answer criteria for attempts already in progress before the academic audit.
export const previousActivities = {
  'E2-P3-057': {
    prompt: "Un envío UDP de aplicación de 1700 bytes se fragmenta con IPv4 de 20 bytes, DF=0 y MTU 1000. El primero lleva 976 bytes de carga IPv4. ¿Cuánto vale Total Length del segundo?",
  },
  'E2-P3-075': {
    prompt: "En el caso anterior se mide 8 Mbps, por debajo tanto de 10 como de 100 Mbps. ¿Qué evidencia puede ayudar a escoger entre rutas?",
  },
  'E2-X3-002': {
    prompt: "Sobre una captura guardada, escribe el filtro de visualización más corto para ver ambos sentidos del servicio de eco UDP 7. A continuación escribe el filtro que muestra exclusivamente los datagramas UDP dirigidos al puerto 7.",
    answers: [
      ["udp.port == 7","udp.port==7","udp.port eq 7"],
      ["udp.dstport == 7","udp.dstport==7","udp.dstport eq 7"],
    ],
  },
  'E2-X3-006': {
    answers: [
      ["32","32 bytes","32 b"],
      ["668","668 bytes","668 b"],
      ["1536","1536 bytes","1536 b","1 536"],
    ],
  },
  'E2-X3-015': {
    answers: [
      ["eco","eco udp","echo","udp echo"],
      ["puerto inalcanzable","puerto no alcanzable","puerto cerrado","destino inalcanzable: puerto inalcanzable","port unreachable"],
    ],
  },
  'E2-X3-017': {
    prompt: "Define los parámetros de cliente y servidor que seleccionarías en un ensayo Iperf 2 UDP de 8 segundos, con servidor 127.0.0.1, puerto 8096 y tasa ofrecida 2 Mbps. Anota el flag que habilita UDP, la opción y el valor que fijan la tasa ofrecida y la opción y el valor que fijan el tiempo. Después escribe en tu hoja ambos comandos completos.",
    answers: [
      ["-u"],
      ["-b 2M","-b 2000K","-b 2000000"],
      ["-t 8"],
    ],
  },
  'E2-X3-018': {
    answers: [
      ["12","12 Mbps","12 Mbit/s"],
      ["24","24 Mbps","24 Mbit/s"],
      ["7,5","7.5","7,5 %","7.5 %","7,5%","7.5%"],
      ["2220","2 220","2220 datagramas"],
    ],
  },
  'E2-X3-019': {
    answers: [
      ["16","16 Mbps","16 Mbit/s"],
      ["12,8","12.8","12,8 Mbps","12.8 Mbps"],
    ],
  },
  'E2-P4-041': {
    prompt: "Si 10.30.12.0/24 y 10.30.13.0/24 comparten el mismo siguiente salto, ¿qué prefijo las cubre exactamente?",
  },
  'E2-P4-042': {
    prompt: "¿Qué resumen exacto representa los cuatro /24 con terceros octetos 40, 41, 42 y 43?",
  },
  'E2-X4-005': {
    prompt: "Escribe un filtro de visualización que mantenga los SYN iniciales con destino 203.0.113.92 por TCP, sin incluir SYN/ACK.",
    answers: [
      ["ip.dst == 203.0.113.92 && tcp.flags.syn == 1 && tcp.flags.ack == 0","ip.dst == 203.0.113.92 && tcp.flags.ack == 0 && tcp.flags.syn == 1","tcp.flags.syn == 1 && tcp.flags.ack == 0 && ip.dst == 203.0.113.92","tcp.flags.syn == 1 && ip.dst == 203.0.113.92 && tcp.flags.ack == 0","tcp.flags.ack == 0 && tcp.flags.syn == 1 && ip.dst == 203.0.113.92","tcp.flags.ack == 0 && ip.dst == 203.0.113.92 && tcp.flags.syn == 1","ip.dst == 203.0.113.92 and tcp.flags.syn == 1 and tcp.flags.ack == 0"],
    ],
  },
  'E2-X4-012': {
    prompt: "A y B viven en 10.10.0.0/24 y 10.10.2.0/24, detrás de R1 y R2. En su enlace, R1=10.10.9.1/30 y R2=10.10.9.2/30. R1 tiene una ruta a 10.10.2.0/24 vía R2. R2 solo tiene sus redes directas. Escribe el ajuste mínimo en R2 y explica el fallo.",
    answers: [
      ["10.10.0.0/24"],
      ["10.10.9.1"],
    ],
  },
  'E2-X4-013': {
    prompt: "Un host A=10.2.3.9 envía a D=10.2.9.44 por un router. Su interfaz del lado A es 10.2.3.1. Escribe a quién hace ARP A y la IP destino del paquete en ambas LAN. Explica qué pasa con las MAC si el router está conectado a ambas por Ethernet.",
    answers: [
      ["10.2.3.1"],
      ["10.2.9.44"],
    ],
  },
  'E2-X4-015': {
    prompt: "En un Discover antes de configurar IPv4, con Ethernet y opción 50=10.4.3.29, escribe IP origen, destino IPv4 y MAC de destino. Después explica el significado de 10.4.3.29.",
    answers: [
      ["0.0.0.0"],
      ["255.255.255.255"],
      ["ff:ff:ff:ff:ff:ff","ff-ff-ff-ff-ff-ff","ffffffffffff"],
    ],
  },
  'E2-X4-017': {
    answers: [
      ["10.4.1.76/24"],
      ["10.4.1.1"],
      ["10.4.8.53"],
      ["2 h 30 min","2h 30min","2 h 30 m","2 horas y 30 minutos","2:30","2h30"],
    ],
  },
};
