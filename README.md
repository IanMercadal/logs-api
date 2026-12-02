# Logs API

API que guarda los logs de otras aplicaciones, más un BackOffice sencillo para consultarlos. Hecha con NestJS, TypeORM y MySQL.

- Cada app **guarda** y **lee solo sus propios logs** con su API key.
- El **BackOffice** permite leer y filtrar los logs de todas las apps.

```
 App externa (backend)                  Navegador
      │  x-api-key                           │  usuario + contraseña
      ├─ POST /ingest/logs                   ├─ GET /backoffice
      ├─ GET  /logs                          └─ GET /backoffice/api/...
      └─ GET  /logs/:id                              │
                    └────────► LogsService ◄─────────┘
                                    │
                                  MySQL
```

## Puesta en marcha

Necesitas Node.js 24 y MySQL 8, con una base de datos vacía (por ejemplo `logs`).

```bash
npm install
cp .env.example .env     # y cambia claves y contraseñas
npm run migration:run    # crea la tabla
npm run start:dev
```

- API: `http://localhost:3000`
- BackOffice: `http://localhost:3000/backoffice`
- Swagger: `http://localhost:3000/docs`

## Configuración

| Variable                                                  | Uso                                                |
| --------------------------------------------------------- | -------------------------------------------------- |
| `PORT`                                                    | Puerto de la API (3000 por defecto)                |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a MySQL                                   |
| `API_KEYS`                                                | Claves por app: `clave1:app1,clave2:app2`          |
| `BACKOFFICE_USER`, `BACKOFFICE_PASSWORD`                  | Acceso al BackOffice; si faltan, la API no arranca |

Para añadir una app, agrega su par `clave:app` a `API_KEYS` y reinicia.

## Uso desde otra app

Guardar un log (solo `action` es obligatorio):

```bash
curl -X POST http://localhost:3000/ingest/logs \
  -H "x-api-key: cambiame-tienda" \
  -H "Content-Type: application/json" \
  -d '{"action":"product.update","userId":"42","entity":"product","entityId":"7","details":{"price":20}}'
```

Leer los propios:

```bash
curl "http://localhost:3000/logs?action=product.&limit=10" -H "x-api-key: cambiame-tienda"
```

Filtros: `userId`, `action` (prefijo), `entity`, `entityId`, `from`, `to`, `page` y `limit` (máximo 100). Las fechas son ISO: `2026-12-02` (00:00 UTC) o `2026-12-02T10:00:00Z`.

Para que un fallo del servicio de logs no afecte a tu app:

```js
async function saveLog(log) {
  try {
    await fetch(`${process.env.LOGS_URL}/ingest/logs`, {
      method: 'POST',
      headers: {
        'x-api-key': process.env.LOGS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(log),
      signal: AbortSignal.timeout(1000),
    });
  } catch {
    // Perder un log es preferible a romper la petición
  }
}
```

## Seguridad

- La API key debe estar **solo en el backend** de cada app: permite guardar y leer.
- No envíes contraseñas, tokens ni datos sensibles en `details`.
- El BackOffice usa HTTP Basic: publícalo siempre con HTTPS.
- Hay un límite de 100 peticiones por minuto, por IP y por ruta.

## Pruebas

```bash
npm test           # unitarias, sin base de datos
npm run test:e2e   # necesita MySQL y una base de datos llamada logs_test
```

Las e2e usan siempre `logs_test` y **borran su tabla `logs`** al empezar. También hay una colección de Postman: ajusta sus variables a tu `.env` y ejecútala completa y en orden.

## Si creciera

Pensado para pocos proyectos con poco tráfico. Con más volumen añadiría ingesta por lotes, paginación por cursor, retención automática y una cola.
