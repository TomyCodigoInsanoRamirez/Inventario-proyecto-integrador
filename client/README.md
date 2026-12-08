# Cliente web de Inventario

Aplicación de almacén en React 19, Vite y TypeScript. En producción el proxy HTTPS la
publica bajo `/front-2/`; en desarrollo Vite la sirve desde la raíz. Requiere
Node 24 y npm 11.

## Desarrollo

```bash
npm ci
npm run dev        # http://localhost:5174/
```

Vite redirige `/api-1` a Auth (`127.0.0.1:3001`) y `/api-2` al servidor de
Inventario (`127.0.0.1:8081`), traduciéndolos a `/api/auth` y `/api/inventory`. Para usar otros destinos, copiar `.env.example` a
`.env` y ajustar `AUTH_PROXY_TARGET` e `INVENTORY_PROXY_TARGET`. El inicio de sesión
necesita el servidor de Auth del sistema de Administración.

## Funcionalidad

- Resumen con indicadores, catálogo paginado con búsqueda por SKU/nombre y filtros en la URL.
- Alta, detalle, edición, desactivación y reactivación con confirmación.
- Ajustes por conteo, entrada o salida, con existencia final, motivo y versión.
- Historial paginado con actor, stock anterior/nuevo, diferencia y `requestId`.
- Reabastecimiento: catálogo por umbral de stock, SKU exacto y orden configurable.
- Mi cuenta: nombre, asignaciones y cambio de la contraseña central con cierre de las sesiones.
- Errores de SKU y versión accionables; sin escrituras ni tokens persistidos offline.

La identidad visual está orientada al almacén: fondo cálido claro, verde bosque
(`#245b43`), acentos ámbar y controles táctiles amplios. Los colores semánticos se
declaran en `src/app/globals.css`.

## Sesión

La sesión usa exclusivamente el JWT de `INVENTORY` en memoria, las cookies
`td_refresh_inventory` (HttpOnly) y `td_csrf_inventory`, el Web Lock
`techdistribution-auth-refresh-inventory` y el BroadcastChannel
`techdistribution-session-inventory`. No se almacenan tokens en Web Storage ni se
comparte la sesión con los clientes de otros sistemas.

## PWA

El manifest y el service worker viven bajo `/front-2/` en producción y bajo `/`
en desarrollo, con caché `td-inventory`. Para instalarla, abrir la app sobre HTTPS y
usar la opción de instalación del navegador. Sin conexión se muestra la página de
recuperación; los ajustes requieren conexión.

## Validación

```bash
npm run format:check
npm run lint
npm run typecheck
npm test           # Vitest
npm run test:e2e   # build + Playwright con API simulado
```
