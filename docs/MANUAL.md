# BLACKOUT · Manual de juego y desarrollo · v4.5

**¿A vos ya te volvió?** Son las 13:30 del 23 de diciembre. Estás a cargo de la primera de seis guardias entre Yerba Buena y San Miguel de Tucumán. Tenés dos cuadrillas y una salida de refuerzo para siete sectores. Cuidá el agua y el hospital, escuchá a los vecinos y tratá de que los cortes no les toquen siempre a los mismos.

La [guía principal](../GUIA.md) explica el argumento, las decisiones de diseño, las mecánicas, el alcance y los criterios para continuar este proyecto.

**Obra de ficción y sátira.** Las marcas pertenecen a sus titulares. Las entrevistas y los incidentes del juego son ficticios. La portada permite abrir el aviso completo.

## Jugar

**Los primeros doce minutos.** Cuando cae El Bracho, en Simple atendé a Defensa Civil. Elegí entre sostener el hospital, alimentar las bombas o reservar 30 MW para la madrugada. Mirá qué pide el barrio esta vez. En Avanzado administrás el grupo desde el unifilar. Si todavía no lo usaste, Vero te ofrece un ensayo durante la partida.

**La ciudad no espera.** Tocá **Próximo aviso** junto al reloj para avanzar por una pausa en los incidentes. En **Misión** aparecen [encargos y objetivos de recuperación](OBJETIVOS-44.md). La [radio](RITMO-44.md) conserva las alertas y las llamadas te muestran [qué reservas te quedarían](DECISIONES-44.md). En las dos últimas guardias de Avanzado revisá las restricciones locales de las estaciones.

Para llevarte el avance, elegí **Portada → Ajustes → Copias de la campaña → Exportar campaña**. Podés restaurar el JSON desde ese mismo panel. Se valida la copia y se pide confirmación para reemplazar el progreso de este navegador. Cerrá la pestaña de la edición anterior antes de retomar.

Vero te habla al señalar las acciones. Tocá el retrato de su pista para volver a escucharla. En **☰** regulás el volumen y la pausa de emergencia. Para aprender el unifilar elegí **Avanzado → U → Practicar**. Leé [las novedades y las pruebas con jugadores simulados](VERO-43.md).

Abrí **[Jugar.html](../Jugar.html)** con doble clic en una versión actual de Chrome o Edge. Podés llevarte ese archivo solo. Incluye la ciudad, el programa, los sonidos y las tipografías. Para jugar no hace falta instalar Node, levantar un servidor ni tener internet. El navegador puede guardar el turno y la mejor marca si tiene habilitado el almacenamiento local. Usá el mismo archivo en la misma ubicación y el mismo perfil de navegador para retomar tu guardia.

- Elegí **Iniciar guardia** o continuá tu partida de campaña. En la primera visita, Vero detiene el reloj y te marca dónde tocar en el mapa. Si querés mirar la previsión sin cambiar el suministro, elegí **Ya lo vi**. La flecha amarilla señala el botón real.
- Si te perdés, tocá el retrato de **Vero** o apretá **H**. En **☰ → Recorrer el tablero con Vero** podés repetir los seis pasos. Ahí también podés desactivar **Sugerencias de Vero**. La [guía rápida](VERO.md) te muestra cómo resolver tu primera emergencia.
- Para ensayar sin afectar la partida elegí **Práctica con Vero**. Lleva unos tres minutos. El reloj del turno, los puntos y las estrellas quedan intactos.
- Cada guardia tiene una **Misión** opcional. Ganás una estrella por terminar, dos por lograr la misión y tres si además cerrás con todos los sectores a pleno y alcanzás **83 puntos en Brava o 85 en Normal y Tranquila**. Hay 18 estrellas por combinación de dificultad y modo. Conservás todas las marcas anteriores.
- Abrí **Energía** para ver el cupo provincial y pedir un único refuerzo de 5 MWh por turno. Elegí 15 MW durante 20 minutos para un pico o 5 MW durante una hora para sostener la carga. Revisá el margen previsto antes de confirmar.
- Para jugar directamente el apagón, elegí **Campaña → 06 · BLACKOUT · La caída de El Bracho**. La primera entrega regional llega a las 20:12. Tenés hasta las 06:00 para devolver la luz a los siete sectores y estabilizar el margen.
- **Explorar mapa → Sectores → Centro** encuadra las cuatro avenidas. La línea celeste discontinua delimita el microcentro. En YB Este se distingue Villa Marcos Paz.
- **Distritos SMT** muestra los veinte distritos del Presupuesto Participativo de San Miguel. **Lugares** permite buscar los quince puntos de referencia desde el índice.
- Tocá **▶** para iniciar el reloj cuando termines el recorrido. Si el margen se vuelve negativo, pausá y seleccioná una zona. Podés reducir su consumo a la mitad o cortar. Mirá el margen previsto antes de reconectar.
- Entrá a **La familia** con **F** o desde el aviso del mapa. Mamá quiere saber qué hacer con el helado. Elegí tu respuesta y tocá **Casa · Sur → Ver la cuadra**. Con las flechas o deslizando el dedo podés recorrer los siete sectores. La guardia queda en pausa mientras mirás.
- Para ver qué cambió después de un corte, abrí **Tránsito y señal** con **C**. Podés abrir un corredor para que los móviles eviten las demoras durante 45 minutos. Conviene hacerlo antes de despachar.
- Cuando una zona tiene una avería, tocá **Elegir móvil y comparar** o enviá la cuadrilla sugerida. Administrá descansos y horas extra. Don Cacho puede cubrir una salida por guardia. Al recibir el parte de reparación, la reconexión depende de vos.
- En **Campaña** elegí una de las seis fechas, la dificultad y el modo. La primera vez conviene probar **Normal · Simple**. En **Avanzado**, abrí el diagrama unifilar para transferir carga, vigilar temperaturas y administrar la reserva del grupo de emergencia.
- En **Teléfono → Radio** podés escuchar la apertura de FM del Parque. Leé la prensa, revisá los llamados y consultá el pronóstico desde Chats. Reservá una cuadrilla para verificar un reclamo puntual aunque el barrio figure con luz.
- En **Teléfono → Prensa** compará las portadas de La Garcheta, el tucumeño y Sintexto Tucumán. Tocá el dibujo para ubicar la noticia o desplegá **El pase de factura**. Los diarios y las entrevistas son sátira. **Archivo real** reúne nueve noticias documentadas. Solo necesitás internet para abrir las publicaciones originales.
- En **Entrevistas**, tocá **¿Qué significan las siglas?** o consultá las [cuatro fichas de la guía](../GUIA.md#qué-significan-las-siglas). También están en **Créditos** desde la portada. Llamá a EDETA, TRANSNOHAY o TRANSENERO y seguí la llamada hasta volver al primer vocero. Tocá **Llevar el caso al ERSIESTA** para recibir el comprobante.
- Hay lenguaje fuerte en el grupo familiar y en algunos comentarios de lectores. El teléfono y los comentarios funcionan dentro del juego. No usan tu cuenta, tu agenda ni una red social.
- Si el suministro está cortado o limitado y el sector no tiene averías, podés **prometer luz en una hora**. Vale ocho puntos de confianza y tenés una oportunidad por guardia.
- Cada episodio dura de 6 a 14 minutos a velocidad normal. Los seis suman 53 minutos a ×1 o 13 minutos y 15 segundos a ×4, más las pausas y las decisiones. El navegador conserva un avance por episodio. Al retomar, la guardia está en pausa.
- Al terminar abrí **Repetición por sector**. Arrastrá el control o tocá reproducir para seguir los cortes, las reconexiones y los avisos de radio.
- Con **Siguiente guardia** podés heredar las consecuencias del turno anterior. Para repetir una situación usá los mismos ajustes, la misma semilla y el mismo relevo. Al completar las seis fechas se abre uno de cinco desenlaces. En **Campaña → Ver el fin del verano** podés volver al cuaderno de Lili, las tapas, el cierre de FM y el chat familiar. La despedida refleja el último informe de cada fecha.

| Control | Acción |
| --- | --- |
| Espacio · 1 · 2 · 4 | Pausar o reanudar · cambiar velocidad |
| H · retrato de Vero | Pedir una pista sobre el tablero actual |
| G · E | Misión de guardia · origen de la energía y reserva |
| T · U | Teléfono · unifilar en modo avanzado |
| F · V · C | La familia · ver la cuadra · tránsito y señal |
| R · L | Registro de radio · lista de sectores |
| M · ? · Esc | Sonido · ayuda · volver o abrir el menú |
| Arrastrar · rueda · pinza | Mover el plano y ajustar el zoom |
| Flechas · + · − · Inicio | Mover, acercar, alejar o centrar con el foco en el mapa |

### Reglas de la guardia

Tras cinco minutos acumulados de déficit, el faltante de energía reduce la recarga de agua y hospital y afecta la confianza y el puntaje, incluso si evitás el corte automático. En el clásico controlá la cobertura y las averías de la previa. Las partidas anteriores se migran al retomar y guardar. El nuevo formato requiere esta versión o una posterior compatible.

Consultá [los resultados actuales y su reproducción](BALANCE.md) y [el formato de partida](GUARDADOS.md).

## Desarrollo

Se usa Vue 3, TypeScript, Canvas 2D y Vite. Las reglas corren también en Node, sin interfaz gráfica. Desde la raíz, con Node 22.12 o más reciente y npm, ejecutá lo siguiente.

```powershell
npm ci
npm run dev
```

El servidor de desarrollo escucha en [127.0.0.1:5182](http://127.0.0.1:5182). En la primera instalación npm obtiene los paquetes indicados en el archivo de bloqueo. El mapa ya viene procesado.

| Comando | Resultado |
| --- | --- |
| `npm run verify` | Ejecuta ESLint, comprueba el formato de los módulos seleccionados, corre pruebas, compila y juega sin conexión en un perfil aislado. |
| `npm run lint` | Revisa TypeScript, componentes Vue y herramientas. |
| `npm run format:check` | Comprueba el estilo de los módulos seleccionados de campaña, sesión, copias, diálogos, portada y empaquetado, junto con sus pruebas. `npm run format` lo aplica. |
| `npm run test:ui` | Prueba el portátil y sirve `dist/` en una subcarpeta local. Comprueba que la web almacene todos los recursos y permita reanudar sin conexión. |
| `npm run balance:decisions` | Compara respuestas alternativas a las llamadas. |
| `npm run balance:vero` | Recorre las seis guardias de las dos modalidades siguiendo las pistas. |
| `npm run balance:45` | Compara las tres opciones de Defensa Civil y Avanzado con 60 semillas, con y sin relevo. Informa también el resultado con el requisito anterior. |
| `npm run privacy` | Revisa la web compilada, el portátil, los recursos incrustados y, si hay Git, los archivos de trabajo no ignorados. |
| `npm run preview:card` | Recrea la tarjeta de 1200 × 630 desde la ilustración local de la sexta guardia. Volvé a compilar para incluirla en la web. |
| `npm test` | Prueba el motor, la historia, las referencias del mapa y la ayuda de Vero. |
| `npm run balance` | Compara dos estrategias en las seis fechas, los dos modos y las tres dificultades. Acepta semillas después de `--`. |
| `npm run check` | Verifica los tipos en TypeScript, Vue y las pruebas. También señala variables locales y parámetros sin uso. |
| `npm run build` | Regenera `dist/` y el archivo portátil `Jugar.html`. |
| `npm run preview` | Sirve la compilación en [127.0.0.1:4182](http://127.0.0.1:4182). |

Las pruebas de interfaz usan Chrome disponible en el equipo, la ruta de `BLACKOUT_CHROME` o el Chromium instalado para Playwright. Si el equipo no tiene un navegador compatible, instalá el de pruebas con `npx playwright install chromium`. En [quality.yml](../.github/workflows/quality.yml) está el flujo de integración continua para GitHub Actions. No hace falta configurar un remoto para ejecutar los controles localmente.

Para la edición web hay que servir el contenido de `dist/` en HTTP local o HTTPS. La primera carga completa instala una caché para jugar sin internet. Para uso directo desde el explorador de archivos elegí `Jugar.html`. La versión web y la portátil mantienen guardados separados. La aplicación funciona íntegramente en el navegador.

La portada web muestra **Disponible sin conexión** cuando el navegador confirma que tiene todos los recursos de la versión activa. Si la consulta queda sin respuesta durante cinco segundos, el aviso se oculta. Al recuperar el foco se vuelve a comprobar la caché.

El [empaquetador](../tools/package.mjs) agrega una política de seguridad de contenido a ambas ediciones. La web carga los scripts y datos desde el mismo origen. El portátil usa dos scripts incrustados autorizados por sus hashes SHA-256 y prescinde de conexiones para cargar datos. Para modificarlo, editá los fuentes y volvé a compilar. Las pruebas de navegador comprueban la política y registran los bloqueos de recursos.

## Publicar en GitHub Pages

[BLACKOUT en línea](https://maxisimonazzi.github.io/blackout-tucuman/) se publica desde el flujo [BLACKOUT](../.github/workflows/quality.yml). El origen de Pages en GitHub es **GitHub Actions**. El `index.html` de la raíz es la entrada de desarrollo de Vite. La web que se entrega al navegador está en `dist/`.

- **Push a main.** El flujo ejecuta los controles, compila una sola vez y prueba el portátil y la web. Si pasan, el trabajo de publicación recibe únicamente el contenido de `dist/`. Después compara el HTML y el archivo de caché publicados con los de la compilación probada.
- **Pull request.** Se ejecutan las verificaciones sin publicar. Las revisiones nuevas cancelan las anteriores de la misma propuesta.
- **Documentación.** Cambiar solo Markdown de la raíz, `docs/` o `images/` no inicia una compilación. Las etiquetas tampoco despliegan el juego.
- **Ejecución manual.** En **Actions → BLACKOUT → Run workflow** se pueden activar las simulaciones largas. La opción para publicar está desactivada por defecto y solo funciona desde `main`.

Para mantener al día el portátil descargable, ejecutá `npm run verify` antes de confirmar cambios del juego e incluí `Jugar.html` si cambió. Las dependencias, `dist/`, los resultados de pruebas y los archivos de `docs/privado/` quedan fuera de Git. Los archivos versionados del repositorio son públicos.

## Cómo compartir la partida

Para jugar sin instalación alcanza con **Jugar.html**. Para alojar la web, distribuí únicamente **dist/**. La guía, los informes de desarrollo, las copias de campaña, el código fuente y el historial de Git quedan fuera de ambos formatos. No se necesita la carpeta `docs/` para compilar.

La [tarjeta de presentación](../public/compartir.png) usa el dibujo y las tipografías del juego. Para que los lectores de enlaces reciban direcciones absolutas, al compilar asigná a `BLACKOUT_PUBLIC_URL` la URL HTTPS de la carpeta pública, incluida la subcarpeta si corresponde. Sin esa variable se usan referencias relativas. La vista previa en una red social depende de que su lector pueda abrir la URL pública y la imagen.

La compilación incluye una revisión local de privacidad. Busca rutas de perfil, correos, el usuario local, indicios de credenciales y ciertos metadatos en imágenes y audio. También revisa los archivos comprimidos dentro del portátil. Si detecta coincidencias, la compilación falla y hay que revisarlas antes de compartir. El control no modifica contenido ni atribuciones. El historial Git, las capturas con datos visibles y los formatos no admitidos requieren revisión separada. Conservá las copias de guardado fuera de la carpeta pública.

## Agregar historias y ciudades

1. Para una nueva historia en el mismo mapa, crear una definición `Story` como [guardia.ts](../src/content/tucuman/guardia.ts). Usar un identificador de episodio único en el catálogo. Registrar el par `{city,story}` en [el catálogo](../src/content/index.ts). La primera entrada es la predeterminada. Seleccioná otra con `?episodio=su-id`. El parámetro `?mapa=1` abre el explorador.
2. Para una ciudad, definir también [los datos de simulación](../src/content/tucuman/city.ts) y [su mapa](../src/content/tucuman/map.ts). Agregar la ficha a `cityMaps` en [src/geo/index.ts](../src/geo/index.ts), con la clave de la ciudad. Guardar los recursos propios en una subcarpeta de `public/geo/`. El empaquetador los incluye automáticamente.
3. Compartir los identificadores de sector entre reglas, contornos, puntos de selección y eventos. Definir geografía, escalas, encuadre y créditos. El relieve, los distritos administrativos y los recintos históricos son opcionales. La simulación se encarga de validar la ciudad y el episodio. Al abrir un mapa se verifica que sus polígonos correspondan a sectores jugables y que cada marcador esté adentro.
4. Definir los reclamos y efectos de relevo por identificador de historia en [campaign.ts](../src/campaign.ts). El catálogo de Tucumán vive en [campania.ts](../src/content/tucuman/campania.ts). Si se agrega audio actualizar [broadcast.ts](../src/broadcast.ts) y colocar el MP3 en `public/`. Conservar el orden de los índices de audio y postales.
5. Probar el episodio con y sin intervención, comprobar el guardado y el informe, y sumar pruebas de referencias locales. Una ciudad mínima de ejemplo se usa en [las pruebas de reglas](../tests/engine.test.ts).

## Documentación y atribuciones

- [Motor y partidas guardadas](MOTOR.md) · [Pruebas de geometría](../tests/geography.test.ts).
- [Práctica con Vero](PRACTICA.md) · [Origen de la energía](FUENTES.md) · [Fin del verano](FINAL.md) · [Pruebas y balance](BALANCE.md).
- [Las seis historias y sus variantes](HISTORIAS.md) · [Red avanzada y reclamos](RED.md) · [Teléfono y radio](TELEFONO.md).
- [Vista de la cuadra](CALLE.md) · [El grupo de la familia](FAMILIA.md) · [Cuadrillas de guardia](CUADRILLAS.md) · [Tránsito y señal](CRISIS.md).
- [Preparación del plano y fuentes de los límites](../tools/geo/README.md) · [Relieve, edificios y tráfico](../src/terrain/README.md).
- [Licencia MIT del proyecto](../LICENSE) · [Datos cartográficos y atribución](../public/geo/OSM.md) · [Licencias de las bibliotecas y tipografías](../LICENCIAS.txt). Los recursos de terceros conservan sus propias condiciones.
- Audio generado por IA.

La cartografía utiliza calles y contornos geográficos reales. La red eléctrica, las cifras, el personal y el relato son ficticios. Las luces y los edificios se dibujan como parte del juego.
