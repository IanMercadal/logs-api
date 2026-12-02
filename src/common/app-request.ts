import type { Request } from 'express';

/** Petición ya autenticada con API key: sourceApp es la app dueña de la clave. */
export interface AppRequest extends Request {
  sourceApp: string;
}
