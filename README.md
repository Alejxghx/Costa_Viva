# Costa Viva 2.0

Radar ciudadano para reportar y dar seguimiento a incidencias costeras en San Jacinto, San Alejo y San Clemente, Manabí.

## Tecnologías

- React 19 + Vite
- React Router para navegación por secciones
- Framer Motion para transiciones y animaciones con soporte de movimiento reducido
- Lucide React para iconografía
- Supabase Database (Postgres + RLS) para leer y registrar reportes
- Firebase Hosting para publicación web

## Desarrollo local

```powershell
npm install
npm run dev
```

Para generar y previsualizar el sitio de producción:

```powershell
npm run build
npm run preview
```

## Supabase

El proyecto configurado es `tytvvqbowexbkrtmitmc`. La URL y la clave pública se cargan desde `public/supabase-config.js`. La aplicación usa la tabla `coastal_reports` para leer incidencias y crear nuevas. El esquema y las políticas RLS están en [`supabase/setup.sql`](supabase/setup.sql); solo se aceptan reportes ciudadanos pendientes y no se solicitan datos personales.

La clave incluida es una publishable key para cliente. Nunca se debe colocar una clave `service_role` o una secret key en el frontend. Si Supabase no responde, la interfaz informa que usa datos de demostración y conserva los reportes locales en el dispositivo.

## Firebase Hosting

`firebase.json` y `.firebaserc` configuran el sitio `costa-viva-1a1c7` para publicar la carpeta `dist/`. El rewrite conserva la navegación de React Router al abrir rutas directamente.

## Límites del producto

- Los reportes de muestra se identifican como demostración y no se presentan como observaciones reales.
- El mapa usa ubicaciones aproximadas.
- La interfaz no reemplaza alertas oficiales ni servicios de emergencia.
- Costa Viva no envía ni reemplaza una entrega del Builder Day.
