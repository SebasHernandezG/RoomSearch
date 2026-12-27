import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { URL } from 'node:url';

const configuredOrigin = process.env.ROOMIES_API_ORIGIN;

if (!configuredOrigin) {
  throw new Error('ROOMIES_API_ORIGIN debe contener la URL HTTPS del backend antes de publicar.');
}

const backend = new URL(configuredOrigin);

if (
  backend.protocol !== 'https:' ||
  backend.username ||
  backend.password ||
  backend.pathname !== '/' ||
  backend.search ||
  backend.hash
) {
  throw new Error('ROOMIES_API_ORIGIN debe ser solo un origen HTTPS, sin ruta ni credenciales.');
}

writeFileSync(
  new URL('./dist/_redirects', import.meta.url),
  [
    `/api/* ${backend.origin}/api/:splat 200`,
    `/storage/* ${backend.origin}/storage/:splat 200`,
    '/* /index.html 200',
    '',
  ].join('\n'),
);
