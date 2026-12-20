import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  caption?: string;
}

export function QrCodeCanvas({
  value,
  size = 180,
  label = 'QR Code',
  caption,
}: QrCodeCanvasProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const cleanValue = value.trim();
    if (!cleanValue) {
      setDataUrl('');
      setError('Wallet address unavailable');
      return;
    }
    let active = true;
    QRCode.toDataURL(cleanValue, {
      width: size,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError('Unable to generate QR code');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 p-4 text-center"
      >
        {error}
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"
      />
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-1.5 p-2.5 bg-white rounded-xl border border-slate-200 shrink-0">
      <img
        src={dataUrl}
        alt={label}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="block rounded"
      />
      {caption && (
        <span className="text-[10px] font-medium text-slate-600 text-center leading-tight">
          {caption}
        </span>
      )}
    </div>
  );
}
