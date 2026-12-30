import { useEffect, useRef, useState } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import type { Vehicle } from '../types';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface SalesAssistantChatProps {
  vehicle: Vehicle;
  onOpenLeadDrawer: () => void;
}

const QUICK_PROMPTS = [
  "Dealership's story?",
  'Any accidents / Code 3?',
  'Can I trade in?',
  'What is Dr. Spanner?',
];

export function SalesAssistantChat({ vehicle, onOpenLeadDrawer }: SalesAssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: `Hi there — thanks for stopping by ${vehicle.dealershipName}. Whether it's after hours or Sunday evening, I can answer questions about this ${vehicle.year} ${vehicle.make} ${vehicle.model}, its service history, trade-ins, or Dr. Spanner handover. What would you like to know?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        text: `Hi there — thanks for stopping by ${vehicle.dealershipName}. Whether it's after hours or Sunday evening, I can answer questions about this ${vehicle.year} ${vehicle.make} ${vehicle.model}, its service history, trade-ins, or Dr. Spanner handover. What would you like to know?`,
      },
    ]);
    setErrorText('');
  }, [vehicle.id, vehicle.dealershipName, vehicle.year, vehicle.make, vehicle.model]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setErrorText('');
    setInput('');
    const priorHistory = messages.slice(-6);
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory,
          vehicle: {
            id: vehicle.id,
            dealershipName: vehicle.dealershipName,
            dealershipStory: vehicle.dealershipStory,
            make: vehicle.make,
            model: vehicle.model,
            year: vehicle.year,
            price: vehicle.price,
            mileage: vehicle.mileage,
            transmission: vehicle.transmission,
            fuelType: vehicle.fuelType,
            codeStatus: vehicle.codeStatus,
            previousOwners: vehicle.previousOwners,
            serviceHistory: vehicle.serviceHistory,
            licenceDiscValidUntil: vehicle.licenceDiscValidUntil,
            status: vehicle.status,
            drSpannerReady: vehicle.drSpannerReady,
          },
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        setErrorText(
          data.error || 'Could not reach the assistant right now. Feel free to leave your WhatsApp details below.'
        );
        return;
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply as string }]);
    } catch {
      setErrorText('Network connection issue. Please try again or tap below to leave your WhatsApp details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="digital-assistant"
      className="bg-white rounded-2xl border border-[#E4E7EA] overflow-hidden"
    >
      <div className="px-5 py-4 sm:px-6 border-b border-[#E4E7EA] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="w-4 h-4 text-[#0F6B4D] shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#11161D] leading-tight">
              Ask our Digital Advisor
            </h2>
          </div>
        </div>
        <span className="text-xs text-[#55606E] whitespace-nowrap">Replies in seconds</span>
      </div>

      {/* Chat message area */}
      <div
        ref={scrollRef}
        className="px-5 py-4 sm:px-6 space-y-3.5 max-h-[340px] overflow-y-auto bg-[#FAFAF8]"
      >
        {messages.map((msg, idx) => (
          <div
            key={`${idx}-${msg.role}`}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[#11161D] text-white rounded-br-md'
                  : 'bg-white border border-[#E4E7EA] text-[#1D2530] rounded-bl-md'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#E4E7EA] rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#55606E] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#55606E] animate-pulse [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#55606E] animate-pulse [animation-delay:300ms]" />
            </div>
          </div>
        )}

        {errorText && (
          <div className="rounded-xl bg-[#FDF4E7] border border-[#F2DEC0] px-4 py-3 text-xs text-[#7C470D] flex flex-col gap-2">
            <span>{errorText}</span>
            <button
              type="button"
              onClick={onOpenLeadDrawer}
              className="self-start font-semibold underline cursor-pointer"
            >
              Leave my WhatsApp details instead
            </button>
          </div>
        )}
      </div>

      {/* Quick-tap prompts */}
      <div className="px-5 pt-3 pb-2 sm:px-6 border-t border-[#EEF0F2] bg-white">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(prompt)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#F2F4F2] hover:bg-[#E7ECE9] text-xs font-medium text-[#1D2530] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="px-5 pb-4 pt-2 sm:px-6 bg-white flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about mileage, history, finance..."
          maxLength={400}
          className="flex-1 h-11 px-4 rounded-xl border border-[#DCE1E6] bg-[#FAFAF8] text-sm text-[#11161D] placeholder:text-[#788391] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F6B4D]/25 focus:border-[#0F6B4D]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="h-11 w-11 rounded-xl bg-[#0F6B4D] hover:bg-[#0B543C] disabled:bg-[#C6D1CC] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
}
