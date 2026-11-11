export const LOCAL_ADMIN_ID = 'ashyq-local-admin';
export const LOCAL_ADMIN_NAME = 'AYALI';
export const HOSTED_ADMIN_ID = 'ashyq-hosted-admin';
export const ADMIN_IDS = [LOCAL_ADMIN_ID, HOSTED_ADMIN_ID];

export function hostedAdminEnabled() {
  return Boolean(process.env.ASHYQ_ADMIN_PASSWORD_HASH)
    && Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

export function localAdminEnabled() {
  return Boolean(process.env.ASHYQ_LOCAL_ADMIN_PASSWORD)
    && !process.env.VERCEL && process.env.NODE_ENV !== 'production';
}

export function localAdminAllowed(req) {
  return localAdminEnabled()
    && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress)
    && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(req.headers.host || '')
    && !req.headers.forwarded && !req.headers['x-forwarded-for'] && !req.headers['x-forwarded-host'];
}
