# LUDEX 0.9.4 — rama de pruebas de cuentas y sincronización

Rama: `test/ludex-0.9.4-accounts`

## Estado de integración
Esta rama contiene el candidato web/PWA y se despliega únicamente en LUDEX-TEST. No modifica ni publica la versión oficial.

## Funciones incluidas
- Registro, inicio y cierre de sesión con Supabase Auth.
- Perfiles con roles user, creator y admin; permisos administrativos verificados en el servidor.
- Copia manual local→cuenta y sincronización automática bidireccional.
- Fusión por registro, control de revisiones y conservación de datos locales.
- Historial de hasta 10 revisiones anteriores en la nube y restauración segura.
- Diagnóstico interno de errores reales, sin telemetría rutinaria.
- Funcionamiento local offline-first.

## Pruebas pendientes de usuario
1. Iniciar sesión en un dispositivo y esperar el estado «Sincronización automática al día».
2. Crear o modificar una rutina y comprobar que aparece en la cuenta desde otro dispositivo.
3. Registrar un entrenamiento desde el segundo dispositivo y comprobar que vuelve al primero sin duplicados.
4. Modificar datos en ambos dispositivos y comprobar que se conservan los cambios independientes.
5. Abrir Configuración → Cuenta LUDEX → «Ver versiones guardadas», restaurar una revisión anterior y comprobar que los datos actuales aparecen también como una revisión recuperable.
6. Desconectar Internet, guardar cambios y comprobar que se sincronizan al reconectar.
7. Confirmar que entrenamientos y rutinas locales siguen disponibles sin conexión.

Las pruebas automáticas del workflow validan sintaxis, recursos requeridos y estructura del despliegue; no sustituyen las pruebas reales con dos dispositivos.

## Seguridad y alcance
- Nunca subir claves service_role ni claves secretas al cliente o al repositorio.
- Mantener RLS y permisos de RPC; las funciones de historial no son accesibles de forma anónima.
- No implementar marketplace, cartera, pagos ni retiros en esta etapa.
- No borrar datos locales ni sobrescribir la versión oficial.
