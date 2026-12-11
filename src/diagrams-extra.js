// Diagramas SVG originales; los ejemplos coinciden con el laboratorio didáctico.
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (x, y, value, size = 13, fill = '#dbe9f5', anchor = 'start') => `<text x="${x}" y="${y}" font-family="ui-monospace,monospace" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${escapeText(value)}</text>`;
const r = (x, y, width, height, fill = '#163547', stroke = '#3b7186') => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${fill}" stroke="${stroke}"/>`;
const svg = (title, description, body, height) => `<svg class="diagram" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 ${height}" role="img" aria-label="${escapeText(title)}"><title>${escapeText(title)}</title><desc>${escapeText(description)}</desc><defs><marker id="extra-route-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#43d8c6"/></marker></defs>${body}</svg>`;
const arrow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="#43d8c6" stroke-width="2" marker-end="url(#extra-route-arrow)"/>`;

export function routeMacDiagram() {
  const frame = (x, heading, from, to, ttl) => `${r(x, 220, 350, 245)}${t(x + 18, 249, heading, 15, '#43d8c6')}${t(x + 18, 282, 'ETHERNET II · 14 B', 12, '#96b8cd')}${t(x + 18, 307, `MAC origen  ${from}`, 12)}${t(x + 18, 332, `MAC destino ${to}`, 12)}${t(x + 18, 363, 'IPv4 · SIN NAT', 12, '#96b8cd')}${t(x + 18, 388, 'IP origen   192.168.10.10', 13, '#f9c86c')}${t(x + 18, 413, 'IP destino  192.168.20.20', 13, '#f9c86c')}${t(x + 18, 443, `TTL ${ttl} · Protocol 1 · ICMP 8/0`, 12)}`;
  return svg('El mismo Echo Request antes y después del router', 'PC A 192.168.10.10 envía a PC B 192.168.20.20 a través de un router con interfaces .10.1 y .20.1. En LAN A las MAC son A hacia R-A y TTL 64; en LAN B las MAC son R-B hacia B y TTL 63. Sin NAT las IP permanecen iguales.',
    `${t(380, 28, 'UN DATAGRAMA, DOS TRAMAS DIFERENTES', 16, '#dbe9f5', 'middle')}${r(25, 55, 145, 67)}${t(97, 80, 'PC A', 16, '#dbe9f5', 'middle')}${t(97, 104, '192.168.10.10', 12, '#96b8cd', 'middle')}${r(300, 55, 160, 67, '#175e5a')}${t(380, 80, 'Router R', 16, '#dbe9f5', 'middle')}${t(380, 104, '.10.1 | .20.1', 12, '#dbe9f5', 'middle')}${r(590, 55, 145, 67)}${t(662, 80, 'PC B', 16, '#dbe9f5', 'middle')}${t(662, 104, '192.168.20.20', 12, '#96b8cd', 'middle')}${arrow(174, 88, 295, 88)}${arrow(464, 88, 585, 88)}${t(235, 153, 'LAN A: 192.168.10.0/24', 12, '#43d8c6', 'middle')}${t(565, 153, 'LAN B: 192.168.20.0/24', 12, '#43d8c6', 'middle')}${t(380, 188, 'Los switches de cada LAN no consumen TTL.', 13, '#96b8cd', 'middle')}${frame(20, '01 / A → interfaz R-A', '02:00:00:00:10:10', '02:00:00:00:10:01', 64)}${frame(390, '02 / interfaz R-B → B', '02:00:00:00:20:01', '02:00:00:00:20:20', 63)}${t(380, 503, 'MAC: siguiente salto local. IP: extremos de la comunicación.', 13, '#43d8c6', 'middle')}${t(380, 531, 'R retira Ethernet, reduce TTL, actualiza checksum IPv4 y crea otra trama.', 12, '#dbe9f5', 'middle')}`,
    555);
}

export function captureDiagram() {
  const rows = [
    ['1', '0.000', '192.168.10.10', 'Broadcast', 'ARP', '60', '¿Quién tiene .10.1?'],
    ['2', '0.002', '192.168.10.1', '192.168.10.10', 'ARP', '60', 'Respuesta unicast'],
    ['3', '0.003', '192.168.10.10', '192.168.20.20', 'ICMP', '74', 'Echo Request'],
    ['4', '0.007', '192.168.20.20', '192.168.10.10', 'ICMP', '74', 'Echo Reply'],
  ];
  const xs = [28, 66, 137, 290, 447, 508, 553];
  const headers = ['Nº', 'Tiempo', 'Origen', 'Destino', 'Proto.', 'Bytes', 'Información'];
  const line = (y, text, color = '#dbe9f5') => t(39, y, text, 13, color);
  return svg('Captura didáctica simulada: ARP y Echo Request entre dos redes', 'La fila seleccionada contiene una trama Ethernet de PC A a su gateway; el IPv4 que transporta va de A a B remoto. Frame 74 bytes sin FCS, IPv4 total 60, cabecera 20, ICMP 8 y datos de eco 32. Los tiempos y paquetes son inventados para entrenamiento, no una captura real.',
    `${t(28, 29, 'CAPTURA DIDÁCTICA SIMULADA · observada en LAN A', 14, '#43d8c6')}${r(20, 48, 720, 178)}${headers.map((label, i) => t(xs[i], 72, label, 11, '#96b8cd')).join('')}${rows.map((row, index) => `${index === 2 ? '<rect x="21" y="145" width="718" height="32" fill="#175e5a"/>' : ''}${row.map((value, col) => t(xs[col], 104 + index * 32, value, col === 6 ? 10 : 11)).join('')}`).join('')}${r(20, 245, 720, 328)}${line(273, '▼ Frame 3 · 74 bytes capturados · sin FCS ni VLAN', '#43d8c6')}${line(307, '▼ Ethernet II · EtherType 0x0800')}${line(334, '  Origen:  02:00:00:00:10:10  (PC A)')}${line(361, '  Destino: 02:00:00:00:10:01  (gateway R-A)')}${line(395, '▼ IPv4 · IHL 5 (20 B) · Total Length 60 B')}${line(422, '  Origen: 192.168.10.10 → Destino: 192.168.20.20', '#f9c86c')}${line(449, '  TTL 64 · Protocol 1 · Identification 0x1234')}${line(483, '▼ ICMP Echo Request · Type 8 · Code 0')}${line(510, '  Identifier 0x0042 · Sequence 1 · Datos de eco 32 B')}${line(547, '  14 Ethernet + 20 IPv4 + 8 ICMP + 32 datos = 74 B', '#43d8c6')}${t(380, 607, 'La IP destino es B; la MAC destino es la del siguiente salto R-A.', 13, '#dbe9f5', 'middle')}`,
    630);
}

export function subnetBinaryDiagram() {
  return svg('Operación AND para obtener la red 192.168.10.64/26', 'Para 192.168.10.70/26 se conserva el prefijo de 26 bits. Último octeto de IP 01000110, máscara 11000000, resultado 01000000 que equivale a 64. Red .64, difusión .127, hosts .65 a .126.',
    `${t(380, 30, '192.168.10.70 /26', 18, '#dbe9f5', 'middle')}${r(20, 55, 720, 180)}${t(44, 87, 'Último octeto', 13, '#96b8cd')}${t(44, 119, 'IP:     70', 14)}${t(44, 156, 'Máscara:192', 14)}${t(44, 204, 'Red:    64', 14, '#43d8c6')}${[...'01000110'].map((b, i) => t(300 + i * 43, 119, b, 23, i < 2 ? '#f9c86c' : '#dbe9f5')).join('')}${[...'11000000'].map((b, i) => t(300 + i * 43, 156, b, 23, i < 2 ? '#f9c86c' : '#96b8cd')).join('')}<path d="M286 175H625" stroke="#3b7186"/>${[...'01000000'].map((b, i) => t(300 + i * 43, 204, b, 23, '#43d8c6')).join('')}${t(321, 264, '2 bits de red', 12, '#f9c86c', 'middle')}${t(489, 264, '6 bits de host', 12, '#96b8cd', 'middle')}${t(380, 301, 'Red .64 · Hosts .65–.126 · Broadcast .127', 14, '#43d8c6', 'middle')}${t(380, 331, '6 bits de host → 64 direcciones → 62 hosts convencionales', 13, '#dbe9f5', 'middle')}`,
    355);
}
