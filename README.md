# REDES LAB

**[Abrir REDES LAB](https://lucaruludev.github.io/redes-lab-ua/)** · [Repositorio](https://github.com/LucaruluDev/redes-lab-ua)

Plataforma gratuita de estudio de las prácticas 1 y 2 de Redes de Computadores, Universidad de Alicante, curso 2026–2027. Une explicaciones, preguntas razonadas y laboratorios que permiten seguir qué sucede en cada capa.

Proyecto independiente de entrenamiento. No es una aplicación oficial de la universidad ni reproduce el examen futuro.

## Qué incluye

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
  app.js          navegación, sesiones y componentes de la interfaz
  styles.css      diseño adaptable y temas de color
  content.js      teoría, flashcards y trampas del profesor
  questions.js    banco estructurado de preguntas originales
  diagrams.js     diagramas SVG originales
  engine.js       cálculos y simulaciones sin efectos secundarios
  progress.js     validación, puntuación y almacenamiento del progreso
tests/            verificaciones de lógica y datos
scripts/          servidor local y preparación de archivos públicos
docs/quality.md   fuentes, contraste técnico, erratas y límites
```

## Ampliar preguntas

Añade un registro a `src/questions.js` con el mismo esquema que los existentes:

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

## Modificar el temario

Cada elemento de `topics` en `src/content.js` tiene identificación, título, descripción, referencia de conceptos, secciones, ejemplos, fórmulas, trampas y ejercicios resueltos. Mantén los identificadores 1–8, utilizados también en preguntas y estadísticas. Los diagramas se generan en `src/diagrams.js`; no se incorporan imágenes de documentos protegidos. La revisión de contradicciones y los supuestos de cálculo están en [la auditoría técnica](docs/quality.md).

## Progreso y privacidad

No hay cuentas ni servicio de seguimiento. El progreso se guarda en el almacenamiento local del navegador utilizado. Puede perderse al borrar sus datos, usar navegación privada o cambiar de dispositivo; utiliza la exportación si quieres conservarlo. La importación valida el formato. El historial del simulacro y las respuestas se procesan en el navegador. Compartir un resultado requiere una acción expresa del usuario.

Los PDF docentes, exámenes históricos, transcripciones, capturas reales con datos de personas y archivos privados de trabajo permanecen fuera del repositorio. No hay claves ni credenciales en la aplicación. El alojamiento de la página conserva las políticas y registros propios de su proveedor.

## Reglas y límites del entrenamiento

- Los 45 minutos son un valor inicial configurable de entrenamiento: la evaluación aportada no fija esa duración para P1–P2 ni su reparto interno de puntos.
- Las capturas y escenarios son didácticos y simulados; no capturan tráfico real ni envían paquetes de red.
- El laboratorio reconoce un subconjunto explícito de filtros de visualización de Wireshark. Una expresión no implementada devuelve un error explicativo.
- La fragmentación mantiene constante la longitud de cabecera escogida, sin interpretar opciones IPv4 ni refragmentar fragmentos previos.
- /31 se interpreta como enlace punto a punto y /32 como una única dirección. Las listas de división se limitan a las primeras 256 subredes para mantener la página ágil.
- La desviación típica usa la fórmula muestral con `n−1` de la práctica. El criterio de dispersión del 50 % pertenece a la actividad docente.
- Las respuestas estructuradas se validan por sus campos; no se ofrece una corrección semántica automática de redacciones libres.

Consulta [fuentes y decisiones de calidad](docs/quality.md) para conocer las correcciones de soluciones históricas y las referencias oficiales de los protocolos.

## Verificación de entrega

31 pruebas automatizadas superadas, más comprobación de las 19 rutas y secciones, móvil de 390 px, modo claro/oscuro, guardado, corrección, filtros y cierre real del cronómetro. Véase [informe de validación](docs/validation.md). El historial mantiene 100 resúmenes y las últimas 20 revisiones completas.
