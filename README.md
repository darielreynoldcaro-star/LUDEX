# LUDEX v0.9.12 — Forged by Discipline

## Novedades 0.9.8 · acabado visual de las fases 2, 3 y 4
- Inicio: jerarquía visual más clara, emblema del gladiador, métricas compactas y módulos con mejor separación.
- Entrenar: paneles de sesión y métricas más legibles, controles táctiles y estados de foco coherentes.
- Rutinas: pestañas más claras, accesibles y adaptadas a pantallas pequeñas.
- Mercado: tarjetas, filtros, cartera y acciones con mejor jerarquía y adaptación móvil; se mantiene la carga visual y la recuperación ante errores.
- Récords y Progreso: tarjetas de métricas, gráficas, calendario, objetivos e historial con mejor legibilidad y presentación.
- Acabado: transiciones discretas, brillo de carga, estados de interacción, áreas táctiles y soporte para movimiento/transparencia reducidos.
- Accesibilidad: foco visible, secciones inactivas fuera del árbol interactivo, etiquetas de gráficos y regiones dinámicas.
- PWA: caché actualizada a `ludex-shell-v098` para que la nueva capa visual llegue a los dispositivos.

## Alcance y seguridad
Esta actualización es de experiencia visual y accesibilidad. Conserva los flujos de entrenamiento, rutinas, récords, progreso, cuentas y Mercado. No modifica reglas RLS, RPC, comisiones, roles ni estructura de datos de Supabase.

## Validación pendiente antes de darla por publicada
- Ejecutar la compilación y los chequeos automatizados.
- Comprobar que el artefacto incluye los recursos y archivos estáticos.
- Verificar el despliegue en el repositorio LUDEX-TEST.
- Revisar navegación y pantallas en Safari de iPhone; la revisión física con VoiceOver y preferencias de movimiento reducido requiere el dispositivo.


## LUDEX 0.9.10 · ajuste de navegación inferior
- Se estrecha ligeramente la barra Liquid Glass y se mantiene centrada.
- Se amplían los iconos, etiquetas y áreas de los cinco controles para mejorar su lectura y pulsación.
- Se renueva la caché de la PWA para evitar que Safari conserve la hoja de estilos anterior.


## LUDEX 0.9.12 · Coach Studio
- Catálogo ampliado con movimientos de CrossFit, halterofilia, powerlifting, funcional, strongman, cardio, core y movilidad.
- Constructor con formatos tradicionales, superseries, triseries, series gigantes, circuitos, AMRAP, EMOM, E2MOM, Tabata, For Time, HIIT, Ladder e híbrido.
- Configuración de rondas, trabajo y descanso guardada en cada rutina.
- Ejercicios personalizados con URL HTTPS o carga directa de imágenes JPG, PNG, WebP y GIF (máximo 8 MB) en Supabase Storage.
- Almacenamiento público para visualizar las demostraciones; carga, modificación y borrado restringidos al creador propietario mediante RLS.
- Preparación de datos compatible con la biblioteca local existente; sin reemplazar IDs históricos.

- Estudio para entrenadores: creación de programas multisemana a partir de rutinas existentes.
- Invitaciones de un solo uso para vincular cuentas de clientes.
- Asignación de programas con copia congelada de la versión asignada.
- Registro de sesiones completadas y panel inicial de seguimiento.
- Nuevos recursos JS incluidos en la caché offline.
