import { esc } from './examen2/components.js';

const items = stats => `<dl class="exam-choice-stats">${stats.map(([value, name]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;

function transportArt() {
  return `<svg class="choice-art" viewBox="0 0 302 238" fill="none" role="img" aria-label="Apertura TCP. El cliente envía SYN, el servidor responde SYN y ACK, y el cliente confirma con ACK.">
    <defs><marker id="choice-arrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto-start-reverse"><path d="M0 0L8 4 0 8" fill="none" stroke="#72ebc0" stroke-width="1.5"/></marker></defs>
    <rect x="12" y="14" width="278" height="209" rx="17" fill="#092b26" fill-opacity=".64" stroke="#3d7465"/>
    <path d="M67 64v123M234 64v123" stroke="#599588" stroke-dasharray="3 5"/>
    <g stroke="#72ebc0" stroke-width="1.4" marker-end="url(#choice-arrow)">
      <path d="M73 87h153"/><path d="M227 126H76"/><path d="M73 165h153"/>
    </g>
    <g fill="#d5f8ee" font-family="ui-monospace, monospace" text-anchor="middle" font-size="11">
      <text x="67" y="53">Cliente</text><text x="233" y="53">Servidor</text>
    </g>
    <g fill="#72ebc0" font-family="ui-monospace, monospace" text-anchor="middle" font-size="11">
      <text x="151" y="80">SYN</text><text x="151" y="119">SYN + ACK</text><text x="151" y="158">ACK</text>
    </g>
  </svg>`;
}

export function landing(first, second, confirmed) {
  return `<section class="exam-selector" aria-labelledby="selector-title">
    <div class="page-head"><div><div class="eyebrow">Redes de Computadores · Universidad de Alicante</div><h1 id="selector-title">Prepara tu examen de prácticas</h1><p>Elige las prácticas que quieres estudiar y continúa desde tu progreso.</p></div></div>
    <article class="exam-choice exam-choice-main" aria-labelledby="second-choice">
      <div class="exam-choice-lead"><div><div class="eyebrow">Prácticas 3 y 4</div><h2 id="second-choice">Segundo examen</h2><p>TCP y UDP, análisis de capturas, iPerf, NAT/PAT, encaminamiento y DHCP.</p>
        <div class="actions"><a class="btn" href="#examen2/preparacion">Preparación específica <span aria-hidden="true">↗</span></a><a class="btn ghost" href="#examen2/profesor">Repaso de clase</a><a class="btn ghost" href="#examen2/simulacro-especifico">Simulacro específico</a><a class="btn ghost" href="#examen2">Temario completo</a></div>
        <p class="exam-choice-status"><span class="live-dot"></span>${confirmed ? 'Formato oficial confirmado' : '45 minutos · Los errores no restan · Reparto por confirmar'}</p></div>
        ${transportArt()}
      </div>
      ${items([[second.topics, 'Bloques'], [second.questions, 'Preguntas'], [second.exercises, 'Ejercicios escritos'], [second.labs, 'Laboratorios'], [second.flashcards, 'Flashcards'], [`${second.answered}/${second.questions}`, 'Mi progreso']])}
    </article>
    <article class="exam-choice exam-choice-previous" aria-labelledby="first-choice">
      <div class="exam-choice-lead"><div><div class="eyebrow">Prácticas 1 y 2</div><h2 id="first-choice">Primer examen</h2><p>IPv4, subredes, ARP, ICMP, fragmentación y Wireshark.</p></div><a class="btn" href="#examen1">Entrar al primer examen <span aria-hidden="true">↗</span></a></div>
      ${items([[first.topics, 'Bloques'], [first.questions, 'Preguntas'], [first.labs, 'Laboratorios'], [first.flashcards, 'Flashcards'], [`${first.answered}/${first.questions}`, 'Mi progreso']])}
    </article>
  </section>`;
}
