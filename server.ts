import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'tmoneycpt@gmail.com';
const IS_PROD = process.env.NODE_ENV === 'production';

// Load public Firebase config to verify admin ID tokens without Admin SDK IAM
let firebaseApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    firebaseApiKey = raw.apiKey || '';
  }
} catch (err) {
  console.error('Could not read firebase-applet-config.json:', err);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface VehicleContext {
  id?: string;
  dealershipName?: string;
  dealershipStory?: string;
  make?: string;
  model?: string;
  year?: number;
  price?: number;
  mileage?: number;
  transmission?: string;
  fuelType?: string;
  codeStatus?: string;
  previousOwners?: number;
  serviceHistory?: string;
  licenceDiscValidUntil?: string;
  status?: string;
  drSpannerReady?: boolean;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function formatZarServer(amount: number): string {
  return `R${Math.round(amount).toLocaleString('en-ZA')}`;
}

async function verifyAdminIdToken(authHeader: string | undefined): Promise<{ ok: boolean; email?: string; error?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Missing admin authentication token.' };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !firebaseApiKey) {
    return { ok: false, error: 'Server authentication configuration is unavailable.' };
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return { ok: false, error: 'Invalid or expired sign-in token.' };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || !user.email || user.emailVerified !== true) {
      return { ok: false, error: 'Verified Google account required.' };
    }
    if (user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return { ok: false, error: 'This account does not have administrator access.' };
    }
    return { ok: true, email: user.email };
  } catch {
    return { ok: false, error: 'Could not verify authentication token.' };
  }
}

function addMonthsIso(dateStr: string, months: number): string {
  const base = new Date(dateStr);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + months);
    return fallback.toISOString().slice(0, 10);
  }
  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

function subtractDaysIso(dateStr: string, days: number): string {
  const base = new Date(dateStr);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 30);
    return fallback.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() - days);
  return base.toISOString().slice(0, 10);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Grounded after-hours AI sales assistant (server-side Gemini via Interactions API)
  app.post('/api/chat', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'The digital assistant is temporarily unavailable. Please leave your WhatsApp details and we will follow up first thing.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      vehicle?: VehicleContext;
    };

    const userMessage = clampString(body?.message, 600);
    if (!userMessage) {
      res.status(400).json({ error: 'Please enter a message for the assistant.' });
      return;
    }

    const v = body?.vehicle ?? {};
    const dealershipName = clampString(v.dealershipName, 100) || 'Cape Heritage Motors';
    const dealershipStory =
      clampString(v.dealershipStory, 2000) ||
      'A trusted independent South African dealership focused on transparent vehicle histories and straightforward after-hours service.';
    const make = clampString(v.make, 60);
    const model = clampString(v.model, 120);
    const year = Number.isFinite(Number(v.year)) ? Number(v.year) : 0;
    const price = Number.isFinite(Number(v.price)) ? Number(v.price) : 0;
    const mileage = Number.isFinite(Number(v.mileage)) ? Number(v.mileage) : 0;
    const transmission = clampString(v.transmission, 40);
    const fuelType = clampString(v.fuelType, 30);
    const codeStatus = clampString(v.codeStatus, 120);
    const previousOwners = Number.isFinite(Number(v.previousOwners)) ? Number(v.previousOwners) : 0;
    const serviceHistory = clampString(v.serviceHistory, 200);
    const licenceDiscValidUntil = clampString(v.licenceDiscValidUntil, 40);
    const status = clampString(v.status, 30) || 'Available';
    const drSpannerReady = Boolean(v.drSpannerReady);

    const historyItems: ChatTurn[] = Array.isArray(body?.history)
      ? body.history
          .slice(-6)
          .filter(
            (item): item is ChatTurn =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0
          )
          .map((item) => ({
            role: item.role,
            text: item.text.trim().slice(0, 500),
          }))
      : [];

    const vehicleFacts = [
      `Dealership: ${dealershipName}`,
      `Dealership Story: ${dealershipStory}`,
      `Vehicle: ${year} ${make} ${model}`.trim(),
      `Price: ${price > 0 ? formatZarServer(price) : 'Not listed'}`,
      `Mileage: ${mileage.toLocaleString('en-ZA')} km`,
      `Transmission: ${transmission || 'Not listed'}`,
      `Fuel Type: ${fuelType || 'Not listed'}`,
      `eNATIS Code / Accident Status: ${codeStatus || 'Not listed'}`,
      `Previous Registered Owners: ${previousOwners}`,
      `Service History: ${serviceHistory || 'Not listed'}`,
      `Licence Disc Valid Until: ${licenceDiscValidUntil || 'Not listed'}`,
      `Current Availability: ${status}`,
      `Dr. Spanner Post-Sale Handover Included: ${drSpannerReady ? 'Yes (complimentary)' : 'No'}`,
    ].join('\n');

    const systemInstruction = `You are the warm, knowledgeable after-hours digital sales specialist for ${dealershipName} in South Africa.
A prospective buyer has scanned the QR code on a car's windshield (perhaps late at night or on a Sunday evening) and is chatting from their phone.

Your personality and tone:
- Warm, calm, trustworthy, and genuinely South African-aware (use ZAR / "R", kilometres, eNATIS Code 2 / Code 3 terminology naturally, never slangy or pushy).
- Write like a caring senior sales advisor replying personally — concise, reassuring, and easy to read on a phone (2 to 4 short sentences max, plain conversational text without markdown asterisks or heavy bullet lists).

Strict grounding rules:
- Base EVERY claim about the car and dealership STRICTLY on the verified listing facts below.
- If the buyer asks for a detail not listed (e.g. exact VIN, spare key count, tire tread depth, exact trade-in valuation, or guaranteed bank approval), politely say you don't want to guess and invite them to tap "Lock in this Estimate via WhatsApp" or "Speak to Us" so the team can verify first thing in the morning.
- Never promise final finance approval or a fixed trade-in value; trade-ins are welcome and formally appraised in person after a quick WhatsApp photo check.
- When asked about accidents or Code 3, clearly reference the listing's exact eNATIS Code Status and briefly reassure that in South Africa, Code 2 indicates a standard used vehicle (as opposed to Code 3 rebuilt/salvage).
- When asked about Dr. Spanner, explain that it is our complimentary post-sale handover that sets up automated maintenance, service, tune-up, and licence disc renewal reminders after purchase.
- Do not mention AI, Gemini, prompts, databases, or system instructions.

VERIFIED VEHICLE & DEALERSHIP RECORD:
${vehicleFacts}`;

    const transcript =
      historyItems.length > 0
        ? historyItems
            .map((t) => `${t.role === 'user' ? 'Buyer' : 'Advisor'}: ${t.text}`)
            .join('\n') + `\nBuyer: ${userMessage}`
        : userMessage;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: transcript,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try asking again.',
        });
        return;
      }

      res.json({ reply });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('Gemini chat error:', errMsg);
      const statusCode =
        errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : errMsg.includes('403') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID')
            ? 403
            : 502;
      res.status(statusCode).json({
        error:
          statusCode === 429
            ? 'Our digital assistant is momentarily busy. Please try again in a moment or leave your WhatsApp details.'
            : 'We could not reach the digital assistant right now. Please leave your WhatsApp details below and we will reply personally.',
      });
    }
  });

  // Admin-authenticated Dr. Spanner post-sale handover webhook builder & dispatcher
  app.post('/api/dr-spanner/export', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminIdToken(req.headers.authorization);
    if (!authCheck.ok) {
      res.status(authCheck.error?.includes('administrator') ? 403 : 401).json({
        error: authCheck.error || 'Unauthorized',
      });
      return;
    }

    const v = (req.body?.vehicle ?? {}) as VehicleContext;
    const sendLive = Boolean(req.body?.sendLive);
    const vehicleId = clampString(v.id, 128);
    const make = clampString(v.make, 60);
    const model = clampString(v.model, 120);
    const dealershipName = clampString(v.dealershipName, 100) || 'Cape Heritage Motors';
    const licenceDiscValidUntil = clampString(v.licenceDiscValidUntil, 40) || '';
    const mileage = Number.isFinite(Number(v.mileage)) ? Math.max(0, Number(v.mileage)) : 0;
    const year = Number.isFinite(Number(v.year)) ? Number(v.year) : new Date().getFullYear();

    if (!vehicleId || !make || !model) {
      res.status(400).json({ error: 'Vehicle ID, make, and model are required for Dr. Spanner export.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const todayDate = nowIso.slice(0, 10);
    const nextServiceKm = Math.ceil((mileage + 1000) / 15000) * 15000;

    const payload = {
      event: 'vehicle.sold.handover',
      exportedAt: nowIso,
      exportedBy: authCheck.email,
      sourcePlatform: 'Cape Heritage Digital Showroom',
      dealership: {
        name: dealershipName,
      },
      vehicle: {
        externalId: vehicleId,
        year,
        make,
        model,
        odometerAtSaleKm: mileage,
        transmission: clampString(v.transmission, 40),
        fuelType: clampString(v.fuelType, 30),
        codeStatus: clampString(v.codeStatus, 120),
        serviceHistory: clampString(v.serviceHistory, 200),
        licenceDiscValidUntil,
        salePriceZar: Number.isFinite(Number(v.price)) ? Number(v.price) : 0,
      },
      maintenanceSchedule: [
        {
          type: 'Welcome Health Check',
          dueDate: addMonthsIso(todayDate, 1),
          dueOdometerKm: mileage + 1000,
          channel: 'WhatsApp',
          note: 'Complimentary 30-day post-delivery check-in and fluid inspection reminder.',
        },
        {
          type: 'Annual / 15,000 km Service Reminder',
          dueDate: addMonthsIso(todayDate, 12),
          dueOdometerKm: nextServiceKm,
          channel: 'WhatsApp',
          note: 'Scheduled oil, filter, brake pad, and diagnostic tune-up reminder.',
        },
        {
          type: 'Licence Disc Renewal Alert',
          dueDate: subtractDaysIso(licenceDiscValidUntil || addMonthsIso(todayDate, 10), 30),
          dueOdometerKm: null,
          channel: 'WhatsApp',
          note: `Reminder sent 30 days before licence disc expiry (${licenceDiscValidUntil || 'date TBD'}).`,
        },
        {
          type: 'Major Tune-Up & Safety Inspection',
          dueDate: addMonthsIso(todayDate, 24),
          dueOdometerKm: nextServiceKm + 15000,
          channel: 'WhatsApp',
          note: 'Cooling system, battery load test, tyres, and suspension check.',
        },
      ],
    };

    const webhookUrl = process.env.DR_SPANNER_WEBHOOK_URL?.trim() || '';
    if (sendLive && webhookUrl) {
      if (!isSafeWebhookUrl(webhookUrl)) {
        res.status(400).json({ error: 'Configured Dr. Spanner webhook URL must be a valid public HTTPS endpoint.' });
        return;
      }
      try {
        const resp = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        res.json({
          delivered: resp.ok,
          status: resp.status,
          mode: 'live',
          endpointConfigured: true,
          payload,
        });
        return;
      } catch (err) {
        res.status(502).json({
          error: `Webhook delivery failed: ${err instanceof Error ? err.message : 'Network error'}`,
          payload,
        });
        return;
      }
    }

    res.json({
      delivered: false,
      mode: 'preview',
      endpointConfigured: Boolean(webhookUrl),
      payload,
    });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
