import { ConfigService } from '@nestjs/config';
import { BasicAuthGuard } from './basic-auth.guard';

describe('BasicAuthGuard', () => {
  it.each([
    {},
    { BACKOFFICE_USER: 'admin' },
    { BACKOFFICE_USER: 'admin', BACKOFFICE_PASSWORD: '' },
  ])('no arranca sin credenciales completas: %j', (env) => {
    const config = {
      get: (key: string) => (env as Record<string, string>)[key],
    } as ConfigService;
    expect(() => new BasicAuthGuard(config)).toThrow('BACKOFFICE_PASSWORD');
  });
});
