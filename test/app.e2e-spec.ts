import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/app.setup';
import { CreateLogs1794158106487 } from './../src/database/migrations/1794158106487-CreateLogs';

interface LogBody {
  id: string;
  app: string;
  createdAt: string;
}
interface ListBody {
  items: LogBody[];
  total: number;
}

describe('Logs API (e2e)', () => {
  let app: INestApplication<App>;
  let tiendaLog: LogBody;

  const post = (key: string, body: object) =>
    request(app.getHttpServer())
      .post('/ingest/logs')
      .set('x-api-key', key)
      .send(body);
  const get = (path: string, key: string) =>
    request(app.getHttpServer()).get(path).set('x-api-key', key);
  const backoffice = (path: string) =>
    request(app.getHttpServer())
      .get(`/backoffice${path}`)
      .auth('admin', 'test-password');
  const apps = (body: unknown) => (body as ListBody).items.map((l) => l.app);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();

    const db = app.get(DataSource);
    if (db.options.database !== 'logs_test') throw new Error('BD inesperada');
    await db.query('DROP TABLE IF EXISTS `logs`');
    const runner = db.createQueryRunner();
    await new CreateLogs1794158106487().up(runner);
    await runner.release();

    const log = { action: 'user_role.update', entity: 'user', entityId: '1' };
    tiendaLog = (await post('key-tienda', log).expect(201)).body as LogBody;
    await post('key-tienda', { action: 'userXrole.update' }).expect(400);
    await post('key-tienda', { action: 'user1role.update' }).expect(201);
    await post('key-reservas', log).expect(201);
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('apps externas', () => {
    it('la clave decide la app', () => {
      expect(tiendaLog.app).toBe('tienda');
    });

    it('no se puede enviar la app en el cuerpo', () =>
      post('key-tienda', { action: 'a.b', app: 'reservas' }).expect(400));

    it.each(['/logs', '/logs/1'])(
      '%s sin clave válida da 401',
      async (path) => {
        await request(app.getHttpServer()).get(path).expect(401);
        await get(path, 'otra').expect(401);
      },
    );

    it('cada app lista solo sus logs', async () => {
      const tienda = await get('/logs', 'key-tienda').expect(200);
      const reservas = await get('/logs', 'key-reservas').expect(200);
      expect(apps(tienda.body)).toEqual(['tienda', 'tienda']);
      expect(apps(reservas.body)).toEqual(['reservas']);
    });

    it('no se puede pedir otra app con un filtro', () =>
      get('/logs?app=reservas', 'key-tienda').expect(400));

    it('el detalle de otra app da 404', async () => {
      await get(`/logs/${tiendaLog.id}`, 'key-tienda').expect(200);
      await get(`/logs/${tiendaLog.id}`, 'key-reservas').expect(404);
    });

    it('el guion bajo de action no es un comodín', async () => {
      const res = await get('/logs?action=user_role', 'key-tienda').expect(200);
      expect((res.body as ListBody).total).toBe(1);
    });

    it('filtra por fecha ISO con zona horaria', async () => {
      const at = new Date(tiendaLog.createdAt).getTime();
      const iso = (ms: number) => new Date(at + ms).toISOString();
      const total = async (query: string) =>
        (
          (await get(`/logs?entityId=1&${query}`, 'key-tienda').expect(200))
            .body as ListBody
        ).total;
      expect(await total(`from=${iso(-1000)}&to=${iso(1000)}`)).toBe(1);
      expect(await total(`from=${iso(1000)}`)).toBe(0);
      expect(await total(`to=${iso(-1000)}`)).toBe(0);
    });

    it.each(['ayer', '2026', '2026-99-99', '2026-01-01T99'])(
      'la fecha %s da 400',
      (date) => get(`/logs?from=${date}`, 'key-tienda').expect(400),
    );
  });

  describe('BackOffice', () => {
    it.each(['', '/app.js', '/styles.css', '/api/apps', '/api/logs'])(
      '/backoffice%s pide usuario y contraseña',
      async (path) => {
        const res = await request(app.getHttpServer())
          .get(`/backoffice${path}`)
          .expect(401);
        expect(res.headers['www-authenticate']).toContain('Basic');
        await request(app.getHttpServer())
          .get(`/backoffice${path}`)
          .auth('admin', 'mala')
          .expect(401);
      },
    );

    it('una clave de app no da acceso', () =>
      get('/backoffice/api/logs', 'key-tienda').expect(401));

    it('sirve la página y sus archivos', async () => {
      const page = await backoffice('').expect(200);
      expect(page.text).toContain('Logs BackOffice');
      await backoffice('/app.js').expect(200);
      await backoffice('/styles.css').expect(200);
    });

    it('ve todas las apps y puede filtrar por una', async () => {
      const all = await backoffice('/api/logs').expect(200);
      expect((all.body as ListBody).total).toBe(3);
      const one = await backoffice('/api/logs?app=reservas').expect(200);
      expect(apps(one.body)).toEqual(['reservas']);
      await backoffice('/api/apps').expect(200, ['reservas', 'tienda']);
    });
  });
});
