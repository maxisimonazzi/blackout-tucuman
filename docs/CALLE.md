# De la red a la vereda

Las escenas ilustran el estado de cada sector de Tucumán. Las fachadas, el pasaje familiar y los cruces son ficticios. El mapa conserva su geografía de referencia. La representación de la calle no identifica un domicilio, una instalación ni un tendido real.

## Cómo entrar

La ficha de un sector ofrece **Ver la cuadra**. Los binoculares del mapa y el atajo **V** dan acceso directo. Al acercar el mapa aparecen miniaturas animadas de zonas visibles. Se reservan espacios para la ficha y los controles. En una pantalla chica se muestra una por vez.

La vista de calle pone en pausa el reloj. El cielo, la temperatura, el suministro y los problemas del sector corresponden al minuto en que se abrió. El movimiento ambiental se puede pausar por separado. Las flechas, el gesto horizontal y los botones de sector cambian de vista. **Ver sector** enfoca la zona en el mapa. Esc y la cruz cierran el diálogo. El modo de movimiento reducido presenta una ilustración quieta.

## Dónde mirar

| Sector | Escena |
| --- | --- |
| Sur | El pasaje de la familia, con cambios en la galería, las reposeras, el ventilador, la radio y el televisor. Nochebuena y el clásico tienen variantes. |
| Centro | La cúpula frente a la avenida. El semáforo responde al estado del cruce. Si se agota el respaldo, los vehículos reducen la velocidad. |
| Norte | La guardia y su grupo electrógeno. Durante el clásico, las tribunas del Monumental José Fierro. |
| Oeste | Una sanguchería de Mate de Luna. Durante el clásico, la pantalla de La Ciudadela. |
| YB Este | La terraza de un café en Villa Marcos Paz. |
| YB Oeste | La subida a San Javier. Con tormenta se ven rayos detrás del cerro. |
| Este | El lago San Miguel en el parque 9 de Julio. |

En todos los sectores se señalan la protesta, la señal perdida y los problemas de tránsito que estén activos. Un corredor deja pasar la cuadrilla aunque los semáforos sigan apagados. Las demoras indicadas corresponden al desplazamiento de la cuadrilla.

## Diseño y extensión

`src/street/model.ts` deriva la escena del estado del motor. Las ilustraciones vectoriales están en `src/street`. Cada episodio usa siete vistas y el clásico sustituye dos de ellas. Para habilitar otra ciudad hay que definir sus escenas y su catálogo, habilitar la entrada en el contenedor y extender `hasStreets`. La ruta genérica del motor no requiere datos tucumanos.

`src/street/lights.ts` conserva por unos segundos el inicio del retorno en una referencia débil a la partida. El mapa y las miniaturas comparten esa referencia con la escena abierta. Las ventanas y manzanas vuelven en tres tandas. El efecto desaparece al vencer y no se guarda. Una partida restaurada no lo reproduce.

`src/terrain/crossings.ts` elige puntos de vías que comparten nodo y tienen dos orientaciones distintas. Limita la densidad por celda y solo pinta los símbolos y el detalle de tránsito al acercar la cámara. La posición de cada semáforo es ilustrativa. La congestión reduce la velocidad de las luces móviles sin cambiar las rutas ni calcular los tiempos de viaje del motor.

Las imágenes, los degradados y las animaciones se construyen dentro del proyecto. No hay servicios externos de imágenes. Las pruebas se ejecutan con `node --import tsx --test tests/street.test.ts`.
