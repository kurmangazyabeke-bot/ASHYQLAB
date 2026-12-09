import nodemailer from 'nodemailer';
import { failure } from './security.js';

let cachedTransport = null;
let cachedTransportKey = '';

export function isLocalDevRequest(req) {
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') return false;
  const remote = req?.socket?.remoteAddress || '';
  const host = req?.headers?.host || '';
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote)
    && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)
    && !req?.headers?.forwarded
    && !req?.headers?.['x-forwarded-for']
    && !req?.headers?.['x-forwarded-host'];
}

function getSmtpConfig() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = process.env.SMTP_SECURE !== undefined
      ? /^(1|true|yes)$/i.test(String(process.env.SMTP_SECURE))
      : port === 465;
    return {
      host: process.env.SMTP_HOST.trim(),
      port,
      secure,
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS,
      from: (process.env.SMTP_FROM || process.env.EMAIL_FROM || `AshyqLab <${process.env.SMTP_USER.trim()}>`).trim()
    };
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const user = process.env.GMAIL_USER.trim();
    return {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user,
      pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, ''),
      from: (process.env.SMTP_FROM || process.env.EMAIL_FROM || `AshyqLab <${user}>`).trim()
    };
  }
  return null;
}

export function isEmailDeliveryConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() || getSmtpConfig());
}

function buildOtpMessage({ code, purpose, lang }) {
  const locale = ['kk', 'ru', 'en'].includes(lang) ? lang : 'kk';
  const isRegister = purpose === 'register';
  const copy = {
    kk: {
      subject: `AshyqLab — Растау коды: ${code}`,
      title: isRegister ? 'Тіркелуді растаңыз' : 'Аккаунтқа кіруді растаңыз',
      intro: isRegister
        ? 'AshyqLab платформасында аккаунт ашуды аяқтау үшін төмендегі бір реттік кодты енгізіңіз:'
        : 'AshyqLab аккаунтына кіруді растау үшін төмендегі бір реттік кодты енгізіңіз:',
      valid: 'Код 10 минут бойы жарамды. Егер бұл сұрауды сіз жібермеген болсаңыз, хатты елемеңіз.'
    },
    ru: {
      subject: `AshyqLab — Код подтверждения: ${code}`,
      title: isRegister ? 'Подтвердите регистрацию' : 'Подтвердите вход в аккаунт',
      intro: isRegister
        ? 'Чтобы завершить создание аккаунта в AshyqLab, введите одноразовый код подтверждения:'
        : 'Чтобы завершить вход в аккаунт AshyqLab, введите одноразовый код подтверждения:',
      valid: 'Код действителен 10 минут. Если вы не запрашивали этот код, просто проигнорируйте письмо.'
    },
    en: {
      subject: `AshyqLab — Verification code: ${code}`,
      title: isRegister ? 'Confirm your registration' : 'Confirm your sign-in',
      intro: isRegister
        ? 'Enter this one-time code to finish creating your AshyqLab account:'
        : 'Enter this one-time code to sign in to your AshyqLab account:',
      valid: 'This code expires in 10 minutes. If you did not request it, you can safely ignore this email.'
    }
  }[locale];

  const text = `${copy.title}\n\n${copy.intro}\n\n${code}\n\n${copy.valid}\n\nAshyqLab`;
  const html = `<!doctype html>
<html lang="${locale}">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;padding:32px;">
    <div style="font-size:20px;font-weight:800;letter-spacing:-0.04em;margin-bottom:20px;color:#0f172a;">
      Ashyq<span style="color:#e11d48;">Lab</span>
    </div>
    <h1 style="margin:0 0 10px;font-size:22px;line-height:1.25;color:#0f172a;">${copy.title}</h1>
    <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">${copy.intro}</p>
    <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:14px;padding:18px 20px;text-align:center;margin-bottom:22px;">
      <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:0.28em;color:#1e1b4b;padding-left:0.28em;">${code}</span>
    </div>
    <p style="margin:0;font-size:12px;line-height:1.55;color:#64748b;">${copy.valid}</p>
  </div>
</body>
</html>`;

  return { subject: copy.subject, text, html };
}

export async function sendOtpEmail({ to, code, purpose, lang, req }) {
  const { subject, text, html } = buildOtpMessage({ code, purpose, lang });

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const from = (process.env.EMAIL_FROM || 'AshyqLab <onboarding@resend.dev>').trim();
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Resend OTP delivery failed:', response.status, detail.slice(0, 200));
      throw failure(502, 'Не удалось отправить код на электронную почту. Попробуйте позже.');
    }
    return { delivery: 'email' };
  }

  const smtp = getSmtpConfig();
  if (smtp) {
    const transportKey = `${smtp.host}:${smtp.port}:${smtp.secure}:${smtp.user}`;
    if (!cachedTransport || cachedTransportKey !== transportKey) {
      cachedTransport = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 15000
      });
      cachedTransportKey = transportKey;
    }
    try {
      await cachedTransport.sendMail({
        from: smtp.from,
        to,
        subject,
        text,
        html
      });
    } catch (error) {
      console.error('SMTP OTP delivery failed:', error?.code || error?.message || 'unknown');
      throw failure(502, 'Не удалось отправить код на электронную почту. Проверьте настройки почты.');
    }
    return { delivery: 'email' };
  }

  if (isLocalDevRequest(req)) {
    console.log(`\n[AshyqLab Local OTP] ${purpose.toUpperCase()} -> ${to} | CODE: ${code} (valid 10 min)\n`);
    return { delivery: 'local-preview', devCode: code };
  }

  throw failure(503, 'Отправка одноразовых кодов на почту пока не настроена на сервере.');
}
