# LUDEX v0.7.0 — Forged by Discipline

Aplicación web progresiva de entrenamiento. Publica el contenido en Cloudflare Pages con `index.html` en la raíz.

## Novedades 0.6.0
- Navegación inferior flotante con acabado translúcido tipo Liquid Glass e iconografía de escudo/arena.
- Selector de tema claro/oscuro con sol y luna.
- Inicio renovado con indicadores de racha, volumen, kilómetros y gráfica de actividad de siete días.
- Estado de conexión trasladado al perfil.
- Formulario local de sugerencias y peticiones de nuevas funciones.
- Se conserva la biblioteca, rutinas, entrenamientos, progreso, GPS y flujo de importación/exportación GPX/TCX existentes.

## Limitaciones de esta versión
Los datos siguen almacenándose localmente en el dispositivo. Las sugerencias se guardan localmente; no se envían a un equipo central. Las cuentas multiusuario, analítica de comportamiento con consentimiento y sincronización directa con Apple Health, Garmin, Strava u otros servicios requieren backend, autenticación e integraciones/API autorizadas. La importación/exportación GPX/TCX existente continúa disponible.

## Datos
Clave de almacenamiento compatible: `ludex_v020_data`.


Actualización automática: LUDEX comprueba nuevas versiones al abrirse, al volver a Safari y al recuperar conexión. Si encuentra una versión nueva, la instala y recarga la página.


## Novedades 0.6.6
- Récords personales (PR): lista por ejercicio con historial de mejoras, alta manual con nombre libre, fecha y unidad, aviso de nuevo récord al terminar y etiqueta PR en el historial.
- Interruptor kg/lb visible en Entrenar, constructor de rutinas y récords (se guarda siempre en kg).
- Actualización automática: ya no recarga la app durante un entrenamiento o una carrera; espera a que termines.


## Novedades 0.6.6
- Pestaña «Rutinas de LUDEX» dentro de Rutinas: 11 rutinas predeterminadas (pecho, espalda, hombros, brazos, piernas, glúteos, abdomen, cuerpo completo, empuje, tirón y fuerza para corredores) y 3 programas semanales que rellenan tu semana. Si no tienes rutinas, se abre sola.
- Crear ejercicio propio desde el constructor de rutinas, la biblioteca y el entrenamiento.


## Cambios en LUDEX 0.6.7
- Se añadió la pestaña independiente «Récords» con detección automática, alta manual, historial, volumen por serie y 1RM estimado mediante Epley (hasta 12 repeticiones).
- Se corrigió la detección para que la primera marca de un ejercicio también se anuncie como nuevo récord.
- Se añadió «Configuración», accesible desde el engranaje de la cabecera.
- La búsqueda manual de actualizaciones está en Configuración y las comprobaciones automáticas siguen activas al iniciar, volver a la app y recuperar conexión.
- Se incorporó un service worker con caché del shell para funcionamiento offline y actualización del contenido.


## LUDEX 0.6.9

Esta versión incorpora el dashboard personalizable de Inicio, acceso al Perfil desde el avatar superior, navegación principal de cinco apartados, motivación diaria del gladiador y favoritos, preferencias de notificaciones, paneles de progreso ampliados, objetivos semanales y registro opcional de evolución corporal. La sección Récords muestra en cada tarjeta el récord real, 1RM estimado mediante Epley (1–12 repeticiones) y volumen máximo por serie; el historial queda plegado. Se conserva el entrenamiento libre y planificado, las sugerencias basadas en la última sesión, la biblioteca y el seguimiento de carrera accesible desde Progreso.

Las notificaciones locales desde una PWA no pueden garantizar una entrega diaria con la aplicación cerrada en todos los navegadores, especialmente en iOS; la app las presenta al abrirse si el permiso está concedido. Una entrega garantizada con la app cerrada requiere un servicio push.

### Detalles adicionales de 0.6.9
- Inicio muestra resumen semanal, tiempo, cumplimiento, rutina del día, grupos musculares y duración aproximada; las tarjetas se pueden ocultar y reordenar.
- Entrenar muestra memoria de series anteriores, sugerencia orientativa de carga, 1RM previo y las indicaciones técnicas disponibles en la biblioteca. El volumen de la sesión se actualiza mientras entrenas.
- Récords detecta mejoras de peso, repeticiones, volumen por serie y 1RM estimado; se notifica también la primera marca.
- Progreso incluye tendencia de fuerza, posible estancamiento, calendario de actividad de 28 días, grupos musculares menos trabajados, objetivos y mediciones/fotos corporales opcionales.


### Correcciones de estabilidad 0.6.9 (revisión)
- El avatar sin foto ahora utiliza el casco oficial de gladiador LUDEX; la foto personal sigue teniendo prioridad.
- El cálculo del 1RM estimado usa una clave de ejercicio normalizada para unificar el historial automático y los récords manuales. Si no existen series válidas de 1 a 12 repeticiones, la interfaz explica qué dato falta en vez de mostrar un cero confuso.
- «El espíritu del gladiador» queda fijado y siempre visible en Inicio, aunque se personalicen u oculten otras tarjetas. La fecha de notificación usa el calendario local del dispositivo.
- La rutina de hoy se resuelve por ID, índice o nombre del día, y la pantalla Entrenar muestra el plan diario o el estado de descanso con acceso directo a organizar la semana.
- Se actualizó la clave de caché del service worker para que los dispositivos reciban estos archivos corregidos.


## LUDEX 0.7.0 — estabilidad e interacción
- Corregido un error de JavaScript en el registro de eventos delegados: se intentaba usar el selector por ID con `document`, lo que provocaba una excepción y detenía la inicialización de numerosos controles posteriores.
- Restaurados los eventos del editor de Inicio (reordenar, ocultar/mostrar, guardar y cerrar), favoritos de motivación y alta manual de récords, además de los demás controladores registrados después del punto del error.
- «El espíritu del gladiador» ahora aparece como primer elemento de Inicio, fuera del orden personalizable, y mantiene un botón de favoritos con confirmación visual.
- La caché del service worker usa una clave nueva para solicitar los archivos de 0.7.0.
- Se conserva la clave de almacenamiento local `ludex_v020_data` para mantener los datos existentes.


## LUDEX 0.7.1 — estabilidad, mantenimiento y experiencia
- Reubicado «El espíritu del gladiador» debajo del saludo y el emblema en Inicio, con presentación compacta.
- El cambio de tema queda únicamente en Configuración.
- Barra inferior afinada con controles de mayor presencia y acabado Liquid Glass; el efecto se limita a la navegación.
- Refuerzo de la lectura de historial para el 1RM estimado y de la navegación de rutinas.
- Versión instalada y resumen de novedades visibles en Configuración.
- Service Worker actualizado: navegación validada, respuestas redirigidas reconstruidas para evitar entregar una Response redirigida a Safari, y caché solo de respuestas válidas.
- Nueva caché `ludex-shell-v071`; al activar esta versión se eliminan automáticamente cachés antiguas con prefijo `ludex-shell-`.
- Se conserva la clave local `ludex_v020_data`; la actualización no borra entrenamientos ni rutinas.

### Limitaciones pendientes de infraestructura
- Las sugerencias continúan guardándose localmente; para recibirlas centralmente REYNOLD TECHNOLOGIES necesita configurar un backend o endpoint seguro.
- La publicación en GitHub Pages/Cloudflare y la firma de distribución no se realizan desde este paquete ZIP.
- La corrección del Service Worker reduce el riesgo del error de Safari, pero debe validarse en el dominio real y en dispositivos Safari/iOS.


## LUDEX 0.8.0 — estable sin conexión
- Service worker offline-first: la portada y los recursos salen de la caché, así que la app abre al instante sin Internet y también cuando los datos móviles están «conectados» pero no responden.
- Corregido: la copia guardada de index.html venía de una redirección (Cloudflare Pages redirige /index.html a /) y el navegador la rechazaba al abrir sin conexión. Ahora se guarda limpia.
- La instalación solo se completa si todos los archivos críticos se descargan; si falla, se conserva la versión anterior.
- Perfil: indicador «Lista para usarse sin conexión».
- IMPORTANTE al publicar: cambia CACHE_NAME en service-worker.js en cada versión.

## LUDEX 0.8.1 — revisión de estabilidad
Probada con 61 comprobaciones automáticas en Chromium móvil (diseño en 4 anchos, flujos completos, sin conexión, actualizaciones, datos dañados/enormes, zona horaria de Cuba, GPS, varias pestañas, seguridad).
Correcciones: datos dañados o incompletos ya no rompen ninguna pantalla (saneado al cargar/importar); una copia hostil ya no puede ejecutar código (identificadores, unidades y tema validados); dos pestañas/ventanas abiertas ya no se pisan los datos; nombres larguísimos no desbordan; instalación del service worker atómica (una instalación incompleta no deja cachés a medias); logos optimizados (de 529 KB a 236 KB en la primera descarga); etiquetas accesibles en 4 campos; fecha de Inicio con mayúscula correcta.
Recuerda: cambia CACHE_NAME en service-worker.js en cada versión.
