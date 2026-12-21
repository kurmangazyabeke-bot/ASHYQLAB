import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { query, limited, ready } from '../server/db.js';
import {
  api, currentUser, publicUser, establishSession, setSessionCookie,
  revokeSession, hash, hashPassword, verifyPassword, failure, isAdminUser
} from '../server/security.js';
import {
  ADMIN_LOGIN, HOSTED_ADMIN_ID, LOCAL_ADMIN_ID, LOCAL_ADMIN_NAME,
  IZBASAR_ADMIN_LOGIN, hostedAdminEnabled, isReservedAdminEmail, localAdminAllowed
} from '../server/local-admin.js';
import { updateProfile } from '../server/profile.js';
import { isEmailDeliveryConfigured, sendOtpEmail } from '../server/mailer.js';
import {
  FREE_INITIAL_CREDITS, currentMonthKey, syncUserCredits,
  claimInstagramBonus, formatCreditSummary, getCreditHistory
} from '../server/credits.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function generateOtpCode() {
  return String(randomInt(100000, 1000000));
}

function hashOtp(challengeId, code) {
  return hash(`ashyq-otp:${challengeId}:${code}`);
}

function normalizeLang(value) {
  const lang = String(value || '').trim().toLowerCase();
  return ['kk', 'ru', 'en'].includes(lang) ? lang : 'kk';
}

async function createAndSendOtp({ purpose, email, userId = null, payload = {}, lang, req }) {
  await limited('otp-email:' + hash(email), 8, 900000);
  const now = Date.now();
  const challengeId = randomUUID();
  const code = generateOtpCode();
  const codeHash = hashOtp(challengeId, code);
  const expiresAt = now + OTP_TTL_MS;
  const resendAfter = now + OTP_RESEND_COOLDOWN_MS;

  await query('DELETE FROM ashyq_email_otps WHERE (email=$1 AND purpose=$2) OR expires_at<$3', [email, purpose, now]);
  await query(
    `INSERT INTO ashyq_email_otps(id,purpose,email,user_id,code_hash,payload,attempts,resend_after,expires_at,created_at)
     VALUES($1,$2,$3,$4,$5,$6::jsonb,0,$7,$8,$9)`,
    [challengeId, purpose, email, userId, codeHash, JSON.stringify(payload), resendAfter, expiresAt, now]
  );

  try {
    const sent = await sendOtpEmail({ to: email, code, purpose, lang, req });
    return {
      requiresOtp: true,
      purpose,
      challengeId,
      email,
      expiresIn: Math.floor(OTP_TTL_MS / 1000),
      resendAfter: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      delivery: sent.delivery,
      ...(sent.devCode ? { devCode: sent.devCode } : {})
    };
  } catch (error) {
    await query('DELETE FROM ashyq_email_otps WHERE id=$1', [challengeId]).catch(() => {});
    throw error;
  }
}

export default api(async (req, res) => {
  if (req.method === 'GET') {
    return res.json({
      googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
      emailOtpRequired: true,
      emailDeliveryConfigured: isEmailDeliveryConfigured()
    });
  }

  const { action } = req.body;
  if (action === 'session') {
    const rawUser = await currentUser(req, false);
    const user = rawUser ? await syncUserCredits(rawUser) : null;
    return res.json({ user: user ? publicUser(user) : null });
  }
  if (action === 'credits') {
    const user = await syncUserCredits(await currentUser(req));
    return res.json({
      credits: formatCreditSummary(user),
      history: await getCreditHistory(user, 20)
    });
  }
  if (action === 'claim_instagram_bonus') {
    const user = await currentUser(req);
    const result = await claimInstagramBonus(user);
    return res.json(result);
  }
  if (action === 'logout') {
    await revokeSession(req);
    setSessionCookie(res, '', 0);
    return res.json({ ok: true });
  }
  if (action === 'profile') {
    return res.json({ user: await updateProfile(await currentUser(req), req.body) });
  }

  await ready();
  await limited('auth:' + hash(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown'), 40, 900000);

  const lang = normalizeLang(req.body.lang);
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  // Admin account AYALI signs in directly without OTP
  if (action === 'login' && email === ADMIN_LOGIN) {
    const hosted = hostedAdminEnabled();
    const accepted = password.length >= 8 && password.length <= 128 && (hosted
      ? await verifyPassword(password, process.env.ASHYQ_ADMIN_PASSWORD_HASH)
      : localAdminAllowed(req) && timingSafeEqual(
        Buffer.from(hash(password), 'hex'), Buffer.from(hash(process.env.ASHYQ_LOCAL_ADMIN_PASSWORD), 'hex')
      ));
    if (!accepted) throw failure(401, 'Неверный логин или пароль.');
    const [admin] = await query(
      `INSERT INTO ashyq_users(id,email,name,created_at,email_verified) VALUES($1,$2,$3,$4,TRUE)
       ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email_verified=TRUE RETURNING *`,
      [hosted ? HOSTED_ADMIN_ID : LOCAL_ADMIN_ID, hosted ? 'ayali@ashyqlab.invalid' : 'ayali@localhost', LOCAL_ADMIN_NAME, Date.now()]
    );
    return res.json({ user: await establishSession(admin, res) });
  }

  // Official Google OAuth 2.0 (Google Identity Services ID token verification)
  if (action === 'google_auth') {
    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!googleClientId) {
      throw failure(503, 'Вход через Google пока не настроен. Добавьте GOOGLE_CLIENT_ID на сервере.');
    }
    const idToken = String(req.body.credential || '').trim();
    if (!idToken) throw failure(400, 'Отсутствует токен Google.');
    let payload;
    try {
      const ticket = await new OAuth2Client(googleClientId).verifyIdToken({
        idToken,
        audience: googleClientId
      });
      payload = ticket.getPayload();
    } catch {
      throw failure(401, 'Не удалось подтвердить Google-аккаунт.');
    }
    if (!payload?.email || !payload?.sub || !payload?.email_verified) {
      throw failure(401, 'Подтвердите электронную почту в Google.');
    }
    const googleEmail = String(payload.email).trim().toLowerCase();
    if (isReservedAdminEmail(googleEmail)) {
      throw failure(400, 'Для аккаунта администратора используйте вход по паролю.');
    }
    const picture = /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(String(payload.picture || ''))
      ? String(payload.picture) : '';
    const existing = (await query(
      'SELECT * FROM ashyq_users WHERE google_sub=$1 OR email=$2 LIMIT 1',
      [payload.sub, googleEmail]
    ))[0];
    if (existing) {
      if (existing.google_sub && existing.google_sub !== payload.sub) {
        throw failure(409, 'Этот адрес уже привязан к другому Google-аккаунту.');
      }
      const [linked] = await query(
        `UPDATE ashyq_users
         SET google_sub=$1,
             email_verified=TRUE,
             profile=CASE WHEN COALESCE(profile->>'avatar','')='' AND $2<>'' THEN profile || jsonb_build_object('avatar',$2) ELSE profile END
         WHERE id=$3 RETURNING *`,
        [payload.sub, picture, existing.id]
      );
      const synced = await syncUserCredits(linked);
      return res.json({ user: await establishSession(synced, res), isNewUser: false });
    }
    const displayName = String(payload.name || googleEmail.split('@')[0] || 'AshyqLab').trim().slice(0, 100);
    const nowMs = Date.now();
    const [created] = await query(
      `INSERT INTO ashyq_users(id,email,name,google_sub,profile,created_at,email_verified,credits,credits_refill_month,instagram_bonus_claimed)
       VALUES($1,$2,$3,$4,$5::jsonb,$6,TRUE,$7,$8,FALSE) RETURNING *`,
      [randomUUID(), googleEmail, displayName, payload.sub, JSON.stringify(picture ? { avatar: picture } : {}), nowMs, FREE_INITIAL_CREDITS, currentMonthKey(nowMs)]
    );
    await query(
      `INSERT INTO ashyq_credit_ledger(user_id,delta,balance_after,reason,meta,created_at)
       VALUES($1,$2,$2,'registration_bonus','{"provider":"google"}'::jsonb,$3)`,
      [created.id, FREE_INITIAL_CREDITS, nowMs]
    ).catch(() => {});
    return res.status(201).json({ user: await establishSession(created, res), isNewUser: true });
  }

  // Verify 6-digit email OTP
  if (action === 'verify_otp') {
    const challengeId = String(req.body.challengeId || '').trim();
    const code = String(req.body.code || '').replace(/\s+/g, '');
    if (!challengeId || challengeId.length > 128) throw failure(400, 'Некорректная сессия подтверждения.');
    if (!/^\d{6}$/.test(code)) throw failure(400, 'Введите 6-значный код подтверждения.');

    const [row] = await query('SELECT * FROM ashyq_email_otps WHERE id=$1', [challengeId]);
    if (!row) throw failure(400, 'Код подтверждения не найден или уже использован. Запросите новый код.');

    const now = Date.now();
    if (now > Number(row.expires_at)) {
      await query('DELETE FROM ashyq_email_otps WHERE id=$1', [challengeId]);
      throw failure(400, 'Срок действия кода истёк. Запросите новый код.');
    }
    if (Number(row.attempts) >= OTP_MAX_ATTEMPTS) {
      await query('DELETE FROM ashyq_email_otps WHERE id=$1', [challengeId]);
      throw failure(429, 'Превышено число попыток. Запросите новый код.');
    }

    const expected = Buffer.from(row.code_hash, 'hex');
    const actual = Buffer.from(hashOtp(row.id, code), 'hex');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      const nextAttempts = Number(row.attempts) + 1;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        await query('DELETE FROM ashyq_email_otps WHERE id=$1', [challengeId]);
        throw failure(429, 'Неверный код. Превышено число попыток — запросите новый код.');
      }
      await query('UPDATE ashyq_email_otps SET attempts=$1 WHERE id=$2', [nextAttempts, challengeId]);
      throw failure(400, 'Неверный код подтверждения.');
    }

    const [consumed] = await query('DELETE FROM ashyq_email_otps WHERE id=$1 RETURNING *', [challengeId]);
    if (!consumed) throw failure(400, 'Код уже использован.');

    if (consumed.purpose === 'register') {
      const data = consumed.payload || {};
      let user;
      try {
        user = (await query(
          `INSERT INTO ashyq_users(id,email,name,password_hash,profile,created_at,email_verified,credits,credits_refill_month,instagram_bonus_claimed)
           VALUES($1,$2,$3,$4,$5::jsonb,$6,TRUE,$7,$8,FALSE) RETURNING *`,
          [randomUUID(), consumed.email, data.name, data.passwordHash, JSON.stringify(data.profile || {}), now, FREE_INITIAL_CREDITS, currentMonthKey(now)]
        ))[0];
        await query(
          `INSERT INTO ashyq_credit_ledger(user_id,delta,balance_after,reason,meta,created_at)
           VALUES($1,$2,$2,'registration_bonus','{"provider":"email"}'::jsonb,$3)`,
          [user.id, FREE_INITIAL_CREDITS, now]
        ).catch(() => {});
      } catch (error) {
        if (error.code === '23505') throw failure(409, 'Этот адрес уже зарегистрирован. Войдите в аккаунт.');
        throw error;
      }
      return res.status(201).json({ user: await establishSession(user, res) });
    }

    if (consumed.purpose === 'login') {
      const [user] = await query(
        'UPDATE ashyq_users SET email_verified=TRUE WHERE id=$1 RETURNING *',
        [consumed.user_id]
      );
      if (!user) throw failure(401, 'Аккаунт не найден.');
      const synced = await syncUserCredits(user);
      return res.json({ user: await establishSession(synced, res) });
    }

    throw failure(400, 'Неизвестный тип подтверждения.');
  }

  // Resend 6-digit email OTP
  if (action === 'resend_otp') {
    const challengeId = String(req.body.challengeId || '').trim();
    if (!challengeId || challengeId.length > 128) throw failure(400, 'Некорректная сессия подтверждения.');
    const [row] = await query('SELECT * FROM ashyq_email_otps WHERE id=$1', [challengeId]);
    const now = Date.now();
    if (!row || now > Number(row.expires_at)) {
      if (row) await query('DELETE FROM ashyq_email_otps WHERE id=$1', [challengeId]);
      throw failure(400, 'Сессия подтверждения истекла. Заполните форму заново.');
    }
    if (now < Number(row.resend_after)) {
      const waitSec = Math.ceil((Number(row.resend_after) - now) / 1000);
      throw failure(429, `Повторная отправка доступна через ${waitSec} с.`);
    }

    await limited('otp-email:' + hash(row.email), 8, 900000);
    const code = generateOtpCode();
    const sent = await sendOtpEmail({ to: row.email, code, purpose: row.purpose, lang, req });
    const nextExpires = now + OTP_TTL_MS;
    const nextResend = now + OTP_RESEND_COOLDOWN_MS;
    await query(
      'UPDATE ashyq_email_otps SET code_hash=$1,attempts=0,resend_after=$2,expires_at=$3 WHERE id=$4',
      [hashOtp(row.id, code), nextResend, nextExpires, row.id]
    );
    return res.json({
      ok: true,
      requiresOtp: true,
      purpose: row.purpose,
      challengeId: row.id,
      email: row.email,
      expiresIn: Math.floor(OTP_TTL_MS / 1000),
      resendAfter: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      delivery: sent.delivery,
      ...(sent.devCode ? { devCode: sent.devCode } : {})
    });
  }

  if (isReservedAdminEmail(email) && !(action === 'login' && email === IZBASAR_ADMIN_LOGIN)) {
    throw failure(400, 'Этот адрес зарезервирован.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw failure(400, 'Введите корректную электронную почту.');
  }
  if (password.length < 8 || password.length > 128) {
    throw failure(400, 'Пароль должен содержать от 8 до 128 символов.');
  }

  if (action === 'register') {
    const name = String(req.body.name || '').trim().slice(0, 100);
    if (name.length < 2) throw failure(400, 'Укажите имя.');
    const existing = (await query('SELECT id FROM ashyq_users WHERE email=$1', [email]))[0];
    if (existing) throw failure(409, 'Этот адрес уже зарегистрирован. Войдите в аккаунт.');

    const passwordHash = await hashPassword(password);
    const profile = {
      school: String(req.body.school || '').slice(0, 160),
      subject: String(req.body.subject || '').slice(0, 80)
    };
    const otpResult = await createAndSendOtp({
      purpose: 'register',
      email,
      payload: { name, passwordHash, profile },
      lang,
      req
    });
    return res.json(otpResult);
  }

  if (action === 'login') {
    const user = (await query('SELECT * FROM ashyq_users WHERE email=$1', [email]))[0];
    const dummy = 'scrypt$00000000000000000000000000000000$' + '00'.repeat(64);
    const valid = await verifyPassword(password, user?.password_hash || dummy);
    if (!user || !valid) {
      if (user && !user.password_hash && user.google_sub) {
        throw failure(401, 'Этот аккаунт создан через Google. Войдите с помощью кнопки Google.');
      }
      throw failure(401, 'Неверная почта или пароль.');
    }
    if (user.blocked_at) throw failure(403, 'Аккаунт заблокирован.');

    // Admin accounts (including IZBASAR_ADMIN_LOGIN) sign in directly without OTP
    if (isAdminUser(user)) {
      return res.json({ user: await establishSession(user, res) });
    }

    const otpResult = await createAndSendOtp({
      purpose: 'login',
      email: user.email,
      userId: user.id,
      lang,
      req
    });
    return res.json(otpResult);
  }

  throw failure(400, 'Неизвестное действие.');
});
