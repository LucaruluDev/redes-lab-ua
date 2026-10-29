# Verificación académica y límites de los modelos

Revisión: 29 de octubre de 2026. Esta es una herramienta independiente de estudio, no una publicación oficial de la Universidad de Alicante. Sus explicaciones y ejercicios de entrenamiento son originales. Los materiales docentes y el banco histórico se consultaron de forma privada; sus PDF, páginas y figuras no se distribuyen aquí.

## Fuentes comprobadas

- Enunciados completos `Practica1.pdf` (20 páginas) y `Practica2.pdf` (18 páginas), curso 2026–2027.
- Seis presentaciones de las sesiones P1S1, P1S2, P1S3, P2S1, P2S2 y P2S3.
- `PUNTOS CLAVE P1-P2.pdf` (4 páginas): dieciséis advertencias técnicas del profesor. No se dispuso de una transcripción oral independiente.
- `evaluacion.pdf` (3 páginas): criterios generales de evaluación.
- Banco resuelto de prácticas 1 y 2 (50 páginas, 78 ejercicios históricos), usado para detectar conceptos y problemas, sin copiar sus figuras ni reproducir sus preguntas.

## Qué se conoce del examen

La evaluación oficial indica que el laboratorio supone el 50 % de la asignatura y que la nota de laboratorio reparte un 50 % al examen P1–P2 y otro 50 % al examen P3–P4. No especifica duración, número de preguntas, penalización de errores ni ponderación interna del examen P1–P2. Por eso el simulacro utiliza reglas de entrenamiento explícitas, con tiempo configurable y 45 minutos como valor inicial, sin atribuir esa duración al examen real.

## Contraste con documentación técnica primaria

- [RFC 791, IPv4](https://www.rfc-editor.org/rfc/rfc791): formato IPv4, longitud total, fragmentación, DF/MF y desplazamiento en unidades de ocho bytes.
- [RFC 792, ICMP](https://www.rfc-editor.org/rfc/rfc792): tipos y códigos de eco, error de destino, tiempo excedido y redirección; separación entre el datagrama exterior y la cita del original.
- [RFC 826, ARP](https://www.rfc-editor.org/rfc/rfc826): resolución de direcciones en un enlace y aprendizaje del remitente al procesar una solicitud dirigida al receptor.
- [RFC 1812, requisitos de routers IPv4](https://www.rfc-editor.org/rfc/rfc1812), apartados 4.2.2.9 y 5.3.1: recepción local con TTL uno frente a decremento durante el reenvío.
- [RFC 3021, prefijos /31](https://www.rfc-editor.org/rfc/rfc3021): dos extremos utilizables en enlaces punto a punto.
- [RFC 6633, retirada de Source Quench](https://www.rfc-editor.org/rfc/rfc6633): este mecanismo se trata como histórico, no como control actual de congestión.
- Referencias de filtros de visualización de Wireshark: [ARP](https://www.wireshark.org/docs/dfref/a/arp.html), [IPv4](https://www.wireshark.org/docs/dfref/i/ip.html), [ICMP](https://www.wireshark.org/docs/dfref/i/icmp.html) y [sintaxis](https://www.wireshark.org/docs/man-pages/wireshark-filter.html).

## Contradicciones históricas y decisiones

| Caso detectado | Criterio aplicado en REDES LAB |
| --- | --- |
| Broadcast deducido de una IP sin máscara, banco p. 5 | Solo es resoluble si se declara la máscara o la hipótesis de direccionamiento por clases. |
| Prohibición general de UDP broadcast, banco p. 9 | No se enseña como regla general: intervienen el sistema, el socket y las políticas de la red. |
| Filtro ARP broadcast que omite un origen solicitado, banco p. 11 | Se exige también la condición sobre `arp.src.proto_ipv4`. |
| Máscara inferida de una trama convencional, banco p. 16 | La captura no determina por sí sola la máscara del emisor. |
| Media 25 ms y desviación 2 ms supuestamente garantizan un retardo inferior a 23 ms, banco pp. 31–32 | No se puede garantizar ese extremo; el ejercicio histórico tiene un defecto matemático. |
| `ping -l 1480` con MTU 1500 y cabecera IPv4 20, banco p. 44 | Longitud IP original 1508; fragmentos IP de 1500 y 28 bytes. El segundo lleva 8 bytes de datos y offset 185 unidades, equivalentes a 1480 bytes. |
| Identification siguiente siempre igual al anterior más uno, banco p. 48 | Solo se aplica si el ejercicio declara esa política del emisor. |
| Source Quench descrito como mecanismo vigente, P2S3 p. 6 | Se identifica como legado y se aplica la actualización de RFC 6633. |
| Desviación porcentual mayor del 50 % significa rendimiento bajo, P2S3 p. 7 | Se presenta como criterio de la práctica, no como umbral universal. |

La fórmula de desviación de `Practica2.pdf`, p. 18, y P2S3, p. 7, usa el denominador **n−1**. El calculador utiliza desviación muestral, requiere al menos dos medidas y deja el porcentaje sin definir cuando la media es cero. No convierte la desviación en una garantía sobre máximos o mínimos.

## Modelos y alcance

### Calculadora de subredes

Acepta IPv4 decimal, prefijo de 0 a 32 o máscara decimal contigua, y bits adicionales. La salida principal corresponde a la subred final que contiene la IP introducida. La lista de subredes divide toda la red original. Se calculan todas las cantidades, pero la visualización se limita a las primeras 256 subredes para evitar bloquear el navegador. Los casos /31 se interpretan exclusivamente como enlace punto a punto, sin broadcast dirigido. /32 identifica una única dirección.

### Fragmentación

La longitud de entrada ya incluye la cabecera IPv4. Se conserva la carga original, se añade una cabecera a cada fragmento y se alinea a ocho bytes la carga de los fragmentos que no son el último. El último puede tener cualquier longitud que quepa en la MTU: por ejemplo, longitud original 1175, MTU 600 y cabecera 20 producen cargas 576 y 579, no tres fragmentos. La tabla distingue el campo offset de su equivalente en bytes.

El tamaño de cabecera se mantiene constante en todos los fragmentos. Si se elige un tamaño superior a 20, se estudia el cálculo con ese supuesto; el modelo no interpreta opciones IPv4 ni sus indicadores de copia, ni realiza refragmentación de un fragmento previo. DF impide fragmentar cuando el datagrama supera la MTU; un router puede generar ICMP 3/4 y el emisor también puede detectar el problema localmente.

### ARP e ICMP

Las redes del modelo son 192.168.10.0/24 y 192.168.20.0/24. Se suponen rutas correctas, ausencia de NAT, ausencia de filtros que bloqueen el eco y aprendizaje ARP al procesar la consulta. Las cachés vacías producen cuatro tramas para el eco local y ocho para el eco entre redes. La opción de caché existente presupone que todas las asociaciones necesarias y sus recíprocas siguen vigentes: quedan dos y cuatro tramas respectivamente. El switch no consume TTL. El router reduce el TTL de los paquetes que reenvía; el Echo Reply tiene su propio TTL inicial.

El ping a 192.168.20.1 entra por la interfaz 192.168.10.1 del mismo router y se entrega localmente: no hace circular el paquete por la segunda LAN, y TTL uno no impide recibirlo. Se declara un modelo de recepción que acepta direcciones locales del router por otra interfaz. En el escenario fallido se muestran tres solicitudes ARP sin respuesta como ejemplo didáctico; el número y los tiempos reales dependen del sistema. No se inventa una trama Echo Request ni un error ICMP remoto cuando la MAC nunca llegó a resolverse.

### Laboratorio de filtros

Las capturas son didácticas y simuladas. El analizador implementa un subconjunto de **filtros de visualización**, no filtros de captura ni todo Wireshark. Admite protocolos `eth`, `ip`, `arp`, `icmp`; campos `eth.src`, `eth.dst`, `eth.addr`, `ip.src`, `ip.dst`, `ip.addr`, `ip.ttl`, `ip.proto`, `arp.src.proto_ipv4`, `arp.dst.proto_ipv4`, `arp.opcode`, `icmp.type`, `icmp.code`; comparaciones `==`, `!=`; operadores `and`/`&&`, `or`/`||`, `not`/`!` y paréntesis. La precedencia es `not`, después `and`, después `or`. Las MAC se comparan sin distinguir mayúsculas de minúsculas. `!=` exige que ninguna de las direcciones del campo coincida y no selecciona paquetes donde el campo está ausente.

Se filtra únicamente la cabecera IPv4 exterior del modelo. Wireshark real puede tener varias instancias de un campo, por ejemplo dentro de un error ICMP, y ofrece operadores de capa y muchas otras funciones. Las expresiones no implementadas producen un mensaje explicativo en lugar de fingir una evaluación correcta. El motor no ejecuta texto del usuario como JavaScript.

## Pruebas automatizadas del motor

Comando: `node --test tests/engine.test.js`.

Resultado: **17 pruebas superadas**, con 140 combinaciones sistemáticas de longitud, MTU y cabecera en la prueba de conservación de fragmentos. Se verifican el rango IPv4 sin signo, las 33 máscaras contiguas, el subnetting y sus excepciones, el límite de representación, la suma de datos, longitudes, offsets, MF, DF, el último fragmento no alineado, los escenarios ARP y sus cachés, la recepción local del router, la desviación muestral y el parser de filtros con expresiones inválidas. Estas pruebas verifican la lógica; las comprobaciones de interfaz y despliegue se documentan por separado en el informe de entrega.
