import QRCode from 'qrcode';

export async function toSvg(text, options = {}) {
  return QRCode.toString(String(text || ''), {
    type: 'svg',
    errorCorrectionLevel: options.errorCorrectionLevel || 'M',
    margin: options.margin ?? 2,
    width: options.width || 280,
    color: {
      dark: options.dark || '#0f172a',
      light: options.light || '#ffffff'
    }
  });
}

if (typeof window !== 'undefined') {
  window.AshyqQR = { toSvg };
}
