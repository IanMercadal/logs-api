// Estos valores tienen prioridad sobre .env. La base de datos es siempre
// logs_test: las pruebas borran su tabla y nunca deben tocar la de desarrollo.
process.env.DB_NAME = 'logs_test';
process.env.API_KEYS = 'key-tienda:tienda,key-reservas:reservas';
process.env.BACKOFFICE_USER = 'admin';
process.env.BACKOFFICE_PASSWORD = 'test-password';
