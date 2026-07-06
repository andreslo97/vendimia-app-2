# Recuperacion asistida de contrasena

Este flujo reemplaza la recuperacion por correo o SMS desde la pantalla `Olvide mi contrasena`.

## Funcionamiento

1. El usuario ingresa el correo registrado.
2. La app crea una solicitud sin revelar si el correo existe.
3. Los usuarios con `profiles.role = 'super_admin'` reciben una notificacion push.
4. El administrador abre `Mas > Panel admin > Recuperar contrasenas`.
5. El administrador verifica la identidad de la persona por un canal confiable.
6. Al aprobar, la Edge Function genera un codigo temporal de 8 digitos.
7. El administrador entrega el codigo a la persona verificada.
8. La persona ingresa el codigo y define directamente su nueva contrasena.

El administrador nunca puede ver la contrasena. El codigo:

- Se guarda solamente como hash.
- Vence despues de 30 minutos.
- Solo sirve para una solicitud.
- Admite maximo cinco intentos.
- Se elimina al completar el cambio.

## 1. Crear la base de datos

Ejecuta una sola vez en Supabase SQL Editor o Navicat:

```text
docs/assisted_password_recovery.sql
```

## 2. Desplegar la Edge Function

Desde la raiz del repositorio:

```bash
npx supabase link --project-ref lbjdecghlbpmvwdbpsth
npx supabase functions deploy assisted-password-recovery --no-verify-jwt
```

La opcion `--no-verify-jwt` es necesaria porque una persona que olvido su contrasena no tiene una sesion activa. La funcion valida internamente que las acciones de aprobar y rechazar solo sean ejecutadas por un `super_admin`.

No debes agregar `SUPABASE_SERVICE_ROLE_KEY` a la app. Supabase la proporciona automaticamente dentro del entorno seguro de Edge Functions.

## 3. Probar

1. Usa una cuenta real que tenga correo en `public.profiles`.
2. Cierra sesion.
3. Pulsa `Olvidaste tu contrasena`.
4. Envia la solicitud.
5. Confirma que el `super_admin` reciba la notificacion.
6. Aprueba la solicitud desde el panel y copia el codigo.
7. Ingresa el codigo y una nueva contrasena en el dispositivo del usuario.
8. Confirma que pueda iniciar sesion con la nueva contrasena.

## Seguridad operativa

- El administrador debe verificar identidad antes de marcar la casilla de aprobacion.
- El codigo no debe publicarse en grupos ni canales compartidos.
- Las solicitudes quedan registradas en `password_recovery_requests`.
- Las aprobaciones y rechazos quedan registradas en `admin_audit_logs`.
- Los cambios exitosos quedan registrados en `profile_change_logs`.
- Se permiten como maximo tres solicitudes por cuenta cada 24 horas.
