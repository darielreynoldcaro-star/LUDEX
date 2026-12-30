# Pruebas LUDEX 0.9.5 · Mercado de rutinas

Esta guía corresponde únicamente a la rama `test/ludex-0.9.4-accounts`. No es una publicación oficial.

El preview automático necesita los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` en la configuración de Actions del repositorio. No pegues esos valores en conversaciones ni en archivos.

## Flujo comprador
1. Inicia sesión con una cuenta LUDEX.
2. Abre **Rutinas → Mercado**. El catálogo público se puede explorar sin iniciar sesión.
3. Obtén una rutina gratuita o compra una de pago con créditos disponibles.
4. Comprueba que la rutina aparece en **Mis compras** y **Mis rutinas**.
5. Si ya la compraste, usa **Añadir rutina** en Mis compras para recuperar una copia local sin volver a pagar.

## Flujo creador
1. Inicia sesión con una cuenta de prueba y activa **Perfil de creador** desde el Mercado.
2. Crea y guarda una rutina desde **Mis rutinas**.
3. Abre Mercado → **Publicar una rutina** y completa título, descripción, categoría, nivel, duración y precio.
4. Comprueba que la publicación aparece en el catálogo.
5. Pausa y vuelve a publicar la rutina desde Mis publicaciones.
6. Cada venta reparte 80% al creador y 20% a LUDEX. El saldo de compras y las ganancias retirables se mantienen separados.

## Créditos sandbox
- Entra en `admin.html` con una cuenta registrada en `public.admins`.
- En Mercado → **Saldo de prueba · Sandbox**, asigna créditos a la cuenta compradora usando su correo.
- Los créditos sandbox son únicamente para pruebas y no representan dinero real.
- Para probar una compra de pago, utiliza dos cuentas distintas: una creadora y otra compradora.

## Recargas y retiros
- EnZona y Transfermóvil se registran como solicitudes y requieren verificación manual.
- No envíes dinero: la candidata no tiene todavía un flujo automático de cobro ni webhooks de Pagath.
- Los retiros se reservan hasta que administración confirme la transferencia o rechace y libere el saldo.

## Seguridad verificada
- El catálogo público expone metadatos y una vista previa limitada; la rutina completa permanece privada hasta comprarla.
- Las compras y el reparto de créditos se ejecutan en una única transacción del servidor.
- No se permite comprar la propia publicación ni cobrar dos veces una compra ya registrada.
- Las publicaciones retiradas por administración no pueden ser reactivadas por su creador.
- Las pruebas SQL de compra, comisión 80/20, recuperación, recarga y retiro se ejecutan dentro de una transacción revertida; no dejan cuentas, compras ni saldos de prueba en la base de datos.
