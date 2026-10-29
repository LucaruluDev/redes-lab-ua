# Validación de entrega

Fecha: 29 de octubre de 2026. Aplicación estática con HTML, CSS y módulos JavaScript, sin dependencias de ejecución ni backend.

## Comprobaciones automatizadas

`npm test`: 31 pruebas superadas. `npm run build`: compilación estática correcta.

- Integridad de las 160 preguntas: IDs y enunciados únicos, tres a cinco opciones distintas, respuesta válida, dificultad, explicación, referencia y procedencia original.
- Ocho bloques completos, 64 flashcards y 16 trampas conectadas al temario.
- Regresiones independientes de subnetting, tablas de fragmentación, cabeceras, porcentajes y desviación muestral.
- Todas las máscaras contiguas, rango IPv4 completo, /0, /31, /32, división en subredes y límite visual de 256 filas.
- Conservación de datos, alineación de fragmentos no finales, offset, MF, DF, cabeceras válidas y situaciones límite. Incluye 140 combinaciones sistemáticas de fragmentación.
- ARP en LAN, entre redes, cachés existentes, fallo de resolución y ping a otra interfaz propia del router con TTL=1.
- Parser de filtros: precedencia, paréntesis, campos ARP frente a IPv4, condiciones inexistentes y rechazo de sintaxis no admitida. No utiliza evaluación de JavaScript.
- Guardado y recuperación del progreso, puntuación mixta, blancos, desglose, cronómetro, importaciones corruptas y revisiones persistidas.

## Comprobaciones en navegador

- Las 19 rutas y secciones cargan contenido: inicio, temario, ocho lecciones, test, examen, ejercicios, Wireshark, tarjetas, chuleta, progreso, trampas y fuentes. Sin errores de ejecución en el registro del navegador durante esa revisión.
- Pregunta respondida y comprobada: explicación visible, acierto guardado y marcador reflejado en progreso.
- Calculadora: 192.168.10.70/24 más dos bits produce 192.168.10.64/26, broadcast .127, 62 hosts y cuatro subredes.
- Fragmentación: longitud 2028, MTU 1500, H=20 produce longitudes 1500 y 548, offsets 0 y 185, MF 1 y 0. Con DF activo aparece el diagnóstico correcto.
- Escenario de router: Echo Request destinado a 192.168.20.1 entra por 192.168.10.1 con TTL=1 y se explica entrega local.
- Laboratorio: filtro ARP selecciona cuatro paquetes de diez; el ejercicio de opcode y emisor selecciona solo la petición de A.
- Tarjetas: revelado de pregunta/respuesta funcional.
- Simulacro real de un minuto: 23 campos, respuesta conservada al recargar, finalización automática al agotar el tiempo y corrección del 4% para un único campo correcto. El resultado se recuperó del historial después de recargar.
- Vista de escritorio y vista móvil de 390 píxeles; navegación, cierre del menú, modo oscuro y claro. La chuleta móvil mantiene el ancho del documento sin desbordamiento horizontal. Los diagramas y tablas largos tienen desplazamiento interno.

## Privacidad y alcance

El paquete público contiene código, contenido original, pruebas y documentación. No incluye PDF, ZIP, transcripciones, capturas docentes, correos, credenciales ni rutas privadas. Las fuentes académicas permanecen fuera del proyecto publicable.

Las capturas son simuladas y se identifican como tales. El laboratorio implementa un subconjunto de filtros con IPv4 exterior; no sustituye el analizador real de Wireshark. La fragmentación supone cabeceras del mismo tamaño y un datagrama original sin fragmentar. Los tiempos, pesos y nota del simulacro son criterios de entrenamiento, no un formato oficial confirmado.

El navegador conserva hasta 100 resúmenes de simulacro y las 20 revisiones completas más recientes. No hay sincronización entre dispositivos: utiliza exportar/importar. La revisión técnica detecta y corrige varias erratas históricas, detalladas en [quality.md](quality.md).

## Publicación comprobada

GitHub Pages: https://lucaruludev.github.io/redes-lab-ua/

Repositorio público: https://github.com/LucaruluDev/redes-lab-ua

La ejecución [40866116070](https://github.com/LucaruluDev/redes-lab-ua/actions/runs/40866116070) completó las pruebas, compilación y despliegue. Se abrió la URL pública, se comprobó la calculadora de subredes y se filtraron los Echo Request del laboratorio (dos paquetes). No hubo errores de ejecución en esa revisión pública. HTTPS activo.
