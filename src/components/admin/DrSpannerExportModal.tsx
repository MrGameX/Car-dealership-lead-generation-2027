import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Send, Wrench, X } from 'lucide-react';
import type { DrSpannerExportPayload, Vehicle } from '../../types';
import { useAuth } from '../AuthProvider';

interface DrSpannerExportModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onExportRecorded: (vehicle: Vehicle, exportedAtIso: string) => Promise<void>;
}

export function DrSpannerExportModal({
  vehicle,
  onClose,
  onExportRecorded,
}: DrSpannerExportModalProps) {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [payload, setPayload] = useState<DrSpannerExportPayload | null>(null);
  const [endpointConfigured, setEndpointConfigured] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!vehicle) return;
    let active = true;
    setLoading(true);
    setErrorMsg('');
    setDelivered(false);
    setPayload(null);

    const loadPreview = async () => {
      try {
        const token = await getIdToken();
        const resp = await fetch('/api/dr-spanner/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ vehicle, sendLive: false }),
        });
        const data = (await resp.json()) as {
          payload?: DrSpannerExportPayload;
          endpointConfigured?: boolean;
          error?: string;
        };
        if (!active) return;
        if (!resp.ok || !data.payload) {
          setErrorMsg(data.error || 'Could not generate Dr. Spanner export preview.');
          return;
        }
        setPayload(data.payload);
        setEndpointConfigured(Boolean(data.endpointConfigured));
      } catch {
        if (active) setErrorMsg('Network error generating Dr. Spanner webhook preview.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPreview();
    return () => {
      active = false;
    };
  }, [vehicle, getIdToken]);

  if (!vehicle) return null;

  const handleConfirmExport = async () => {
    if (!payload) return;
    setSending(true);
    setErrorMsg('');
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/dr-spanner/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ vehicle, sendLive: endpointConfigured }),
      });
      const data = (await resp.json()) as {
        delivered?: boolean;
        payload?: DrSpannerExportPayload;
        error?: string;
      };
      if (!resp.ok) {
        setErrorMsg(data.error || 'Export request failed.');
        return;
      }
      const exportedAtIso = data.payload?.exportedAt || new Date().toISOString();
      await onExportRecorded(vehicle, exportedAtIso);
      setDelivered(true);
    } catch {
      setErrorMsg('Could not record Dr. Spanner export.');
    } finally {
      setSending(false);
    }
  };

  const handleCopyJson = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11161D]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spanner-export-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-[#E4E7EA] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E7EA]">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-4 h-4 text-[#0F6B4D]" />
            <h2 id="spanner-export-title" className="text-base font-semibold text-[#11161D]">
              Dr. Spanner Handover Export
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#55606E] hover:bg-[#F3F4F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#11161D]">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </p>
            <p className="text-xs text-[#55606E] mt-0.5">
              Preview the maintenance schedule and webhook payload sent when marking this vehicle Sold.
            </p>
          </div>

          {loading && (
            <div className="py-10 text-center text-sm text-[#55606E]">
              Building maintenance schedule...
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-[#FDF4E7] border border-[#F2DEC0] px-4 py-3 text-xs text-[#7C470D]">
              {errorMsg}
            </div>
          )}

          {payload && (
            <>
              <div className="divide-y divide-[#EEF0F2] border border-[#E4E7EA] rounded-xl">
                {payload.maintenanceSchedule.map((item) => (
                  <div key={item.type} className="p-3.5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#11161D]">{item.type}</p>
                      <p className="text-[11px] text-[#55606E] mt-0.5">{item.note}</p>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums text-[11px] text-[#323C48]">
                      <p>{item.dueDate}</p>
                      {item.dueOdometerKm && <p>{item.dueOdometerKm.toLocaleString('en-ZA')} km</p>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#55606E]">Webhook JSON preview</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyJson()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F6B4D] hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#11161D] text-[#E6EDF3] text-[11px] font-mono overflow-x-auto max-h-48">
                  {JSON.stringify(payload, null, 2)}
                </pre>
              </div>
            </>
          )}

          {delivered && (
            <div className="rounded-xl bg-[#EAF5F0] border border-[#C6E4D8] px-4 py-3 flex items-center gap-2.5 text-xs text-[#0F6B4D] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {endpointConfigured
                ? 'Handover dispatched to Dr. Spanner and logged on this vehicle record.'
                : 'Handover preview logged on this vehicle record. Add DR_SPANNER_WEBHOOK_URL to deliver live.'}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-[#FAFAF8] border-t border-[#E4E7EA] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#55606E]">
            {endpointConfigured ? 'Live webhook ready' : 'Preview mode (no endpoint set)'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-xs font-medium text-[#55606E] hover:bg-[#ECEFED] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={!payload || sending || delivered}
              onClick={() => void handleConfirmExport()}
              className="h-10 px-4 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] disabled:bg-[#95B5AA] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {delivered
                ? 'Exported'
                : sending
                  ? 'Exporting...'
                  : endpointConfigured
                    ? 'Send to Dr. Spanner'
                    : 'Mark Handover Ready'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
