# Fuentes y cobertura de las prácticas 3 y 4

Revisión del 10 de diciembre de 2026. Se leyó el texto de los enunciados, las diapositivas y la evaluación, y se interpretaron sus cabeceras, tablas, topologías, secuencias y capturas pertinentes. La topología L24 es una página gráfica. El inventario identifica documentos académicos conservados en privado.

| Documento | Páginas | Material revisado |
|---|---:|---|
| `Practica3.pdf` | 20 | Enunciado completo. Transporte TCP/UDP, PMTU, Iperf y actividades §§5.1–5.3. |
| `REDES2627-P3S1.pdf` | 14 | Sesión de TCP. Puertos, cabecera, apertura y cierre, MSS, PMTU y aplicación Rexec. |
| `REDES2627-P3S2.pdf` | 6 | Sesión de UDP. Encapsulación, cabecera, aplicaciones de eco y difusión. |
| `REDES2627-P3S3.pdf` | 10 | Sesión de Iperf. Procedimientos y lectura de resultados TCP y UDP. |
| `Practica4.pdf` | 17 | Enunciado completo. NAT/PAT, direccionamiento y encaminamiento, DHCPv4 y actividades §§5.1–5.3. |
| `REDES2627-P4S1.pdf` | 4 | Sesión de NAT. Direcciones privadas, nomenclatura y ejemplos de traducción. |
| `REDES2627-P4S2.pdf` | 8 | Sesión de encaminamiento. LAN de difusión, enlaces punto a punto y tablas. |
| `REDES2627-P4S2 - EJEMPLO TABLA ENCAMINAMIENTO.pdf` | 3 | Topología resuelta con tablas completas y un caso de simplificación mediante ruta por defecto. |
| `REDES2627-P4S3.pdf` | 6 | Sesión de DHCP. Secuencia inicial, concesión, liberación y relay. |
| `Topologia-L24.pdf` | 1 | Topología leída visualmente para situar rutas, enlaces y captura desde cada lado. |
| `evaluacion.pdf` | 3 | Criterios generales. La p. 2 identifica los dos exámenes de laboratorio y confirma el peso del 50 % para cada uno dentro de la nota de prácticas. |

En el conjunto revisado no se localizaron modelos del segundo examen, guías específicas de corrección, soluciones de sus actividades ni archivos de captura. El ejemplo de encaminamiento resuelve una topología de sesión distinta de §5.2. REDES LAB utiliza valores y trazas didácticos originales.

## Cobertura de actividades

La columna de fuentes remite a la numeración física de páginas PDF. En las presentaciones coincide con el orden de las diapositivas.

| Bloque | Fuentes y actividades | Preguntas | Escritos | Flashcards |
|---|---|---:|---:|---:|
| **P3 · Transporte, puertos y sockets** | `Practica3.pdf`, pp. 1–4, §§2–2.1, figs. 1–4. P3S1 y P3S2, diap. 2–3. Identificar extremo, puerto, protocolo y encapsulación. | 12 | 3 | 5 |
| **P3 · Cabecera y conversación TCP** | `Practica3.pdf`, pp. 4–5 y 6–8, §2.2, figs. 5–6, y pp. 16–17, §5.1.1–2 y §5.1.4–5. P3S1, diap. 4–8 y 14. Interpretar la conversación Rexec, apertura y cierre, Seq, ACK, ventana, banderas y puerto cerrado. | 24 | 5 | 10 |
| **P3 · MSS, MTU y descubrimiento de la MTU de ruta** | `Practica3.pdf`, pp. 5–6, §2.2 y fig. 7, y pp. 16–17, §5.1.2–3. P3S1, diap. 9–13. Calcular carga TCP, seguir DF y el aviso ICMP 3/4, y reconstruir el envío ajustado. | 14 | 4 | 6 |
| **P3 · UDP, eco y fragmentación IPv4** | `Practica3.pdf`, p. 8, §2.3 y fig. 8, pp. 13–14, §4, y pp. 17–18, §5.2.1–4. P3S2, diap. 4–6. Leer eco UDP, interpretar difusión y errores, y rellenar cabeceras de fragmentos. | 15 | 4 | 6 |
| **P3 · Medida de caudal con Iperf** | `Practica3.pdf`, pp. 9–12 y 18–20, §3 y §5.3.1–2. P3S3, diap. 2–10. Topología L24, p. 1. Configurar modo y transporte, leer tasas y pérdidas, y relacionar resultados con la ruta. | 15 | 4 | 6 |
| **P4 · Direcciones privadas y NAT/PAT** | `Practica4.pdf`, pp. 1–4 y 10–13, §5.1. P4S1, diap. 2–4. Comparar SYN de varios clientes, tabla de traducciones, cuatro identificadores y cambios de puerto en el retorno. | 28 | 6 | 11 |
| **P4 · Topologías y tablas de encaminamiento** | `Practica4.pdf`, pp. 4–8 y 14–16, §§3.1–3.2 y §5.2. P4S2, diap. 2–8, y ejemplo P4S2, pp. 1–3. Topología L24, p. 1, como contexto. Diseñar LAN /24, enlaces /30, tablas de tres routers y resúmenes bajo el límite de filas. | 28 | 7 | 11 |
| **P4 · DHCPv4 y análisis de capturas** | `Practica4.pdf`, pp. 8–10 y 16–17, §4 y §5.3. P4S3, diap. 2–6. Interpretar liberación, mensajes de adquisición, ofertas múltiples, opción 54, configuración y duración de la concesión. | 24 | 7 | 12 |
| **Total** | **Ocho bloques** | **160** | **40** | **67** |

Los ejercicios escritos incluyen reconstrucción de conversaciones y paquetes, lectura de capturas, filtros, cabeceras y tablas, dimensionamiento de subredes, cálculos, y justificación de observaciones. Las respuestas abiertas se revisan con la solución y su rúbrica de autocorrección. Los ejemplos de captura usan direcciones y datos de laboratorio inventados para la web.

## Conocimientos previos y alcance

- **Previos de P1–P2.** Encapsulación Ethernet/IPv4, máscara y prefijo, ARP del siguiente salto, campos de fragmentación, TTL y mensajes ICMP de error. Se reintroducen cuando ayudan a resolver un ejercicio de P3–P4.
- **Explícito en P3–P4.** Los contenidos y actividades de la tabla son el alcance del entrenamiento. La explicación progresiva desarrolla los conceptos que se usan en cada enunciado.
- **Complementario.** Los comandos de consulta de rutas por sistema y las distinciones entre nombres docentes y técnicos ayudan a leer resultados. Multicast y flujos paralelos aparecen en las presentaciones de P3. Las actividades de UDP de §5.2 e Iperf de §5.3 se centran en los experimentos que constan en el enunciado.
- **Técnica adicional.** Los temporizadores predeterminados T1/T2 de DHCP, /31 como alternativa a /30 y las expectativas dependientes de implementación se explican con etiqueta técnica. La denominación «global» de NAT describe el lado de observación.
## Repaso de clase de la versión 2.3

La explicación oral del profesor confirma 45 minutos sin penalización por errores. Se han añadido 20 preguntas tipo test, cuatro cálculos de MSS y segmentación, cuatro ejercicios de UDP, seis capturas TCP y seis tablas parciales de encaminamiento. La tabla anterior contabiliza el banco general. Las nuevas actividades tienen identificadores propios y conservan el historial de las 60 anteriores.

El apartado de repaso distingue el criterio de clase del funcionamiento del protocolo. Se diferencia el desplazamiento en bytes del valor codificado en unidades de ocho, el MSS anunciado del límite efectivo y la posibilidad de emitir un SYN de la de establecer una conexión. También se identifica cada conexión TCP por ambos extremos y se revisa el tratamiento de la difusión. [RFC 791 §3.1](https://www.rfc-editor.org/rfc/rfc791.html#section-3.1), [RFC 1191](https://www.rfc-editor.org/rfc/rfc1191.html), [RFC 9293](https://www.rfc-editor.org/rfc/rfc9293.html), [RFC 5382 §4.1](https://www.rfc-editor.org/rfc/rfc5382.html#section-4.1), [RFC 826](https://www.rfc-editor.org/rfc/rfc826.html) y [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122.html).

[Confirmaciones pendientes](../PENDIENTES_EXAMEN_2.md)

## Precisiones aplicadas al contenido

- **TCP y RST.** La práctica 3, §2.2, incluye RST en una frase sobre el espacio de secuencia. Para el contador, SYN y FIN ocupan uno cada uno y un RST sin datos ocupa cero. Un ACK acumulativo confirma bytes contiguos. La ventana anunciada es del receptor, y el control de congestión también puede limitar al emisor. [RFC 9293, §§3.4–3.5](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.4)
- **MSS y ruta.** El menor MSS anunciado sirve como regla conservadora en los ejemplos de aula con cabeceras fijas. Para cada sentido, se comprueban dos límites de carga: el MSS anunciado por el receptor menos la longitud de las opciones IPv4/TCP y la PMTU menos la longitud de ambas cabeceras completas. TCP puede resegmentar los datos. IPv4 fragmenta datagramas. El aviso clásico de MTU es ICMP tipo 3, código 4. [RFC 1191](https://www.rfc-editor.org/rfc/rfc1191.html) · [RFC 9293, §3.7.1](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.7.1)
- **Aplicaciones de P3.** SSH es el protocolo de acceso que utiliza PuTTY en la práctica. Los parámetros de iPerf siguen el contexto de la versión 2. Expresar el argumento de `-b` en bit/s sin sufijo evita diferencias entre versiones que interpretan de manera distinta mayúsculas y minúsculas. El jitter de iPerf 2 es una estimación suavizada de la variación del retardo. [RFC 4251](https://www.rfc-editor.org/rfc/rfc4251.html) · [Manual de iPerf 2](https://iperf2.sourceforge.io/iperf-manpage.html)
- **Bloques privados y NAT/PAT.** Quedar fuera de RFC 1918 no garantiza alcance global. La interfaz exterior de un traductor puede seguir usando una dirección privada. La primera asignación libre desde 4096 es una regla del router del escenario docente. Los identificadores ICMP Query son un caso admitido por algunos traductores, aparte de los puertos TCP/UDP. [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918.html) · [Registro especial IPv4 de IANA](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) · [RFC 2663, §4.1.2](https://www.rfc-editor.org/rfc/rfc2663.html#section-4.1.2)
- **Tablas de rutas.** Para prefijos superpuestos se aplica la coincidencia más larga. En el ejercicio de §5.2, la LAN E aparece en el diagrama y en la tabla de direccionamiento. La ruta por defecto está prohibida en esa actividad. El ejemplo de sesión admite /0 en su escenario distinto. El modelo didáctico usa /30 en PPP. El resumen /16 de R2 cubre las cinco LAN y también alcanza direcciones sin red asignada; el simulador permite comprobar el descarte de estas últimas en R1. [RFC 1812, §5.2.4.3](https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3) · [RFC 3021](https://www.rfc-editor.org/rfc/rfc3021.html)
- **DHCPv4.** El cliente suele iniciar la renovación antes de caducar. DORA representa la adquisición inicial. Release libera una concesión y tiene su propio mensaje. Una oferta revela una propuesta, y los parámetros definitivos se leen del ACK correspondiente. La opción 54 identifica al servidor y `giaddr` ayuda a detectar relay y segmento. [RFC 2131, §§2, 3.1 y 4.4.5](https://www.rfc-editor.org/rfc/rfc2131.html) · [RFC 2132](https://www.rfc-editor.org/rfc/rfc2132.html)
- **Filtros y trazas.** Las capturas son escenarios didácticos y el simulador implementa los operadores y campos descritos en su ayuda. Los nombres de campos mostrados en lecciones siguen los filtros de visualización de Wireshark. [Sintaxis de filtros](https://www.wireshark.org/docs/wsug_html_chunked/ChWorkBuildDisplayFilterSection.html) · [Campos TCP](https://www.wireshark.org/docs/dfref/t/tcp.html) · [Campos DHCP](https://www.wireshark.org/docs/dfref/d/dhcp.html)
