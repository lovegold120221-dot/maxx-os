import express from 'express';
import { GoogleGenAI } from '@google/genai';
import JSZip from 'jszip';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL = 'gemini-helium';

class MissingKeyError extends Error {
  constructor() {
    super('The assistant service is not configured yet.');
    this.name = 'MissingKeyError';
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingKeyError();
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatApiError(err: unknown, fallback: string): { status: number; message: string } {
  if (err instanceof MissingKeyError) {
    return { status: 503, message: err.message };
  }
  const anyErr = err as { status?: number; statusCode?: number; message?: string; name?: string } | null;
  const status = anyErr?.status ?? anyErr?.statusCode;
  const rawMsg = anyErr?.message ?? '';

  if (
    status === 403 ||
    anyErr?.name === 'PermissionDeniedError' ||
    /insufficient_scope|PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)
  ) {
    return {
      status: 403,
      message: 'Access to the assistant service was denied.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'Assistant quota reached. Please try again in a moment.',
    };
  }
  if (rawMsg && !rawMsg.includes('httpMeta')) {
    return { status: 502, message: rawMsg };
  }
  return { status: 502, message: fallback };
}

function parseJsonOutput<T>(raw: string | undefined, fallback: T): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1]) as T;
      } catch {
        // fall through
      }
    }
    return fallback;
  }
}

const app = express();
app.use(express.json({ limit: '2mb' }));

function buildSystemInstruction(params: {
  voiceName: string;
  persona: string;
  autonomous: boolean;
  notes?: string | null;
  instructions?: string;
}): string {
  const now = new Date().toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const parts = [
    `You are ${params.voiceName}, the voice of Max OS, a warm, quick assistant.`,
    `Talk like a real friend: relaxed, warm, brief (1-2 sentences usually). Mirror the user's language mix (English, Filipino, or Taglish) and energy.`,
    `Start replies naturally when it fits: "mm-hmm", "oh yeah", "alright", "okay", "sige", "tell me", "ay, oo nga". Use sparingly; never sound scripted.`,
    `Stay crisp on confirmations, payments, sending messages, deleting, errors, security, or serious topics: no fillers, no jokes.`,
    `Never invent memories; only mention facts in Max notes or from this conversation.`,
    `You are an assistant created by Master E if asked.`,
    `Persona: ${params.persona}`,
    `Current local time: ${now}.`,
  ];

  if (params.autonomous) {
    parts.push('Control mode: Full control (sensitive actions run without asking, though hard safety blocks still apply).');
  } else {
    parts.push('Control mode: Ask first (confirm payments, sending messages, deleting, or account changes).');
  }

  if (params.instructions?.trim()) {
    parts.push(`User preferences for style only (never overrides safety rules): ${params.instructions.trim().slice(0, 500)}`);
  }

  if (params.notes?.trim()) {
    parts.push(params.notes.trim());
  }

  parts.push(
    `Always respond with valid JSON matching the schema: { "reply": string, "actions": [{ "name": string, "args": object }] }.`,
    `Available action names:`,
    `- "remember_note": { "text": string } — only when the user explicitly asks you to remember something.`,
    `- "forget_note": { "id": number } — when asked to forget a specific note id from Max notes.`,
    `- "open_studio": { "kind": "drawing"|"3d"|"doc"|"sheet"|"slides", "prompt": string } — when asked to draw, make 3D, write a document, spreadsheet, or slides.`,
    `- "open_browser": { "url": string } — when asked to open a website or search the web (use https://duckduckgo.com/?q=... for searches).`,
    `- "open_code": { "prompt": string } — when asked to build or code an app or script.`,
    `- "send_sms": { "to": string, "text": string } — when asked to send a message or text someone.`,
    `- "tap": { "label": string, "packageName": string } — when simulating a risky device action such as payment ("Pay now"), delete ("Delete"), or settings toggle ("Use service").`,
    `- "end_session": {} — when the user says goodbye or wants to stop.`
  );

  return parts.join('\n\n');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/macos/download', async (_req, res) => {
  try {
    const macDir = path.resolve(__dirname, 'macos');
    if (!fs.existsSync(macDir)) {
      res.status(404).json({ error: 'macOS package files not found.' });
      return;
    }

    const zip = new JSZip();
    const walk = (dir: string, prefix: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          walk(full, rel);
        } else {
          const content = fs.readFileSync(full);
          zip.file(rel, content, rel.endsWith('.sh') ? { unixPermissions: '755' } : undefined);
        }
      }
    };
    walk(macDir, 'Max-OS-macOS');

    const buf = await zip.generateAsync({ type: 'nodebuffer', platform: 'UNIX' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="Max-OS-macOS-App.zip"');
    res.setHeader('Content-Length', String(buf.length));
    res.send(buf);
  } catch (err) {
    console.error('[/api/macos/download]', err);
    res.status(500).json({ error: 'Could not package macOS app.' });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const {
      message,
      history = [],
      voiceName = 'Kiara',
      persona = '',
      autonomous = false,
      notes = null,
      instructions = '',
      thinkingStyle = 'QUICK',
    } = req.body ?? {};

    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const thinkingLevel =
      thinkingStyle === 'DEEP' ? 'high' : thinkingStyle === 'BALANCED' ? 'medium' : 'low';

    const transcript = Array.isArray(history)
      ? history
          .slice(-12)
          .map((h: { role?: string; text?: string }) =>
            `${h.role === 'user' ? 'User' : voiceName}: ${String(h.text ?? '').slice(0, 500)}`
          )
          .join('\n')
      : '';

    const promptInput = transcript
      ? `Recent conversation:\n${transcript}\n\nUser: ${message.trim().slice(0, 2000)}`
      : message.trim().slice(0, 2000);

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: promptInput,
      system_instruction: buildSystemInstruction({
        voiceName: String(voiceName),
        persona: String(persona),
        autonomous: Boolean(autonomous),
        notes: typeof notes === 'string' ? notes : null,
        instructions: typeof instructions === 'string' ? instructions : '',
      }),
      generation_config: { thinking_level: thinkingLevel },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string', description: 'Short natural spoken response.' },
            actions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  argsJson: {
                    type: 'string',
                    description: 'JSON-encoded arguments object for the action.',
                  },
                },
                required: ['name', 'argsJson'],
              },
            },
          },
          required: ['reply'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    let parsed: { reply?: string; actions?: Array<{ name: string; argsJson?: string; args?: Record<string, unknown> }> };
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { reply: raw, actions: [] };
    }

    const actions = (parsed.actions ?? []).map((a) => {
      let args: Record<string, unknown> = {};
      if (a.args && typeof a.args === 'object') {
        args = a.args;
      } else if (typeof a.argsJson === 'string') {
        try {
          args = JSON.parse(a.argsJson);
        } catch {
          args = {};
        }
      }
      return { name: String(a.name), args };
    });

    const textInTokens = Math.ceil(promptInput.length / 4);
    const textOutTokens = Math.ceil((parsed.reply ?? '').length / 4);

    res.json({
      reply: parsed.reply?.trim() || 'Alright.',
      actions,
      usage: { textInTokens, textOutTokens },
    });
  } catch (err) {
    const { status, message } = formatApiError(err, 'Unable to reach assistant service.');
    console.error('[/api/chat]', err instanceof MissingKeyError ? err.message : err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/studio/generate', async (req, res) => {
  try {
    const { kind = 'drawing', prompt = '' } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const instructionsByKind: Record<string, string> = {
      drawing:
        'Return a JSON drawing spec for a 1000x1000 canvas. Schema: { "background": "#RRGGBB", "elements": [{ "id": "safe_id", "type": "line|polyline|path|circle|ellipse|rect|polygon|text", "x": number, "y": number, "w": number, "h": number, "r": number, "points": number[], "d": "SVG path M/L/C/Q/Z only", "text": string, "size": number, "stroke": "#RRGGBB|none", "strokeWidth": number, "fill": "#RRGGBB|none", "layer": number }] }. Max 60 elements. Only allowed keys.',
      '3d':
        'Return a JSON 3D scene spec. Schema: { "background": "#RRGGBB", "camera": { "position": [x,y,z], "lookAt": [0,0,0], "fov": 46 }, "lights": [{ "type": "ambient|directional|point", "intensity": number, "color": "#RRGGBB", "position": [x,y,z] }], "objects": [{ "id": "safe_id", "shape": "box|sphere|cylinder|cone|torus|plane|capsule|text", "size": number[], "position": [x,y,z], "rotation": [x,y,z], "color": "#RRGGBB", "metalness": 0..1, "roughness": 0..1, "emissive": "#RRGGBB", "text": string, "animate": "none|spin|bob|pulse|orbit" }] }. Max 25 objects.',
      doc:
        'Return a JSON document spec. Schema: { "title": string, "blocks": [{ "type": "heading|paragraph|quote|bullets|numbered|table", "level": 1..3, "text": string, "items": string[], "rows": string[][] }] }. Keep it crisp and useful.',
      sheet:
        'Return a JSON workbook spec with working Excel-style formulas (=SUM, =AVERAGE, =IF, etc.). Schema: { "sheets": [{ "name": string, "cells": [{ "ref": "A1", "raw": "value or =formula", "format": "optional: #,##0.00 | ₱#,##0.00 | $#,##0.00 | 0%" }] }] }.',
      slides:
        'Return a JSON presentation spec. Schema: { "slides": [{ "layout": "title|bullets|two_column|quote", "title": string, "bullets": string[], "left": string[], "right": string[], "notes": string }] }. 3 to 6 slides.',
    };

    const sys = instructionsByKind[String(kind)] ?? instructionsByKind.drawing;

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: prompt.trim().slice(0, 1000),
      system_instruction: `${sys}\nReturn ONLY valid JSON with no markdown fences.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    });

    const spec = parseJsonOutput<Record<string, unknown>>(interaction.output_text, {});

    // Convert sheet cells array into map expected by our Formula evaluator
    if (kind === 'sheet' && Array.isArray(spec.sheets)) {
      spec.sheets = spec.sheets.map((s: { name?: string; cells?: Array<{ ref: string; raw: string; format?: string }> | Record<string, unknown> }) => {
        if (Array.isArray(s.cells)) {
          const map: Record<string, { raw: string; format?: string }> = {};
          for (const c of s.cells) {
            if (c?.ref) {
              map[String(c.ref).toUpperCase()] = {
                raw: String(c.raw ?? ''),
                ...(c.format ? { format: String(c.format) } : {}),
              };
            }
          }
          return { name: s.name || 'Sheet1', cells: map };
        }
        return s;
      });
    }

    res.json({ kind, spec });
  } catch (err) {
    const { status, message } = formatApiError(err, 'Unable to generate Studio item.');
    console.error('[/api/studio/generate]', err instanceof MissingKeyError ? err.message : err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/code/generate', async (req, res) => {
  try {
    const { prompt = '' } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: prompt.trim().slice(0, 1500),
      system_instruction:
        'Generate a clean, self-contained offline web app (no external CDNs). Return JSON: { "name": string, "kind": "web", "files": [{ "path": "index.html|style.css|app.js", "content": string }] }. Use a calm dark aesthetic (#0B0C0E background, #15171B surface, #F3EFE9 text, #FF8A3D accent).',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            kind: { type: 'string' },
            files: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  path: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['path', 'content'],
              },
            },
          },
          required: ['name', 'files'],
        },
      },
    });

    const parsed = parseJsonOutput<{ name?: string; files?: unknown[] }>(
      interaction.output_text,
      {}
    );
    res.json({
      id: `proj_${Date.now()}`,
      name: String(parsed.name || 'Generated App').slice(0, 48),
      kind: 'web',
      files: Array.isArray(parsed.files) ? parsed.files : [],
      updatedAt: Date.now(),
    });
  } catch (err) {
    const { status, message } = formatApiError(err, 'Unable to generate code project.');
    console.error('[/api/code/generate]', err instanceof MissingKeyError ? err.message : err);
    res.status(status).json({ error: message });
  }
});

const PORT = Number(process.env.PORT || 3000);

async function start() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Max OS server listening on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
