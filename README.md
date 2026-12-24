# BLACKOUT · Tucumán

**¿A vos ya te volvió?** Son las 13:30 del 23 de diciembre, hacen 39 °C y estás a cargo de la guardia. Tenés dos cuadrillas y siete sectores entre Yerba Buena y San Miguel de Tucumán. Tu objetivo es llegar a las 03:30 con luz, agua y respaldo sanitario, sin hacer que siempre esperen los mismos.

La [guía principal](GUIA.md) explica el argumento, las decisiones de diseño, las mecánicas, el alcance y los criterios para continuar este proyecto.

## Jugar

Abrí **[Jugar.html](Jugar.html)** con doble clic en una versión actual de Chrome o Edge. Podés llevarte ese archivo solo. Incluye la ciudad, el programa, los sonidos y las tipografías. Para jugar no hace falta instalar Node, levantar un servidor ni tener internet. El navegador puede guardar el turno y la mejor marca si tiene habilitado el almacenamiento local. Usá el mismo archivo en la misma ubicación y el mismo perfil de navegador para retomar tu guardia.

- **Explorar mapa → Sectores → Centro** encuadra las cuatro avenidas. La línea celeste discontinua delimita el microcentro. En YB Este se distingue Villa Marcos Paz.
- **Distritos SMT** muestra los veinte distritos del Presupuesto Participativo de San Miguel. **Lugares** permite buscar los quince puntos de referencia desde el índice.
- **Iniciar guardia** pone en marcha el reloj. Si el margen se vuelve negativo, pausá y seleccioná una zona. Podés reducir su consumo a la mitad o cortar. Mirá el margen previsto antes de reconectar.
- Cuando una zona tiene una avería, enviá una cuadrilla y esperá el aviso de reparación. La reconexión depende de vos.
- Una partida dura unos 14 minutos a velocidad normal o 3 minutos y medio a ×4, más las pausas y las decisiones. Al retomar, la guardia está en pausa.
- Al terminar abrí **Repetición por sector**. Arrastrá el control o tocá reproducir para seguir los cortes, las reconexiones y los avisos de radio.

| Control | Acción |
| --- | --- |
| Espacio · 1 · 2 · 4 | Pausar o reanudar · cambiar velocidad |
| R · L | Abrir la radio · ver todos los sectores |
| M · ? · Esc | Sonido · ayuda · volver o abrir el menú |
| Arrastrar · rueda · pinza | Mover el plano y ajustar el zoom |
| Flechas · + · − · Inicio | Mover, acercar, alejar o centrar con el foco en el mapa |

## Desarrollo

Se usa Vue 3, TypeScript, Canvas 2D y Vite. Las reglas corren también en Node, sin interfaz gráfica. Desde la raíz, con Node 22.12 o más reciente y npm, ejecutá lo siguiente.

```powershell
npm ci
npm run dev
```

El servidor de desarrollo escucha en [127.0.0.1:5182](http://127.0.0.1:5182). En la primera instalación npm obtiene los paquetes indicados en el archivo de bloqueo. El mapa ya viene procesado.

| Comando | Resultado |
| --- | --- |
| `npm test` | Prueba el motor, los recorridos de la historia y las referencias del mapa. |
| `npm run check` | Verifica tipos de TypeScript, Vue y las pruebas. |
| `npm run build` | Regenera `dist/` y el archivo portátil `Jugar.html`. |
| `npm run preview` | Sirve la compilación en [127.0.0.1:4182](http://127.0.0.1:4182). |

Para la edición web hay que servir el contenido de `dist/` en HTTP local o HTTPS. La primera carga completa instala una caché para jugar sin internet. Para uso directo desde el explorador de archivos elegí `Jugar.html`. La versión web y la portátil mantienen guardados separados. La aplicación funciona íntegramente en el navegador.

## Agregar historias y ciudades

1. Para una nueva historia en el mismo mapa, crear una definición `Story` como [guardia.ts](src/content/tucuman/guardia.ts). Usar un identificador de episodio único en el catálogo. Registrar el par `{city,story}` en [el catálogo](src/content/index.ts). La primera entrada es la predeterminada. Seleccioná otra con `?episodio=su-id`. El parámetro `?mapa=1` abre el explorador.
2. Para una ciudad, definir también [los datos de simulación](src/content/tucuman/city.ts) y [su mapa](src/content/tucuman/map.ts). Agregar la ficha a `cityMaps` en [src/geo/index.ts](src/geo/index.ts), con la clave de la ciudad. Guardar los recursos propios en una subcarpeta de `public/geo/`. El empaquetador los incluye automáticamente.
3. Compartir los identificadores de sector entre reglas, contornos, puntos de selección y eventos. Definir geografía, escalas, encuadre y créditos. El relieve, los distritos administrativos y los recintos históricos son opcionales. La simulación se encarga de validar la ciudad y el episodio. Al abrir un mapa se verifica que sus polígonos correspondan a sectores jugables y que cada marcador esté adentro.
4. Probar el episodio con y sin intervención, comprobar el guardado y el informe, y sumar pruebas de referencias locales. Una ciudad mínima de ejemplo se usa en [las pruebas de reglas](tests/engine.test.ts). La entrega trae una historia jugable, **La guardia de diciembre**.

## Documentación y atribuciones

- [Motor y partidas guardadas](docs/MOTOR.md) · [Pruebas de geometría](tests/geography.test.ts).
- [Preparación del plano y fuentes de los límites](tools/geo/README.md) · [Relieve, edificios y tráfico](src/terrain/README.md).
- [Datos cartográficos y atribución](public/geo/OSM.md) · [Licencias de las bibliotecas y tipografías](dist/LICENCIAS.txt).
- El sonido ambiente se generó para esta central con Sound. Los avisos de la consola se sintetizan localmente.

La cartografía utiliza calles y contornos geográficos reales. La red eléctrica, las cifras, el personal y el relato son ficticios. Las luces y los edificios se dibujan como parte del juego.
