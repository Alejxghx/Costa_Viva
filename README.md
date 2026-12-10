# Costa Viva 2.0

Plataforma ciudadana para reportar y seguir incidencias costeras en San Jacinto, San Alejo y San Clemente.

## Probar en local

La app es estática y no necesita instalar dependencias. Con Python:

```powershell
python -m http.server 5173 --directory public
```

Abre `http://localhost:5173`.

## Conectar Supabase

1. En el proyecto `Costa Viva` de Supabase, ejecuta [`supabase/setup.sql`](supabase/setup.sql) desde SQL Editor.
2. En **Project Settings → API**, copia la URL del proyecto y su publishable key (o la clave `anon` heredada).
3. Pega esos valores en `public/supabase-config.js`.

La app leerá y escribirá `coastal_reports` usando la API REST de Supabase y guardará las fotos opcionales en el bucket `costa-viva-evidence`. El esquema habilita RLS, permite lectura ciudadana e inserciones pendientes sin recopilar datos personales. No pegues una `service_role` o una secret key en el cliente.

Sin configuración, la app conserva los reportes nuevos en el dispositivo y muestra los datos iniciales con la etiqueta **DEMO**. No indica que estén publicados en Supabase.

## Firebase Hosting

`firebase.json` y `.firebaserc` apuntan al proyecto Firebase `costa-viva-5d11e` (plan Spark). Cuando el repo esté conectado a Firebase Hosting, publica el contenido de `public/`. El despliegue no se ha ejecutado.

## Reglas del Builder Day

- El requisito técnico mínimo es usar de verdad al menos una funcionalidad de Supabase; Costa Viva usa Database para leer y publicar reportes ciudadanos.
- Los reportes de inicio están identificados como datos de demostración.
- La app no sustituye alertas oficiales ni servicios de emergencia. Los boletines costeros se muestran como sin conexión hasta integrar una fuente oficial.
- No se envía ni reemplaza una entrega del evento desde el código.
- Si se reemplazara una entrega, las reglas indican hacerlo antes del minuto 90 y que los votos de la nueva entrega empiezan en cero.

