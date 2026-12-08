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

## Estructura

```text
client/                     Aplicación web (React, Vite, PWA) — ver client/README.md
server/                     API, consumidor de usuarios y migraciones (Spring Boot) — ver server/README.md
contracts/events/           Contratos JSON Schema de eventos, idénticos en los tres sistemas
environments/development/   MySQL local para desarrollo
environments/deployment/    Compose de test y prod y ejemplos de sus env-files
tools/                      Herramienta de despliegue por ambiente
deployment.json             Identifica la aplicación y sus carpetas client/server
```

## Desarrollo local

Requisitos: Docker con Compose v2, Node 24 / npm 11 y JDK 21.

```bash
npm run dev:infra                    # MySQL en 127.0.0.1:3306
cd server && cp .env.example .env    # ajustar JWT_SECRET al de Auth
./mvnw spring-boot:run               # API en http://localhost:8081 (Swagger: /docs)
cd ../client && npm ci && npm run dev  # http://localhost:5174/
```

Para iniciar sesión y recibir usuarios se necesitan Auth y Kafka del sistema de
Administración en sus puertos locales (`3001` y `9092`). `npm run dev:infra:down`
detiene MySQL conservando su volumen.

## Despliegue

Test y prod usan el mismo `environments/deployment/compose.yml` con un env-file
distinto, entregado por Jenkins como *Secret file* (`inventory-test-env` e
`inventory-prod-env`). Los ejemplos están en `environments/deployment/`; los valores
reales nunca se versionan.

```bash
TARGET_ENV=test ENV_FILE=/ruta/al/env node tools/deploy.mjs config   # valida sin imprimir secretos
TARGET_ENV=test ENV_FILE=/ruta/al/env node tools/deploy.mjs build    # una imagen a la vez
TARGET_ENV=test ENV_FILE=/ruta/al/env node tools/deploy.mjs up       # espera healthchecks
TARGET_ENV=test ENV_FILE=/ruta/al/env node tools/deploy.mjs status
TARGET_ENV=test ENV_FILE=/ruta/al/env node tools/deploy.mjs down     # conserva volúmenes
```

| Recurso | Test | Producción |
| --- | --- | --- |
| Proyecto Docker | `td-test-inventory` | `td-prod-inventory` |
| Red web compartida (la crea Administración) | `td-test-web-access` | `td-prod-web-access` |
| Red Kafka compartida (la crea Administración) | `td-test-kafka-events` | `td-prod-kafka-events` |
| Red de entrada del Nginx único (la crea Administración) | `td-ingress`, alias `td-test-inventory` y `td-test-frontend-inventory` | `td-ingress`, alias `td-prod-inventory` y `td-prod-frontend-inventory` |
| MySQL (único para los dos ambientes) | Proyecto `td-mysql`, red interna `td-mysql`; base `inventory_db_test` y usuario `inventory_user_test` | El mismo servidor; base `inventory_db_prod` y usuario `inventory_user_prod` |

Ningún servicio publica puertos en el host: el único Nginx (Administración prod) envía
`/front-2/` al cliente y `/api-2/` al servidor (traducido a `/api/inventory/`). El `JWT_SECRET` debe ser
el mismo que el de Auth y Compras **dentro del mismo ambiente**.

Inventario despliega el único MySQL (`environments/deployment/compose.mysql.yml`) en
un proyecto Compose aparte, antes de la aplicación. Test solo lo crea si no existe y
nunca lo reinicia; prod aplica los cambios de su definición. `mysql-init` crea la base
y el usuario de cada ambiente, que no pueden acceder a la base del otro. Desplegar,
reconstruir o detener la aplicación no recrea ni detiene MySQL, y los datos viven en el
volumen `td-mysql_mysql_data`. Por eso `MYSQL_ROOT_PASSWORD` debe ser igual en test y
prod, y nunca se ejecuta `down --volumes` sobre `td-mysql`.

## Datos de prueba

Solo en test, después de desplegar: `TARGET_ENV=test ENV_FILE=/ruta node tools/deploy.mjs seed`.
El seed inicia sesión con el ADMIN de test, espera a que su usuario esté proyectado
desde Kafka y crea ocho productos `DEMO-*` (uno inactivo) por la API. Repetirlo no
duplica productos ni restablece existencias ya modificadas. Producción rechaza el
seed: `deploy.mjs` lo bloquea y el pipeline de prod no tiene esa etapa.

Orden de la primera carga del equipo: Administración (ADMIN y usuarios demo) →
Inventario (productos) → Compras (órdenes).

## Jenkins

Dos jobs *Pipeline from SCM* sobre el `Built-In Node` predeterminado (Git, Node 24
y Docker Compose v2, un ejecutor). Los Jenkinsfiles usan `agent any`, por lo que
no requieren una etiqueta personalizada:

| Job | Rama | Script Path | Credencial (*Secret file*) |
| --- | --- | --- | --- |
| Inventario test | `*/test` | `Jenkinsfile.test` | `inventory-test-env` |
| Inventario prod | `*/prod` | `Jenkinsfile.prod` | `inventory-prod-env` |

Cada build etiqueta las imágenes con el ambiente y el SHA, valida el env-file sin
imprimirlo, construye una imagen a la vez, despliega esperando healthchecks y
registra el estado. Solo test carga datos de prueba. Los jobs se disparan con el
webhook de GitHub al fusionar en `test` o `prod`; los PR se validan con GitHub
Actions, nunca con estos jobs. No ejecutar `cleanWs()`: Compose usa archivos del
workspace.

Inventario se despliega después de Administración en cada ambiente: necesita las
redes `td-<env>-web-access` y `td-<env>-kafka-events`, Auth y Kafka. Si aún no
existen, el job falla en `up` y se repite cuando estén listas.

## Flujo de ramas

`main` conserva solo el commit inicial. Cada cambio se hace en una rama `feature/*`
o `fix/*` desde `develop` y entra por PR con el check `application-ci` en verde. Las
entregas se promueven con un PR `develop → test` y, una vez validadas, `test → prod`.
