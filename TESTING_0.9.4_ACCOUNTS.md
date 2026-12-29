# LUDEX 0.9.4 — rama de pruebas de cuentas

Rama: `test/ludex-0.9.4-accounts`

## Estado de integración

Esta rama se reserva para integrar y probar el candidato 0.9.4. No se publica en GitHub Pages y no modifica `main`.

Las migraciones de Supabase ya aplicadas al proyecto de pruebas son:

- `ludex_092_diagnostics_permissions`
- `ludex_094_accounts_profiles_local_import`

## Funciones incluidas en el candidato local

- Registro, inicio y cierre de sesión con Supabase Auth.
- Perfil con roles user, creator y admin.
- Solicitud de rol de creador.
- Importación idempotente de datos locales a `ludex_user_data`, sin borrar la copia local.
- Políticas RLS para aislar perfiles y copias de datos por usuario.

## Pendiente antes de probar en navegador

El ZIP candidato completo `LUDEX_v094_CANDIDATA_CUENTAS.zip` todavía debe integrarse como archivos fuente en esta rama. No se debe tratar esta rama como una compilación web funcional hasta completar esa integración y verificar los recursos estáticos.

## Seguridad y alcance

- No subir claves service_role al cliente ni al repositorio.
- No publicar ni desplegar esta rama.
- No implementar pagos, billetera ni Marketplace en esta etapa.
- Probar primero registro, sesión, perfil, rol y migración de rutinas; verificar que la copia local permanezca intacta.
