import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Printer, X } from 'lucide-react';
import QRCode from 'qrcode';
import type { Vehicle } from '../../types';
import { formatKm, formatZAR } from '../../utils/finance';
import { getPublicVehicleUrl } from '../../utils/validation';

interface QRCodeModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
}

export function QRCodeModal({ vehicle, onClose }: QRCodeModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const publicUrl = vehicle ? getPublicVehicleUrl(vehicle.id) : '';

  useEffect(() => {
    if (!vehicle) return;
    let active = true;
    QRCode.toDataURL(publicUrl, {
      width: 640,
      margin: 2,
      color: { dark: '#11161D', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [vehicle, publicUrl]);

  useEffect(() => {
    if (!vehicle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [vehicle, onClose]);

  if (!vehicle) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in some contexts
    }
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qr-${vehicle.id}.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11161D]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-[#E4E7EA] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#E4E7EA]">
          <h2 id="qr-modal-title" className="text-base font-semibold text-[#11161D]">
            Windshield QR Code
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#55606E] hover:bg-[#F3F4F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable windshield card */}
        <div className="p-6 text-center space-y-4">
          <div className="rounded-2xl border border-[#E4E7EA] bg-[#FAFAF8] p-5 space-y-3">
            <p className="text-xs font-semibold text-[#0F6B4D] tracking-wide">
              {vehicle.dealershipName}
            </p>
            <h3 className="text-lg font-semibold text-[#11161D] leading-snug">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h3>
            <p className="text-xs text-[#55606E] font-mono tabular-nums">
              {formatZAR(vehicle.price)} · {formatKm(vehicle.mileage)} · {vehicle.transmission}
            </p>

            <div className="mx-auto w-56 h-56 bg-white rounded-xl border border-[#E4E7EA] p-3 flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-xs text-[#55606E]">Generating QR...</div>
              )}
            </div>

            <p className="text-xs text-[#323C48] font-medium">
              Scan for instant finance estimate, history &amp; 24/7 digital advisor
            </p>
            <p className="text-[11px] text-[#6B7684] font-mono break-all">{publicUrl}</p>
          </div>
        </div>

        <div className="no-print px-6 pb-6 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              className="h-10 px-3 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-3 rounded-xl bg-[#11161D] hover:bg-[#232B35] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Card
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="h-10 px-3 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-xs font-medium text-[#11161D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#0F6B4D]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied URL' : 'Copy Link'}
            </button>
            <a
              href={`/v/${encodeURIComponent(vehicle.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 rounded-xl border border-[#DCE1E6] hover:bg-[#F7F7F5] text-xs font-medium text-[#11161D] flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Page
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
