# Checklist funcional · LUDEX 0.9.5

- [ ] Abrir Rutinas → Mercado sin iniciar sesión y comprobar que el catálogo público carga.
- [ ] Iniciar sesión con una cuenta normal y comprobar cartera y compras.
- [ ] Activar el perfil de creador desde el Mercado.
- [ ] Crear una rutina en Mis rutinas y publicarla como gratuita.
- [ ] Comprar la rutina gratuita desde otra cuenta y comprobar que se importa en Mis rutinas.
- [ ] Desde administración, asignar créditos sandbox a una segunda cuenta.
- [ ] Publicar una rutina de pago y comprarla con la cuenta compradora.
- [ ] Comprobar que la compra se registra una sola vez y que la división de una venta de 100 CUP es 80 CUP para el creador y 20 CUP para LUDEX.
- [ ] Pausar una publicación y comprobar que deja de aparecer en el catálogo.
- [ ] Recuperar una compra desde Mis compras incluso si la publicación fue pausada o retirada.
- [ ] Solicitar un retiro y verificar que el saldo queda reservado; rechazarlo desde administración y comprobar que el saldo vuelve a estar disponible.
- [ ] Verificar que los datos de rutina completa no son accesibles desde el catálogo público.
- [ ] Reabrir LUDEX sin conexión y confirmar que las funciones locales de entrenamiento siguen disponibles.

Las pruebas de transacción de Supabase se han ejecutado dentro de una transacción revertida. Los puntos de esta lista requieren comprobación de interfaz con dos cuentas de prueba.
