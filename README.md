# Inventario — TechDistribution

Sistema de Inventario de la plataforma interna de TechDistribution. Administra el
catálogo de productos, las existencias con auditoría de cada corrección y los
indicadores del almacén. Es uno de los tres sistemas de la plataforma, junto con
Administración (usuarios, roles e inicio de sesión) y Compras (órdenes de compra).

## Objetivo

Que el equipo de almacén mantenga un catálogo confiable y conozca en todo momento
cuántas unidades hay de cada producto, quién cambió una existencia, cuándo y por qué.
Compras consume el catálogo para armar sus órdenes sin consultar a Inventario en cada
operación.

## Módulos

| Módulo | Alcance |
| --- | --- |
| Catálogo de productos | Alta, consulta, edición, desactivación y reactivación. El SKU es único y se guarda en mayúsculas |
| Existencias | Correcciones por conteo, entrada o salida con motivo obligatorio y control de versión |
| Auditoría | Historial inmutable de cada cambio de existencia: actor, stock anterior y nuevo, motivo y `requestId` |
| Indicadores | Totales, productos activos/inactivos, agotados, unidades y reabastecimiento por umbral |
| Mi cuenta | Datos del usuario, asignaciones y cambio de su contraseña |

## Roles

La autenticación es centralizada en el sistema de Administración. Inventario valida
el token JWT de cada petición sin consultar a Auth y solo admite el sistema
`INVENTORY`.

| Rol | Permisos en Inventario |
| --- | --- |
| `ADMIN` | Todas las operaciones del catálogo y existencias |
| `INVENTORY_MANAGER` | Todas las operaciones del catálogo y existencias |
| `PURCHASES_AGENT` | Sin acceso |

## Datos

Inventario es dueño de su propia base MySQL. Ningún otro sistema escribe en ella.

| Dato | Propietario | Cómo llega a Inventario |
| --- | --- | --- |
| Productos y existencias | Inventario | CRUD propio |
| Historial de existencias | Inventario | Se genera con cada corrección |
| Usuarios (nombre, estado, asignaciones) | Administración | Proyección local alimentada por Kafka; sin contraseñas |

Cada alta o cambio de producto se publica en Kafka (`inventory.products.events`) para
que Compras mantenga su propia copia del catálogo.

## Dependencias con otros sistemas

- **Administración:** emite los tokens, publica los usuarios en `auth.users.events` y
  opera Kafka y el proxy HTTPS compartido. Debe desplegarse antes que Inventario.
- **Compras:** consume los eventos de producto. Inventario no depende de Compras.
