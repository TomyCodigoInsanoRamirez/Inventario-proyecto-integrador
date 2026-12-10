/**
 * Test comparte el dominio de prod: su cliente se publica en /front-2-test/ y llama
 * a /api-N-test/. Vacío en prod y en desarrollo; '-test' en el build de test.
 */
export const ENV_SUFFIX =
  import.meta.env.VITE_ENV_SUFFIX === '-test' ? '-test' : '';

/** Sufijo de cookies, canales y bloqueos, para que test no pise los de prod. */
export const ENV_NAME_SUFFIX = ENV_SUFFIX ? '_test' : '';

/** Convierte /api-N/... en /api-N-test/... cuando el build es de test. */
export function withEnvironmentApiPath(url: string): string {
  return ENV_SUFFIX
    ? url.replace(/^\/api-([123])\//, `/api-$1${ENV_SUFFIX}/`)
    : url;
}
