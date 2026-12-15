# REDES LAB

**[Abrir REDES LAB](https://lucaruludev.github.io/redes-lab-ua/#home)** · [Repositorio](https://github.com/LucaruluDev/redes-lab-ua)

Plataforma gratuita de estudio de las prácticas 1 a 4 de Redes de Computadores, Universidad de Alicante, curso 2026–2027. Desde la portada puedes elegir examen y pasar de uno a otro con el selector de la cabecera. Cada examen tiene su propio temario, entrenamiento, simulacro y progreso.

Proyecto independiente de entrenamiento. No es una aplicación oficial de la universidad ni reproduce el examen futuro.

## Primer examen · Prácticas 1 y 2

- Ocho bloques de teoría en español, con ejemplos, ejercicios resueltos y diagramas SVG originales.
- Preguntas de entrenamiento por tema y dificultad, corrección inmediata, marcadores y repaso de errores.
- Simulacro con tiempo configurable, formatos mixtos, revisión y resultados por bloque.
- Calculadora de subredes IPv4 y simulador de fragmentación con validación de entradas.
- Escenarios de ARP y ping en una LAN, entre dos redes, hacia el propio router y con resolución fallida.
- Laboratorio de capturas simuladas, inspección por capas y filtros de visualización.
- Flashcards, chuleta de repaso, dieciséis confusiones de los puntos clave y estadísticas personales.
- Interfaz adaptable a móviles y ordenadores, navegación mediante enlaces y modos claro y oscuro.

El banco inicial contiene **160 preguntas originales**, con respuesta, explicación y referencia de conceptos:

| Bloque | Preguntas |
| --- | ---: |
| IPv4 y direccionamiento | 24 |
| Ethernet, MAC y ARP | 24 |
| Enrutamiento, ping y TTL | 24 |
| Fragmentación IPv4 | 24 |
| Cabeceras y Wireshark | 18 |
| Filtros de Wireshark | 18 |
| Errores ICMP y diagnóstico | 18 |
| Estadísticas y rendimiento | 10 |

Se priorizó la variedad y verificación de estas preguntas frente a completar una cifra de 200 mediante reformulaciones. El banco está preparado para ampliarse. El repaso incluye además 64 flashcards y 16 trampas fundamentadas en los puntos clave docentes.

La portada del primer examen está en `#examen1`. Los enlaces anteriores como `#temario/2`, `#test/6`, `#exam`, `#exercises`, `#wireshark` y `#stats` siguen abriendo módulos del primer examen. `#home` es el selector de preparación.

## Segundo examen · Prácticas 3 y 4

- Ocho bloques de teoría explicados desde cero, con diagramas SVG, ejemplos resueltos, comandos, errores frecuentes y glosario consultable.
- 160 preguntas originales con corrección razonada, filtros por bloque y dificultad, marcadores y repaso de fallos propios de este examen.
- 40 ejercicios escritos con campos comprobables o rúbricas, y modo **Papel y boli** para resolver el enunciado antes de consultar ayudas o soluciones.
- Cuatro laboratorios de TCP y MTU del camino, encaminamiento estático, NAT/PAT y Wireshark simulado con trazas TCP, UDP y DHCPv4.
- 67 flashcards, chuleta móvil, estadísticas e historial de simulacros del segundo examen.

En `#examen2/profesor` se reúnen los ejemplos de clase, sus variantes y las precisiones técnicas. La preparación específica en `#examen2/preparacion` incluye 80 ejercicios escritos, 20 preguntas tipo test y 90 referencias a preguntas del banco auditado. La chuleta específica está en `#examen2/chuleta-especifica`.

El simulacro específico de `#examen2/simulacro-especifico` propone seis preguntas de test y siete ejercicios. Se asigna un punto a cada test y dos a cada ejercicio, con crédito proporcional por campo. Estas cantidades y pesos son de entrenamiento. El profesor confirmó 45 minutos y cero penalización por errores. Permite configurar el cronómetro, resolver en pantalla o en papel y transcribir al entregar. La corrección muestra el valor introducido, el esperado y el motivo por campo. Desde el resultado puedes repetir los ejercicios fallados.

El simulacro completo de `#examen2/simulacro` abarca todo el temario, incluido iPerf. Permite configurar duración, cantidad, dificultad, distribución por bloques, proporción de test y escrito, puntuación, penalización y momento de la corrección. Consulta [fuentes y cobertura](docs/examen-2.md) y [pendientes de confirmación](PENDIENTES_EXAMEN_2.md).

## Ejecutar en tu ordenador

Se requiere Node.js 22 o posterior. La aplicación no necesita dependencias externas ni un backend.

```sh
npm run dev
```

Abre `http://127.0.0.1:4173` en el navegador. No abras `index.html` directamente como archivo: los módulos JavaScript necesitan servirse mediante HTTP.

```sh
npm test
npm run build
```

La compilación genera `dist/`, con los únicos archivos necesarios para servir la web. Es una aplicación estática; sus rutas usan fragmentos de URL, por lo que no necesita reglas de redirección del servidor. Las referencias a sus archivos son relativas para funcionar también bajo el subdirectorio de un proyecto de GitHub Pages.

## Publicar en GitHub Pages

El flujo `.github/workflows/pages.yml` ejecuta las pruebas, prepara `dist/` y publica mediante GitHub Actions al recibir cambios en `main`. En la configuración del repositorio, selecciona **Pages → Build and deployment → Source → GitHub Actions**. La URL válida será la que indique la ejecución de despliegue; no se da por publicada hasta comprobar esa ejecución y la página resultante.

También puede servirse el contenido de `dist/` desde cualquier alojamiento estático que conserve su estructura.

## Organización

```text
src/
  app.js             navegación y aplicación del primer examen
  content.js         teoría, flashcards y trampas de P1–P2
  questions.js       banco de P1–P2
  diagrams.js        diagramas SVG del primer examen
  engine.js          cálculos y simulaciones compartidos
  progress.js        progreso del primer examen
  study-progress.js  progreso adicional y copia combinada
  styles.css         diseño adaptable y temas de color
  examen2/
    practica3.js     temas, preguntas, ejercicios, flashcards y glosario de P3
    practica4.js     temas, preguntas, ejercicios, flashcards y glosario de P4
    data.js          agregación de datos, referencias y chuleta
    config.js        formato oficial y valores de entrenamiento
    assessment.js    selección y corrección del simulacro de P3–P4
    labs.js          interacción de los laboratorios del segundo examen
    lab-engine.js    lógica y capturas simuladas del segundo examen
tests/               pruebas de lógica, compatibilidad y datos
scripts/             servidor local y preparación de archivos públicos
docs/quality.md      contraste técnico de P1–P2
docs/examen-2.md     inventario y cobertura de P3–P4
```

## Ampliar preguntas

Para el primer examen, añade un registro a `src/questions.js` con el mismo esquema que los existentes.

```js
{
  id: 'B1-999',
  topic: 1,
  difficulty: 'facil',
  prompt: '¿Cuántos bits tiene una dirección IPv4?',
  options: ['16', '32', '48', '64'],
  answer: 1,
  explanation: 'IPv4 utiliza 32 bits: cuatro octetos de ocho bits.',
  source: 'Concepto: formato IPv4; RFC 791.',
  origin: 'original'
}
```

`answer` es el índice de la opción correcta, empezando por cero. Usa un ID único `B<tema>-<tres cifras>`, un tema del 1 al 8 y dificultad `facil`, `media` o `dificil`. `origin: 'original'` identifica las preguntas de entrenamiento propias. El módulo utiliza la función auxiliar `q(...)` para generar registros y rotar la posición de la respuesta correcta; puedes añadir nuevas llamadas siguiendo sus ejemplos. Declara todos los supuestos necesarios, añade una explicación que permita aprender del error y verifica la respuesta de forma independiente. No conviertas variaciones mínimas en preguntas nuevas solo para aumentar el contador.

Antes de publicar cambios, ejecuta `npm test` y revisa la pregunta en el navegador. Si corriges el significado de una pregunta existente, valora crear un ID nuevo para que sus estadísticas antiguas no representen otra pregunta.

Para el segundo examen, añade el registro en `src/examen2/practica3.js` o `src/examen2/practica4.js`. Los campos `exam`, `practice` y `topic` identifican el examen 2, la práctica 3 o 4 y un bloque como `p3-2` o `p4-1`. Usa un ID disponible con formato `E2-P3-###` o `E2-P4-###`, cuatro opciones, un único índice correcto y una explicación que permita descartar las alternativas. En `source` indica el documento, página o sesión. En `concepts` usa las claves de `glossary` que hagan falta para resolverla.

## Añadir ejercicios escritos

Añade el ejercicio a `exercises` en la práctica correspondiente con un ID disponible de la forma `E2-X3-###` o `E2-X4-###`. Declara `topic`, `practice`, `type`, `source`, `prompt`, `hint`, `solution` y `rubric`. Puedes incluir `context: { headers, rows }` o un `diagram` con los datos del enunciado. Las pistas y la solución se revelan después de resolver el ejercicio en modo Papel y boli.

En cada campo verificable define `label`, `answers` con las variantes equivalentes admitidas y `feedback` con el error que debe revisarse. El corrector compara valores y normaliza mayúsculas y espacios de forma predeterminada. Usa `caseSensitive: true` cuando un comando distinga mayúsculas y minúsculas. Para un ejercicio abierto, pon `fields: []` y describe en la rúbrica los elementos que el alumno debe verificar. El simulacro puntuable utiliza ejercicios con campos verificables.

Los ejercicios específicos viven en `src/examen2/specific-transport.js`, `specific-services.js` y `specific-routing.js`. Usa identificadores `E2-S<tipo>-<número de tres cifras>` y conserva el ID de cada variante publicada. Incluye dificultad, fuente y campos comprobables. `tables` añade datos en forma de tablas, `capture` define una lista de paquetes y un inspector de capas originales, y `answerTables` agrupa campos por índice para completar tablas. `questionIds` enlaza preguntas auditadas del banco general.

## Modificar el temario

Cada elemento de `topics` en `src/content.js` tiene identificación, título, descripción, referencia de conceptos, secciones, ejemplos, fórmulas, trampas y ejercicios resueltos. Mantén los identificadores 1–8, utilizados también en preguntas y estadísticas. Los diagramas se generan en `src/diagrams.js`; no se incorporan imágenes de documentos protegidos. La revisión de contradicciones y los supuestos de cálculo están en [la auditoría técnica](docs/quality.md).

En P3–P4, `topics` vive en los módulos de cada práctica. Usa una clave `p3-N` o `p4-N`, introducción, secciones, ejemplos resueltos, comandos, errores habituales, resumen y referencia. Identifica los conocimientos previos en `prerequisites` y las ampliaciones en `complement`. Los diagramas admiten los tipos `header`, `sequence` y `flow`. Utiliza `E2-F3-###` o `E2-F4-###` para nuevas flashcards, y actualiza la cobertura al añadir o cambiar un bloque. [Inventario y tabla de cobertura de P3–P4](docs/examen-2.md)

## Actualizar el formato del segundo examen

Las indicaciones docentes se incorporan en [src/examen2/config.js](src/examen2/config.js), dentro de `exam2Config.official`. Introduce únicamente lo confirmado en `date`, `durationMinutes`, `questionCount`, `exerciseTypes`, `writtenPercent`, `weights`, `wrongPenalty`, `priorityTopics`, `teacherNotes` y `sources`. Los pesos de test y escritos son `weights.test` y `weights.written`. Para `priorityTopics`, usa los identificadores de los bloques marcados por el profesor.

El estado `partial` permite aplicar los datos confirmados sin dar por cerrado el formato. Las preguntas nuevas viven en `teacher-tests.js`, los cálculos en `teacher-exercises.js` y las tablas parciales en `specific-routing.js`. Los ejemplos y los criterios se mantienen en `teacher-guide.js`. `exam2Config.guidance` recoge la procedencia de las orientaciones y el aviso al estudiante. `exam2Config.specific` define la duración de entrenamiento y una lista `types` con `id`, `pool`, `count`, `weight` y `priority` para cada grupo. `pool` delimita variantes dentro del bloque y `legacy` elige las anteriores a la 2.3. Pon `count: 0` para retirar un tipo del sorteo y `priority: 'alta'` para destacarlo en la preparación. El orden de la lista determina el orden del simulacro. El sorteo admite hasta 100 ejercicios en total y como máximo tantas variantes de cada tipo como haya en el banco.

Cuando el profesor confirme las indicaciones, actualiza `official.status`, `teacherNotes` y `sources`. Si confirma duración y composición aplicables al simulacro específico, usa `official.specific.minutes` y `official.specific.types`. Los valores pendientes pueden quedar como `null` y conservarán los ajustes de entrenamiento. `exam2Config.training` mantiene la configuración del simulacro completo y `official` puede ajustar sus valores iniciales cuando estén confirmados.

## Progreso y privacidad

No hay cuentas ni servicio de seguimiento. El progreso se guarda en el almacenamiento local del navegador utilizado. Puede perderse al borrar sus datos, usar navegación privada o cambiar de dispositivo. Utiliza la exportación para conservarlo. El historial del simulacro y las respuestas se procesan en el navegador. Compartir un resultado requiere una acción expresa del usuario.

La aplicación lee los registros anteriores del primer examen en `redes-progress` y conserva sus IDs de preguntas. Las actividades nuevas de P1–P2 y el progreso de P3–P4 usan espacios separados dentro de `redes-study-v2`. La exportación JSON de versión 2 contiene ambos exámenes y la actividad específica. Una importación de versión 1 restaura el progreso clásico del primer examen y mantiene los datos del segundo. Una copia de versión 2 anterior a la preparación específica restaura el progreso general y conserva la actividad específica del navegador.

Los PDF docentes, exámenes históricos, transcripciones, capturas reales con datos de personas y archivos privados de trabajo permanecen fuera del repositorio. No hay claves ni credenciales en la aplicación. El alojamiento de la página conserva las políticas y registros propios de su proveedor.

## Reglas y límites del entrenamiento

- Los 45 minutos son un valor inicial configurable de entrenamiento: la evaluación aportada no fija esa duración para P1–P2 ni su reparto interno de puntos.
- En P3–P4 se pueden ajustar los tiempos para entrenar. El simulacro completo mantiene todos los bloques, incluido iPerf. Los porcentajes de la evaluación del curso corresponden a la nota de laboratorio.
- Las capturas y escenarios son didácticos y simulados; no capturan tráfico real ni envían paquetes de red.
- El laboratorio reconoce un subconjunto explícito de filtros de visualización de Wireshark. Una expresión no implementada devuelve un error explicativo.
- La fragmentación mantiene constante la longitud de cabecera escogida, sin interpretar opciones IPv4 ni refragmentar fragmentos previos.
- /31 se interpreta como enlace punto a punto y /32 como una única dirección. Las listas de división se limitan a las primeras 256 subredes para mantener la página ágil.
- La desviación típica usa la fórmula muestral con `n−1` de la práctica. El criterio de dispersión del 50 % pertenece a la actividad docente.
- Las respuestas estructuradas se validan por sus campos; no se ofrece una corrección semántica automática de redacciones libres.

Consulta [fuentes y decisiones de calidad](docs/quality.md) para conocer las correcciones de soluciones históricas y las referencias oficiales de los protocolos.

## Verificación de entrega

Ejecuta `npm test` y `npm run build` antes de publicar. Comprueba los enlaces antiguos, el selector, las copias de progreso y los dos simulacros de P3–P4 en escritorio y móvil. El [informe de validación original](docs/validation.md) corresponde a la primera entrega de P1–P2.
