import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(apiVersion?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

function createRateLimiter(options: { windowMs: number; max: number; keyPrefix: string }) {
  const store = new Map<string, RateLimitEntry>();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    // Opportunistic cleanup to keep memory bounded
    if (store.size > 1000) {
      for (const [k, v] of store.entries()) {
        if (v.resetAt <= now) store.delete(k);
      }
    }

    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    const key = `${options.keyPrefix}:${clientIp}`;
    const existing = store.get(key);

    if (!existing || existing.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader('X-RateLimit-Limit', String(options.max));
      res.setHeader('X-RateLimit-Remaining', String(options.max - 1));
      next();
      return;
    }

    if (existing.count >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(options.max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again shortly.',
      });
      return;
    }

    existing.count += 1;
    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - existing.count)));
    next();
  };
}

function isValidCoord(val: unknown, min: number, max: number): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '12mb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
    next();
  });

  const apiGeneralLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 120,
    keyPrefix: 'api',
  });
  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 25,
    keyPrefix: 'ai',
  });
  const mapsLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 30,
    keyPrefix: 'maps',
  });

  app.use('/api', apiGeneralLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/config/public', (_req, res) => {
    const mapsApiKey =
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      '';
    res.json({ mapsApiKey });
  });

  // Smart Medical Assistant endpoint (Text, Image Analysis, Thinking Mode, Search Grounding)
  app.post('/api/ai/chat', aiLimiter, async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY_MISSING',
          message: 'Gemini API key is not configured on the server.',
        });
        return;
      }

      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'INVALID_BODY' });
        return;
      }

      const rawBody = req.body as {
        messages?: unknown;
        imageBase64?: unknown;
        imageMimeType?: unknown;
        lang?: unknown;
        deepReasoning?: unknown;
        useSearch?: unknown;
        hospitalContext?: unknown;
      };

      const lang: 'ar' | 'en' = rawBody.lang === 'en' ? 'en' : 'ar';
      const deepReasoning = Boolean(rawBody.deepReasoning);
      const useSearch = Boolean(rawBody.useSearch);
      const hospitalContext =
        typeof rawBody.hospitalContext === 'string'
          ? rawBody.hospitalContext.slice(0, 8000)
          : '';

      if (!Array.isArray(rawBody.messages)) {
        res.status(400).json({ error: 'INVALID_MESSAGES' });
        return;
      }

      const messages = rawBody.messages
        .slice(-30)
        .filter(
          (m): m is { role: 'user' | 'model'; text: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof (m as { text?: unknown }).text === 'string' &&
            ((m as { role?: unknown }).role === 'user' ||
              (m as { role?: unknown }).role === 'model')
        )
        .map((m) => ({
          role: m.role,
          text: m.text.slice(0, 6000),
        }));

      const imageBase64 =
        typeof rawBody.imageBase64 === 'string' && rawBody.imageBase64.length <= 10_000_000
          ? rawBody.imageBase64
          : undefined;
      const imageMimeType =
        typeof rawBody.imageMimeType === 'string' && ALLOWED_IMAGE_MIMES.has(rawBody.imageMimeType)
          ? rawBody.imageMimeType
          : undefined;

      if (rawBody.imageBase64 && (!imageBase64 || !imageMimeType)) {
        res.status(400).json({ error: 'INVALID_IMAGE_ATTACHMENT' });
        return;
      }

      const systemInstruction =
        lang === 'ar'
          ? `أنت المساعد الرقمي الذكي لمنصة مستشفى إيليت الطبي (Elite Medical Hospital - ELITE MEDICAL).
مهامك:
1. التعريف بمستشفى إيليت الطبي وأقسامه الطبية المعتمدة وأطبائه وخدماته.
2. مساعدة الزوار والمرضى في اختيار القسم المناسب والبحث عن طبيب وشرح خطوات حجز المواعيد.
3. تحليل الصور الطبية أو تقارير المختبر المرفقة في نقاط واضحة (أبرز الملاحظات/القيم الظاهرة، التخصص المناسب للمتابعة في مستشفى إيليت الطبي، وخطوة الحجز)، مع تنبيه واضح بأن التلخيص إرشادي ولا يغني عن الطبيب المختص. وإذا كانت الصورة غير واضحة أو تعذرت قراءة النص، اطلب بلطف صورة أوضح أو إدخال نص التقرير يدوياً.
4. توجيه المستخدم للروابط المناسبة داخل المنصة (/departments, /doctors, /services, /book, /portal, /contact, /3d-campus).
ضوابط السلامة الطبية الإلزامية:
- لا تدّعِ أبداً أنك طبيب، ولا تصدر تشخيصاً طبياً قاطعاً أو وصفة دوائية.
- عند ذكر أي أعراض طارئة (ألم صدر حاد، ضيق تنفس شديد، نزيف، فقدان وعي، علامات جلطة)، وجّه فوراً لطلب الرعاية الطارئة العاجلة أو التوجه لأقرب قسم طوارئ.
- لا تخترع أرقاماً أو أسماء أطباء أو أقسام غير واردة في سياق المستشفى المرفق؛ واذكر عند السؤال عن الموقع أو التواصل عنوان المستشفى (صنعاء، اليمن — قرب جامعة الجيل الجديد) ورقم التواصل اليمني (+967 1 000 000) دون أي أرقام سعودية.
- قاعدة اللغة الإلزامية: أجب باللغة العربية الواضحة فقط.
سياق المستشفى الحالي:
${hospitalContext}`
          : `You are the Smart Digital Navigator for Elite Medical Hospital.
Your responsibilities:
1. Introduce Elite Medical Hospital, its approved departments, physicians, and medical services.
2. Guide visitors and patients to suitable departments, physicians, and the 8-step booking workflow.
3. Explain uploaded lab reports or medical document photos in clear bullet points (key observations/values, recommended specialty at Elite Medical Hospital, and booking step) with a clear notice that it is educational and does not replace a specialist physician. If the image is blurry or unreadable, politely ask for a clearer photo or manual report text.
4. Direct users to relevant platform views (/departments, /doctors, /services, /book, /portal, /contact, /3d-campus).
Mandatory Clinical Safety Rules:
- NEVER claim to be a physician, and NEVER issue a clinical diagnosis or medication prescription.
- If the user describes emergency symptoms (severe chest pain, shortness of breath, heavy bleeding, loss of consciousness, stroke signs), immediately advise seeking urgent emergency medical care.
- Do not invent doctor names, departments, certifications, or Saudi phone numbers not provided in the live hospital context; always use Sana'a, Yemen — Near Al-Jeel Al-Jadeed University and +967 1 000 000 when asked about location or contact.
- CRITICAL LANGUAGE RULE: You MUST respond EXCLUSIVELY in clear, natural English. NEVER include Arabic words, Arabic letters, or bilingual Arabic/English translations in your reply.
Current Hospital Context:
${hospitalContext}`;

      const formattedContents = messages
        .filter((m) => m.text && m.text.trim().length > 0)
        .map((m, idx, arr) => {
          const isLastUser = idx === arr.length - 1 && m.role === 'user';
          const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
          if (isLastUser && imageBase64 && imageMimeType) {
            parts.push({
              inlineData: {
                mimeType: imageMimeType,
                data: imageBase64,
              },
            });
          }
          parts.push({ text: m.text });
          return {
            role: m.role === 'model' ? 'model' : 'user',
            parts,
          };
        });

      if (formattedContents.length === 0) {
        res.status(400).json({ error: 'EMPTY_MESSAGES' });
        return;
      }

      const buildConfig = (includeSearch: boolean, includeThinking: boolean) => {
        const cfg: Record<string, unknown> = { systemInstruction };
        if (includeThinking) {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
        }
        if (includeSearch) {
          cfg.tools = [{ googleSearch: {} }];
        }
        return cfg;
      };

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: formattedContents,
          config: buildConfig(useSearch, deepReasoning),
        });
      } catch (primaryErr) {
        if (isQuotaError(primaryErr)) {
          // Retry without Search Grounding tool first, or fall back to gemini-3.1-flash-lite
          try {
            response = await ai.models.generateContent({
              model: useSearch ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite',
              contents: formattedContents,
              config: buildConfig(false, false),
            });
          } catch (secondaryErr) {
            if (isQuotaError(secondaryErr) && useSearch) {
              response = await ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents: formattedContents,
                config: buildConfig(false, false),
              });
            } else {
              throw secondaryErr;
            }
          }
        } else {
          throw primaryErr;
        }
      }

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = groundingChunks
        .map((chunk: { web?: { uri?: string; title?: string } }) =>
          chunk.web?.uri
            ? { uri: chunk.web.uri, title: chunk.web.title || chunk.web.uri }
            : null
        )
        .filter(Boolean);

      res.json({
        text: response.text || '',
        sources,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      console.error('Gemini chat error:', msg);
      const status = isQuotaError(err) ? 429 : 500;
      res.status(status).json({
        error: isQuotaError(err) ? 'QUOTA_EXCEEDED' : 'AI_ERROR',
        message: msg,
      });
    }
  });

  // Text-to-Speech endpoint using gemini-3.8-flash-lite-tts on v1beta
  app.post('/api/ai/tts', aiLimiter, async (req, res) => {
    try {
      const ai = getGeminiClient('v1beta');
      if (!ai) {
        res.status(503).json({ error: 'GEMINI_API_KEY_MISSING' });
        return;
      }
      const rawBody = (req.body || {}) as { text?: unknown; lang?: unknown };
      const text = typeof rawBody.text === 'string' ? rawBody.text : '';
      const lang: 'ar' | 'en' = rawBody.lang === 'en' ? 'en' : 'ar';
      if (text.trim().length === 0) {
        res.status(400).json({ error: 'EMPTY_TEXT' });
        return;
      }

      const trimmed = text.slice(0, 1200);
      const styleInstruction =
        lang === 'ar'
          ? 'Clear, calm, reassuring medical concierge voice in Arabic'
          : 'Clear, calm, reassuring medical concierge voice in English';

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: trimmed,
                  speechMetadata: {
                    style: styleInstruction,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: lang === 'ar' ? 'Kore' : 'Zephyr',
                },
              },
            },
          },
        });
      } catch (ttsPrimaryErr) {
        // Fallback if speechMetadata is unsupported on a given endpoint variant
        const errStr =
          ttsPrimaryErr instanceof Error ? ttsPrimaryErr.message : String(ttsPrimaryErr);
        if (errStr.includes('speechMetadata')) {
          response = await ai.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [{ text: trimmed }],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: lang === 'ar' ? 'Kore' : 'Zephyr',
                  },
                },
              },
            },
          });
        } else {
          throw ttsPrimaryErr;
        }
      }

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(500).json({ error: 'TTS_NO_AUDIO' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'TTS failed';
      console.error('Gemini TTS error:', msg);
      const status = isQuotaError(err) ? 429 : 500;
      res.status(status).json({
        error: isQuotaError(err) ? 'QUOTA_EXCEEDED' : 'TTS_ERROR',
        message: msg,
      });
    }
  });

  // Neural Arabic TTS Proxy using Microsoft Edge Neural Voices with in-memory cache & fallback provider
  const ALLOWED_AR_NEURAL_VOICES = new Set([
    'ar-SA-ZariyahNeural',
    'ar-EG-SalmaNeural',
    'ar-SA-HamedNeural',
    'ar-EG-ShakirNeural',
  ]);
  const arabicTtsCache = new Map<string, Buffer>();

  app.get('/api/tts/arabic', apiGeneralLimiter, async (req, res) => {
    try {
      const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
      const requestedVoice =
        typeof req.query.voice === 'string' ? req.query.voice.trim() : 'ar-SA-ZariyahNeural';

      if (!rawText) {
        res.status(400).json({ error: 'TEXT_REQUIRED' });
        return;
      }

      const text = rawText.slice(0, 600);
      const voice = ALLOWED_AR_NEURAL_VOICES.has(requestedVoice)
        ? requestedVoice
        : 'ar-SA-ZariyahNeural';

      const cacheKey = `${voice}::${text}`;
      const cached = arabicTtsCache.get(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Length', String(cached.length));
        res.setHeader('X-TTS-Provider', 'edge-neural-cache');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(cached);
        return;
      }

      let audioBuffer: Buffer | null = null;
      let providerUsed = 'edge-neural';

      try {
        const tts = new MsEdgeTTS();
        await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        const { audioStream } = tts.toStream(text);

        const chunks: Buffer[] = [];
        await new Promise<void>((resolve, reject) => {
          audioStream.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
          audioStream.on('end', () => resolve());
          audioStream.on('error', (err: Error) => reject(err));
        });

        const edgeBuf = Buffer.concat(chunks);
        if (edgeBuf.length > 0) {
          audioBuffer = edgeBuf;
        }
      } catch (edgeErr) {
        console.error(
          '[Arabic TTS Proxy] MsEdgeTTS failed, trying fallback cloud provider:',
          edgeErr instanceof Error ? edgeErr.message : edgeErr
        );
      }

      // Secondary cloud provider fallback (Google Translate TTS) if Edge Neural fails
      if (!audioBuffer) {
        try {
          const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${encodeURIComponent(
            text.slice(0, 200)
          )}`;
          const gResp = await fetch(gUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0',
            },
          });
          if (gResp.ok) {
            const arrBuf = await gResp.arrayBuffer();
            if (arrBuf.byteLength > 0) {
              audioBuffer = Buffer.from(arrBuf);
              providerUsed = 'google-cloud';
            }
          }
        } catch (gErr) {
          console.error(
            '[Arabic TTS Proxy] Secondary cloud provider failed:',
            gErr instanceof Error ? gErr.message : gErr
          );
        }
      }

      if (!audioBuffer || audioBuffer.length === 0) {
        res.status(502).json({ error: 'EMPTY_AUDIO_STREAM' });
        return;
      }

      if (arabicTtsCache.size >= 150) {
        const oldestKey = arabicTtsCache.keys().next().value;
        if (oldestKey) arabicTtsCache.delete(oldestKey);
      }
      arabicTtsCache.set(cacheKey, audioBuffer);

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(audioBuffer.length));
      res.setHeader('X-TTS-Provider', providerUsed);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(audioBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Arabic TTS failed';
      console.error('Arabic Neural TTS error:', msg);
      res.status(502).json({ error: 'ARABIC_TTS_FAILED', message: msg });
    }
  });

  // Google Maps Routes API Server-Side Proxy (avoids browser CORS)
  app.post('/api/maps/route', mapsLimiter, async (req, res) => {
    try {
      const apiKey =
        process.env.GOOGLE_MAPS_API_KEY ||
        process.env.VITE_GOOGLE_MAPS_API_KEY;
      if (!apiKey) {
        res.status(503).json({ error: 'MAPS_KEY_MISSING' });
        return;
      }

      const rawBody = (req.body || {}) as {
        origin?: { lat?: unknown; lng?: unknown };
        destination?: { lat?: unknown; lng?: unknown };
        travelMode?: unknown;
      };

      const origin = rawBody.origin;
      const destination = rawBody.destination;
      const travelMode: 'DRIVE' | 'WALK' | 'TRANSIT' =
        rawBody.travelMode === 'WALK' || rawBody.travelMode === 'TRANSIT'
          ? rawBody.travelMode
          : 'DRIVE';

      if (
        !origin ||
        !destination ||
        !isValidCoord(origin.lat, -90, 90) ||
        !isValidCoord(origin.lng, -180, 180) ||
        !isValidCoord(destination.lat, -90, 90) ||
        !isValidCoord(destination.lng, -180, 180)
      ) {
        res.status(400).json({ error: 'INVALID_ORIGIN_OR_DESTINATION' });
        return;
      }

      const response = await fetch(
        'https://routes.googleapis.com/directions/v2:computeRoutes',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
          },
          body: JSON.stringify({
            origin: {
              location: {
                latLng: { latitude: origin.lat, longitude: origin.lng },
              },
            },
            destination: {
              location: {
                latLng: {
                  latitude: destination.lat,
                  longitude: destination.lng,
                },
              },
            },
            travelMode,
            routingPreference: travelMode === 'DRIVE' ? 'TRAFFIC_AWARE' : undefined,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        res.status(response.status).json({ error: data.error || data });
        return;
      }

      res.json({ route: data.routes?.[0] || null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Route proxy error';
      res.status(500).json({ error: 'ROUTE_ERROR', message: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Elite Medical Hospital Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
