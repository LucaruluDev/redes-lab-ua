import {inspectFilter, labCapture, patPublicIp, routePacket, routingTables, simulatePmtud, translatePat} from './lab-engine.js';

const labs = [
  ['pmtud', 'TCP y MTU del camino', mountPmtud],
  ['route', 'Encaminamiento estático', mountRouting],
  ['pat', 'Traducciones NAT/PAT', mountPat],
  ['capture', 'Wireshark simulado', mountCapture]
];

export const labCount = labs.length;

export function mountLabs(root) {
  root.innerHTML = `<div class="exam-labs"><div class="tabs" role="group" aria-label="Elegir laboratorio">${labs.map(([id, name], index) => `<button type="button" class="tab${index === 0 ? ' active' : ''}" data-lab="${id}" aria-pressed="${index === 0}" aria-controls="exam-lab-${id}">${name}</button>`).join('')}</div>${labs.map(([id, name], index) => `<section class="card" id="exam-lab-${id}" aria-label="${name}"${index === 0 ? '' : ' hidden'}></section>`).join('')}</div>`;
  for (const [id, , mount] of labs) mount(root.querySelector(`#exam-lab-${id}`));
  root.querySelector('.tabs').addEventListener('click', event => {
    const selected = event.target.closest('[data-lab]');
    if (!selected) return;
    for (const button of root.querySelectorAll('[data-lab]')) {
      const active = button === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      root.querySelector(`#exam-lab-${button.dataset.lab}`).hidden = !active;
    }
  });
}

function table(head, rows) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="Tabla desplazable"><table><thead><tr>${head.map(name => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function values(items) {
  return `<dl class="results-grid lab-values">${items.filter(([, value]) => value !== undefined).map(([label, value]) => `<div class="result-cell"><dt class="small muted">${label}</dt><dd class="mono">${value}</dd></div>`).join('')}</dl>`;
}

function numeric(name, label, value, min, max) {
  return `<label class="field">${label}<input required name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="1" inputmode="numeric"></label>`;
}

function explain(title, body) {
  return `<details class="lab-answer"><summary>${title}</summary><div>${body}</div></details>`;
}

function diagram(svg) {
  return `<figure class="lab-diagram"><div class="lab-diagram-scroll" tabindex="0" role="region" aria-label="Diagrama ampliable">${svg}</div><label class="check-label"><input type="checkbox" data-lab-zoom> Ampliar esquema</label></figure>`;
}

function submitForm(form, update) {
  const error = form.querySelector('[data-error]');
  const run = () => {
    try {
      error.textContent = '';
      update(Object.fromEntries(new FormData(form)));
    } catch (problem) {
      error.textContent = problem.message;
    }
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    run();
  });
  return run;
}

function stepThrough(root, render) {
  root.innerHTML = `<div class="actions lab-stepper"><button type="button" class="btn secondary small" data-prev>Anterior</button><button type="button" class="btn secondary small" data-next>Siguiente</button><span class="small muted" data-position aria-live="polite"></span></div><div data-step></div>`;
  const previous = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  const position = root.querySelector('[data-position]');
  const target = root.querySelector('[data-step]');
  let items = [];
  let index = 0;
  const show = () => {
    previous.disabled = index === 0;
    next.disabled = index >= items.length - 1;
    position.textContent = `Paso ${index + 1} de ${items.length}`;
    const zoomed = target.querySelector('[data-lab-zoom]')?.checked;
    target.innerHTML = render(items[index]);
    if (zoomed) target.querySelector('[data-lab-zoom]').checked = true;
  };
  previous.addEventListener('click', () => { index--; show(); });
  next.addEventListener('click', () => { index++; show(); });
  return nextItems => { items = nextItems; index = 0; show(); };
}

function pmtudDiagram(packet) {
  const nodeX = {A: 74, R: 260, B: 446};
  const from = nodeX[packet.from];
  const to = nodeX[packet.to];
  const sign = Math.sign(to - from);
  return diagram(`<svg viewBox="0 0 520 132" role="img" aria-label="${packet.event}, de ${packet.from} a ${packet.to}"><defs><marker id="exam-lab-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 Z" fill="var(--cyan)"/></marker></defs><path class="lab-line" d="M103 96H417"/><path class="lab-flow" d="M${from + sign * 18} 47H${to - sign * 18}" marker-end="url(#exam-lab-arrow)"/><text x="260" y="27">${packet.event}</text>${[['A', 'Emisor'], ['R', 'Router'], ['B', 'Receptor']].map(([id, name]) => `<rect class="lab-node" x="${nodeX[id] - 33}" y="76" width="66" height="39" rx="8"/><text x="${nodeX[id]}" y="101">${name}</text>`).join('')}</svg>`);
}

function packetFields(packet) {
  const fields = [['Origen IPv4', packet.ipSrc], ['Destino IPv4', packet.ipDst], ['Longitud IP', `${packet.total} B`], ['Protocolo IP', packet.ipProto], ['DF', packet.df], ['MAC de origen', packet.ethSrc], ['MAC de destino', packet.ethDst]];
  if (packet.tcp) {
    const tcp = packet.tcp;
    fields.push(['Puertos TCP', `${tcp.src} → ${tcp.dst}`], ['SEQ', tcp.seq], ['ACK', tcp.ack], ['Datos TCP', `${tcp.payload} B`], ['SYN / ACK', `${tcp.syn} / ${tcp.ackFlag}`], ['MSS anunciado', tcp.mss === undefined ? undefined : `${tcp.mss} B`]);
  }
  if (packet.icmpType !== undefined) fields.push(['Tipo / código ICMP', `${packet.icmpType} / ${packet.icmpCode}`], ['Next-Hop MTU', packet.nextMtu === undefined ? undefined : `${packet.nextMtu} B`]);
  if (packet.udp) fields.push(['Puertos UDP', `${packet.udp.src} → ${packet.udp.dst}`], ['Longitud UDP', `${packet.udp.length} B`]);
  if (packet.dhcp) {
    const dhcp = packet.dhcp;
    fields.push(['Transacción (xid)', dhcp.xid], ['Bit BROADCAST', dhcp.broadcast], ['MAC del cliente (chaddr)', dhcp.chaddr], ['Tipo DHCP (op. 53)', dhcp.type], ['ciaddr', dhcp.ciaddr], ['yiaddr', dhcp.yiaddr], ['giaddr', dhcp.giaddr], ['Servidor (op. 54)', dhcp.server], ['IP solicitada (op. 50)', dhcp.requested], ['Máscara (op. 1)', dhcp.mask], ['Puerta de enlace (op. 3)', dhcp.gateway], ['Tiempo de cesión (op. 51)', dhcp.lease === undefined ? undefined : `${dhcp.lease} s`]);
  }
  return values(fields) + (packet.quoted ? explain('Datagrama citado por ICMP', `${values([['Origen citado', packet.quoted.ipSrc], ['Destino citado', packet.quoted.ipDst], ['Longitud IP original', `${packet.quoted.total} B`], ['SEQ citado', packet.quoted.tcp?.seq], ['Puerto UDP destino citado', packet.quoted.udp?.dst]])}`) : '');
}

function mountPmtud(panel) {
  panel.innerHTML = `<h2>TCP y MTU del camino</h2><p>Predice cuánto puede enviar TCP en el primer segmento que llegue. La MTU limita el datagrama IPv4 entero. El MSS anunciado limita únicamente sus datos TCP.</p>
  <form><div class="fields">${numeric('bytes', 'Datos a enviar (B)', 1800, 1, 8000)}${numeric('receiverMss', 'MSS del receptor (B)', 1460, 28, 1460)}${numeric('bottleneckMtu', 'MTU del cuello de botella (B)', 1000, 68, 1500)}</div><button class="btn" type="submit">Generar secuencia</button><p class="error" data-error role="alert"></p></form>
  <div data-pmtud-activity></div><div data-pmtud-steps></div><p class="small muted lab-source">Práctica 3 §5.1.3 y sesión 1. La MTU inicial es 1500 B. Los segmentos de datos usan cabeceras IPv4 y TCP de 20 B cada una. Se muestra un ACK por segmento para seguir los bytes. <a href="https://www.rfc-editor.org/rfc/rfc1191.html#section-4">RFC 1191 §4</a></p>`;
  const steps = stepThrough(panel.querySelector('[data-pmtud-steps]'), packet => `${pmtudDiagram(packet)}${packetFields(packet)}${pmtudNote(packet)}`);
  const activity = panel.querySelector('[data-pmtud-activity]');
  const load = submitForm(panel.querySelector('form'), settings => {
    const result = simulatePmtud(settings);
    activity.innerHTML = `<div class="lab-activity"><form><label>¿Cuántos bytes de datos lleva el primer segmento que llega?<input name="prediction" required type="number" min="1" max="1460" inputmode="numeric"></label><button class="btn secondary small" type="submit">Comprobar predicción</button><p role="status" data-prediction></p></form>${explain('Ver cálculo', `<p>El emisor intenta <strong>${result.firstPayload} B</strong> de datos. ${result.needsIcmp ? `El datagrama suma ${result.firstPayload + 40} B y supera la MTU de ${Number(settings.bottleneckMtu)} B. Tras el ICMP, el límite de datos del camino es ${Number(settings.bottleneckMtu)} − 20 − 20 = ${Number(settings.bottleneckMtu) - 40} B.` : 'Ese datagrama cabe en el camino.'} El primer segmento que llega lleva <strong>${result.firstDelivered} B</strong> de datos.</p>`)}</div>`;
    activity.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const correct = Number(event.currentTarget.elements.prediction.value) === result.firstDelivered;
      activity.querySelector('[data-prediction]').textContent = correct ? 'Correcto. Sigue los números de secuencia en la captura.' : 'Revisa los 40 B de cabeceras y los límites de MSS y MTU.';
    });
    steps(result.trace);
  });
  load();
}

function pmtudNote(packet) {
  if (packet.dropped) return '<p>DF está activo. El router descarta este datagrama porque supera la MTU del enlace de salida.</p>';
  if (packet.nextMtu) return '<p>El router comunica la MTU al emisor. TCP mantiene la conexión y vuelve a transmitir desde el mismo SEQ con menos datos por segmento.</p>';
  if (packet.tcp.syn) return '<p>SYN consume una posición de secuencia y anuncia el MSS que admite este extremo al recibir.</p>';
  if (packet.tcp.payload) return '<p>El número de secuencia identifica el primer byte de datos. El ACK del receptor indica el siguiente byte esperado.</p>';
  return '<p>Este ACK lleva cero bytes de datos y deja intacto el SEQ del extremo que lo envía.</p>';
}

function routeDiagram(step) {
  const nodes = [['R1', 260, 121], ['R2', 105, 121], ['R3', 415, 121], ['LAN C', 105, 211], ['LAN D', 415, 211], ['LAN A', 153, 32], ['LAN B', 260, 32], ['LAN E', 367, 32]];
  const lines = [['PPP A', 137, 121, 228, 121], ['PPP B', 292, 121, 383, 121], ['C', 105, 141, 105, 191], ['D', 415, 141, 415, 191], ['A', 234, 103, 172, 49], ['B', 260, 101, 260, 52], ['E', 286, 103, 348, 49]];
  const useLink = ['reenvío', 'entrega por enlace directo'].includes(step.action);
  const links = lines.map(([id, x1, y1, x2, y2]) => {
    const active = useLink && step.chosen?.link === id;
    const reverse = (id === 'PPP A' && step.router === 'R1') || (id === 'PPP B' && step.router === 'R3');
    return `<line class="${active ? 'lab-flow' : 'lab-line'}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${active ? ` marker-${reverse ? 'start' : 'end'}="url(#exam-route-arrow)"` : ''}/>`;
  }).join('');
  return diagram(`<svg viewBox="0 0 520 240" role="img" aria-label="Topología de cinco LAN y dos enlaces PPP. Router actual ${step.router}"><defs><marker id="exam-route-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" fill="var(--cyan)"/></marker></defs>${links}<text x="183" y="148">PPP A</text><text x="339" y="148">PPP B</text>${nodes.map(([id, x, y]) => `<rect class="lab-node${id === step.router ? ' current' : ''}" x="${x - 32}" y="${y - 19}" width="64" height="38" rx="8"/><text x="${x}" y="${y + 6}">${id}</text>`).join('')}</svg>`);
}

function mountRouting(panel) {
  panel.innerHTML = `<h2>Encaminamiento estático</h2><p>Elige el router que recibe el paquete y una IP de host como destino. Sigue qué prefijos coinciden, cuál gana y qué enlace usa cada router.</p>
  <form><div class="fields"><label class="field">Router de entrada<select name="startRouter"><option>R2</option><option>R1</option><option>R3</option></select></label><label class="field">Destino IPv4<input required name="destination" value="10.77.9.36" inputmode="decimal" spellcheck="false"></label>${numeric('ttl', 'TTL al llegar al primer router', 12, 1, 255)}</div><button class="btn" type="submit">Seguir paquete</button><p data-error class="error" role="alert"></p></form>
  <div class="lab-activity"><p>Si R2 recibe un paquete destinado a <code>10.77.8.37</code>, coinciden <code>10.77.8.0/24</code> y <code>10.77.0.0/16</code>. Decide qué prefijo se usará y si hace falta otro router.</p>${explain('Ver solución', '<p>Gana <code>10.77.8.0/24</code>, el prefijo más largo. R2 tiene la LAN C conectada y entrega por ese enlace. Prueba el destino inicial <code>10.77.9.36</code> con TTL 3 y 4. El /16 también coincide con direcciones sin red asignada. Prueba <code>10.77.99.1</code> desde R2: R2 lo reenvía y R1 lo descarta por falta de ruta.</p>')}</div>
  <div data-route-steps></div><p class="small muted lab-source">Práctica 4 §5.2 y sesión 2. Topología didáctica con 7, 3 y 5 entradas, sin ruta por defecto. La práctica pide conectividad entre las cinco LAN. R2 utiliza un resumen amplio; la topología no garantiza conectividad a direcciones de gestión de enlaces PPP remotos. <a href="https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3">RFC 1812 §5.2.4.3</a></p>`;
  const steps = stepThrough(panel.querySelector('[data-route-steps]'), step => {
    const rows = routingTables[step.router].map(route => `<tr${route === step.chosen ? ' class="lab-chosen"' : ''}><td><code>${route.network}/${route.prefix}</code></td><td>${route.link}</td><td>${route.nextHop ?? 'Conectada'}</td><td>${route === step.chosen ? 'Más específico' : (step.matches.includes(route) ? 'Coincide' : 'Sin coincidencia')}</td></tr>`).join('');
    return `${routeDiagram(step)}<h3>${step.router} · ${step.action}</h3><p>Destino <code>${step.ip}</code> · TTL de entrada <strong>${step.remainingTtl}</strong>${['reenvío', 'entrega por enlace directo'].includes(step.action) ? ` · TTL de salida <strong>${step.remainingTtl - 1}</strong>` : ''}.</p>${table(['Prefijo', 'Enlace', 'Siguiente salto', 'Selección'], rows)}`;
  });
  submitForm(panel.querySelector('form'), settings => steps(routePacket(settings)))();
}

function mountPat(panel) {
  panel.innerHTML = `<h2>Traducciones NAT/PAT</h2><p>Sigue el SYN de dos equipos que comparten una IPv4 exterior de documentación. El retorno del ejemplo supone que el servidor responde.</p>
  <div class="lab-activity"><p>En una tabla vacía, dos equipos internos usan el mismo puerto de origen y el mismo destino. Predice qué campo permitirá distinguir sus respuestas.</p>${explain('Ver solución', `<p>El router les asigna <code>${patPublicIp}:4096</code> y <code>${patPublicIp}:4097</code>. El puerto exterior de destino de la respuesta permite recuperar la IP y el puerto internos de cada entrada.</p>`)}</div>
  <form><div class="fields two"><label class="field">Equipo interno<select name="source"><option value="192.168.22.10">Equipo A · 192.168.22.10</option><option value="192.168.22.11">Equipo B · 192.168.22.11</option></select></label>${numeric('sourcePort', 'Puerto de origen', 50000, 1, 65535)}<label class="field">Servidor externo<select name="destination"><option>198.51.100.80</option><option>203.0.113.80</option></select></label>${numeric('destinationPort', 'Puerto de destino', 80, 1, 65535)}</div><div class="actions"><button class="btn" type="submit">Simular SYN</button><button class="btn ghost" type="button" data-pat-reset>Vaciar tabla</button></div><p data-error role="alert" class="error"></p></form>
  <div data-pat-table aria-live="polite"><p class="muted">Aún no hay traducciones.</p></div><div data-pat-steps hidden></div><p class="small muted lab-source">Práctica 4 §5.1 y sesión 1. Este router didáctico asigna el primer puerto libre desde 4096 como el equipo del enunciado. Las entradas permanecen hasta vaciar la tabla. <a href="https://www.rfc-editor.org/rfc/rfc3022.html#section-2.2">RFC 3022 §2.2</a></p>`;
  let entries = [];
  const output = panel.querySelector('[data-pat-table]');
  const view = panel.querySelector('[data-pat-steps]');
  const steps = stepThrough(view, step => `<h3>${step.title}</h3>${values([['IPv4 y puerto de origen', step.source], ['IPv4 y puerto de destino', step.destination]])}<p>${step.note}</p>`);
  submitForm(panel.querySelector('form'), flow => {
    const result = translatePat(entries, flow);
    entries = result.entries;
    const mapping = result.mapping;
    const inside = `${mapping.source}:${mapping.sourcePort}`;
    const outside = `${patPublicIp}:${mapping.publicPort}`;
    const peer = `${mapping.destination}:${mapping.destinationPort}`;
    const rows = entries.map(entry => `<tr${entry === mapping ? ' class="lab-chosen"' : ''}><td>TCP</td><td>${entry.source}:${entry.sourcePort}</td><td>${patPublicIp}:${entry.publicPort}</td><td>${entry.destination}:${entry.destinationPort}</td></tr>`).join('');
    output.innerHTML = `<h3>Tabla de traducciones</h3><p>${result.reused ? 'El SYN coincide con una traducción activa.' : 'Se ha añadido una traducción.'}</p>${table(['Protocolo', 'Local interno', 'Global interno', 'Extremo externo'], rows)}`;
    steps([
      {title: 'SYN antes del router', source: inside, destination: peer, note: 'El equipo identifica el flujo con sus direcciones y puertos locales.'},
      {title: 'SYN al salir a la WAN', source: outside, destination: peer, note: 'PAT sustituye la IP y el puerto de origen.'},
      {title: 'SYN + ACK desde la WAN', source: peer, destination: outside, note: 'El servidor responde a la dirección y puerto de origen que vio.'},
      {title: 'SYN + ACK al volver a la LAN', source: peer, destination: inside, note: 'La tabla permite restaurar el destino interno.'}
    ]);
    view.hidden = false;
  });
  panel.querySelector('[data-pat-reset]').addEventListener('click', () => {
    entries = [];
    view.hidden = true;
    output.innerHTML = '<p class="muted">Se ha vaciado la tabla.</p>';
    panel.querySelector('[data-error]').textContent = '';
  });
}

const captureActivities = {
  tcp: {goal: 'Muestra los SYN de inicio sin ACK.', solution: 'tcp.flags.syn == 1 && tcp.flags.ack == 0'},
  udp: {goal: 'Muestra el tráfico Echo UDP, incluida la respuesta y el broadcast.', solution: 'udp.port == 7'},
  lan: {goal: 'Muestra únicamente la confirmación DHCP ACK.', solution: 'dhcp.option.dhcp == 5'},
  relay: {goal: 'Muestra los paquetes DHCP Request entre relay y servidores.', solution: 'dhcp.option.dhcp == 3 && udp.srcport == 67 && udp.dstport == 67'}
};

function mountCapture(panel) {
  panel.innerHTML = `<h2>Wireshark simulado</h2><p>Inspecciona trazas didácticas generadas para las prácticas 3 y 4. Puedes aplicar un subconjunto de filtros de visualización al IPv4 exterior y a los protocolos visibles.</p>
  <form><div class="fields two"><label class="field">Traza<select name="trace"><option value="tcp">TCP y PMTUD</option><option value="udp">UDP Echo e ICMP</option><option value="lan">DHCP · LAN sin relay</option><option value="relay">DHCP · lado servidor del relay</option></select></label><label class="field">Filtro de visualización<input name="expression" maxlength="1200" spellcheck="false" autocomplete="off" placeholder="tcp.port == 512" aria-describedby="lab-filter-help"></label></div><button class="btn" type="submit">Aplicar filtro</button><p data-error class="error" role="alert"></p></form>
  <details id="lab-filter-help"><summary>Campos y operadores</summary><p><code>tcp</code>, <code>udp</code>, <code>dhcp</code>, <code>icmp</code>, <code>ip</code>, <code>ip.src</code>, <code>ip.dst</code>, <code>ip.addr</code>, <code>ip.len</code>, <code>ip.flags.df</code>, <code>ip.proto</code>, <code>eth.dst</code>, <code>tcp.srcport</code>, <code>tcp.dstport</code>, <code>tcp.port</code>, <code>tcp.flags.syn</code>, <code>tcp.flags.ack</code>, <code>tcp.len</code>, <code>udp.srcport</code>, <code>udp.dstport</code>, <code>udp.port</code>, <code>udp.length</code>, <code>dhcp.option.dhcp</code>, <code>dhcp.option.dhcp_server_id</code>, <code>icmp.type</code>, <code>icmp.code</code>, <code>icmp.mtu</code>. Compara con <code>==</code> y <code>!=</code>. Combina con <code>&&</code>, <code>||</code>, <code>!</code> y paréntesis.</p></details>
  <div class="lab-activity" data-capture-activity></div><p data-capture-count role="status"></p><div data-capture-packets></div><div data-capture-fields></div><p class="small muted lab-source">Práctica 3 §5.1–5.2 y práctica 4 §5.3. Direcciones y tramas de ejemplo. En la LAN, con BROADCAST=1, el servidor emite Offer y ACK por difusión. Con BROADCAST=0 puede enviarlos a yiaddr y a la MAC del cliente. Si hay relay, el servidor entrega la respuesta al relay en giaddr por UDP 67. <a href="https://www.wireshark.org/docs/wsug_html_chunked/ChWorkBuildDisplayFilterSection.html">Guía de filtros de Wireshark</a> · <a href="https://www.rfc-editor.org/rfc/rfc2131.html#section-3.1">RFC 2131 §3.1</a></p>`;
  const form = panel.querySelector('form');
  const output = panel.querySelector('[data-capture-packets]');
  const fields = panel.querySelector('[data-capture-fields]');
  const count = panel.querySelector('[data-capture-count]');
  const challenge = panel.querySelector('[data-capture-activity]');
  let visible = [];
  let activeScenario;
  let current;
  const select = packet => {
    current = packet;
    for (const button of output.querySelectorAll('[data-packet]')) {
      const selected = Number(button.dataset.packet) === packet.number;
      button.setAttribute('aria-pressed', String(selected));
      button.closest('tr').classList.toggle('lab-chosen', selected);
    }
    fields.innerHTML = `<h3>Paquete ${packet.number} · ${packet.event}</h3>${packetFields(packet)}${packet.note ? `<p>${packet.note}</p>` : ''}`;
  };
  const load = submitForm(form, ({trace, expression}) => {
    const packets = labCapture(trace);
    const {goal, solution} = captureActivities[trace];
    if (trace !== activeScenario) {
      challenge.innerHTML = `<p>${goal} <span class="muted">Aplica tu filtro para comprobarlo.</span></p>${explain('Ver un filtro válido', `<p><code>${solution}</code></p>`)}`;
      activeScenario = trace;
      current = undefined;
    }
    try {
      visible = inspectFilter(packets, expression);
    } catch (problem) {
      visible = [];
      output.innerHTML = '';
      fields.innerHTML = '';
      count.textContent = 'Corrige el filtro para ver los paquetes.';
      throw problem;
    }
    const expected = inspectFilter(packets, solution);
    const matches = expression.trim() && visible.length === expected.length && visible.every((packet, index) => packet.number === expected[index].number);
    count.textContent = `${visible.length} de ${packets.length} paquetes visibles.${matches ? ' Tu filtro selecciona la actividad en esta traza.' : ''}`;
    if (!visible.length) {
      output.innerHTML = '<p class="muted">Ningún paquete coincide con el filtro.</p>';
      fields.innerHTML = '';
      return;
    }
    const rows = visible.map(packet => `<tr><td><button class="btn small ghost" type="button" data-packet="${packet.number}" aria-label="Inspeccionar paquete ${packet.number}">${packet.number}</button></td><td>${packet.ipSrc}</td><td>${packet.ipDst}</td><td>${packet.protocol}</td><td>${packet.event}</td></tr>`).join('');
    output.innerHTML = table(['N.º', 'Origen', 'Destino', 'Protocolo', 'Evento'], rows);
    select(visible.find(packet => packet.number === current?.number) ?? visible[0]);
  });
  form.elements.trace.addEventListener('change', () => {
    form.elements.expression.value = '';
    load();
  });
  output.addEventListener('click', event => {
    const button = event.target.closest('[data-packet]');
    if (button) select(visible.find(packet => packet.number === Number(button.dataset.packet)));
  });
  load();
}
