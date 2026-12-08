# Servidor de Inventario

API de catálogo y existencias. Spring Boot 4.1, Java 21 y MySQL 8 con migraciones
Flyway. Publica eventos de producto hacia Kafka y mantiene una proyección local de
los usuarios que publica Auth.

## Requisitos

- JDK 21 o posterior compatible (compila con `--release 21`). No se requiere Maven
  global: el repositorio incluye Maven Wrapper.
- Docker, para MySQL en desarrollo y para Testcontainers en las pruebas.

## Ejecución local

```bash
cp .env.example .env                   # ajustar JWT_SECRET al mismo valor que Auth
./mvnw spring-boot:run                 # Windows: mvnw.cmd spring-boot:run
```

Spring lee `.env` del directorio `server/` (`spring.config.import`); las variables de
entorno reales tienen prioridad. El arranque falla si `JWT_SECRET` falta, es el
valor de ejemplo o mide menos de 32 bytes.

| Variable | Defecto | Uso |
| --- | --- | --- |
| `PORT` | 8081 | Puerto HTTP |
| `DOCS_ENABLED` | true | OpenAPI y Swagger; `false` en producción |
| `DB_URL` | — | URL JDBC completa (por ejemplo, con TLS); si se define, reemplaza a `DB_HOST`, `DB_PORT` y `DB_NAME` |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | 127.0.0.1, 3306, inventory_db | MySQL propio |
| `DB_USER`, `DB_PASSWORD`, `DB_POOL_MAX` | inventory_user, inventory_password, 10 | Credenciales y pool |
| `JWT_SECRET` | — (obligatorio) | Mismo secreto que Auth y Compras |
| `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_MAX_TTL_SECONDS` | techdistribution-auth, techdistribution-api, 900 | Deben coincidir con Auth |
| `KAFKA_BOOTSTRAP_SERVERS` | 127.0.0.1:9092 | Broker de Kafka |
| `OUTBOX_PUBLISHER_ENABLED` | true | Con `false` los eventos esperan en `outbox_events` |
| `OUTBOX_POLL_INTERVAL_MS` | 1000 | Frecuencia del publicador |
| `USERS_CONSUMER_ENABLED` | true | Consumidor de usuarios de Auth |
| `USERS_CONSUMER_AUTO_OFFSET_RESET` | earliest | Solo para un grupo nuevo (bootstrap) |

## Pruebas

```bash
./mvnw -B -ntp verify                  # Windows: mvnw.cmd -B -ntp verify
```
