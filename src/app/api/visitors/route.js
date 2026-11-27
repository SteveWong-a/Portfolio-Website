import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { CONSTELLATION_MAP, CUSTOM_COLORS, SEEDED_VISITORS } from '@/lib/constellations';
import { containsProfanity, containsUrlOrHtml, sanitizeText } from '@/lib/moderation';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const VALID_DESIGN_IDS = [...Object.keys(CONSTELLATION_MAP), 'custom'];

const StarPointSchema = z.tuple([
  z.number().min(-1).max(1),
  z.number().min(-1).max(1),
]);

const EdgePairSchema = z.tuple([
  z.number().int().min(0).max(15),
  z.number().int().min(0).max(15),
]);

const VisitorInputSchema = z.object({
  clientRequestId: z.string().min(8).max(64).optional(),
  name: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(1, 'Please enter a name or handle.')
        .max(24, 'Name must be 24 characters or fewer.')
    ),
  designId: z.string().refine((id) => VALID_DESIGN_IDS.includes(id), {
    message: 'Please select a valid constellation design.',
  }),
  note: z
    .string()
    .optional()
    .default('')
    .transform(sanitizeText)
    .pipe(z.string().max(60, 'Note must be 60 characters or fewer.')),
  customStars: z.array(StarPointSchema).min(2).max(12).optional(),
  customEdges: z.array(EdgePairSchema).max(24).optional(),
  customColor: z
    .string()
    .refine((c) => CUSTOM_COLORS.includes(c))
    .optional(),
});

// In-memory fallback store when Supabase env vars are not configured
const MAX_VISITORS = 64;
const globalStore = globalThis;
if (!globalStore.__visitorConstellationStore) {
  globalStore.__visitorConstellationStore = [...SEEDED_VISITORS];
}
if (!globalStore.__visitorRateLimitMap) {
  globalStore.__visitorRateLimitMap = new Map();
}

const RATE_WINDOW_SEC = 600; // 10 minutes
const RATE_WINDOW_MS = RATE_WINDOW_SEC * 1000;
const RATE_LIMIT_MAX = 5;

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

function hashIp(ip) {
  const salt = process.env.RATE_LIMIT_SALT || 'telemetry-observatory-default-salt';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

function checkInMemoryRateLimit(ipHash) {
  const now = Date.now();
  const map = globalStore.__visitorRateLimitMap;
  const timestamps = (map.get(ipHash) || []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    map.set(ipHash, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  map.set(ipHash, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

function mapDbRowToVisitor(row) {
  return {
    id: row.id,
    name: row.name,
    designId: row.design_id,
    note: row.note || '',
    ...(row.design_id === 'custom' && Array.isArray(row.custom_stars)
      ? {
          customStars: row.custom_stars,
          customEdges: row.custom_edges || [],
          customColor: row.custom_color || '#00FFFF',
        }
      : {}),
    createdAt: row.created_at,
  };
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({
      visitors: globalStore.__visitorConstellationStore,
      storage: 'memory',
    });
  }

  const { data, error } = await supabase
    .from('visitor_constellations')
    .select('id, name, design_id, note, custom_stars, custom_edges, custom_color, created_at')
    .order('created_at', { ascending: false })
    .limit(MAX_VISITORS);

  if (error) {
    console.error('[GET /api/visitors] Supabase query failed:', error.message);
    return NextResponse.json({
      visitors: globalStore.__visitorConstellationStore,
      storage: 'memory-fallback',
    });
  }

  const dbVisitors = (data || []).map(mapDbRowToVisitor);
  const visitors = dbVisitors.length > 0 ? dbVisitors : SEEDED_VISITORS;
  return NextResponse.json({ visitors, storage: 'supabase' });
}

export async function POST(request) {
  let rawBody;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  // 1. Strict Zod validation before rate-limit/DB writes
  const parsed = VisitorInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Invalid submission.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { clientRequestId, name, designId, note, customStars, customEdges, customColor } =
    parsed.data;

  if (designId === 'custom' && (!customStars || customStars.length < 2)) {
    return NextResponse.json(
      { error: 'Place at least 2 stars to create a custom constellation.' },
      { status: 400 }
    );
  }

  // 2. Profanity & URL/HTML checks
  if (containsUrlOrHtml(name) || containsUrlOrHtml(note)) {
    return NextResponse.json(
      { error: 'Links and HTML tags are not permitted.' },
      { status: 400 }
    );
  }

  if (containsProfanity(name) || containsProfanity(note)) {
    return NextResponse.json(
      { error: 'Please keep names and notes appropriate for a public portfolio.' },
      { status: 400 }
    );
  }

  // 3. Rate limiting (DB-backed atomic RPC when Supabase is active, else in-memory)
  const ipHash = hashIp(getClientIp(request));
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data: rlData, error: rlError } = await supabase.rpc('check_visitor_rate_limit', {
      p_ip_hash: ipHash,
      p_window_seconds: RATE_WINDOW_SEC,
      p_max_attempts: RATE_LIMIT_MAX,
    });

    if (!rlError && Array.isArray(rlData) && rlData.length > 0) {
      const { allowed, retry_after_seconds } = rlData[0];
      if (!allowed) {
        return NextResponse.json(
          {
            error: `Too many submissions. Please wait ${retry_after_seconds}s before adding another.`,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(retry_after_seconds) },
          }
        );
      }
    } else {
      const memRate = checkInMemoryRateLimit(ipHash);
      if (!memRate.allowed) {
        return NextResponse.json(
          {
            error: `Too many submissions. Please wait ${memRate.retryAfterSec}s before adding another.`,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(memRate.retryAfterSec) },
          }
        );
      }
    }

    const cleanEdges =
      designId === 'custom'
        ? customEdges && customEdges.length > 0
          ? customEdges.filter(
              ([a, b]) => a < customStars.length && b < customStars.length && a !== b
            )
          : customStars.slice(0, -1).map((_, idx) => [idx, idx + 1])
        : null;

    const rowPayload = {
      client_request_id: clientRequestId || null,
      name,
      design_id: designId,
      note,
      custom_stars: designId === 'custom' ? customStars : null,
      custom_edges: cleanEdges,
      custom_color: designId === 'custom' ? customColor || '#00FFFF' : null,
    };

    const query = clientRequestId
      ? supabase
          .from('visitor_constellations')
          .upsert(rowPayload, { onConflict: 'client_request_id' })
      : supabase.from('visitor_constellations').insert(rowPayload);

    const { data: insertedRows, error: insertError } = await query
      .select('id, name, design_id, note, custom_stars, custom_edges, custom_color, created_at')
      .single();

    if (insertError) {
      console.error('[POST /api/visitors] Supabase insert failed:', insertError.message);
      return NextResponse.json(
        { error: 'Could not save constellation right now.' },
        { status: 500 }
      );
    }

    const { data: latestRows } = await supabase
      .from('visitor_constellations')
      .select('id, name, design_id, note, custom_stars, custom_edges, custom_color, created_at')
      .order('created_at', { ascending: false })
      .limit(MAX_VISITORS);

    const visitor = mapDbRowToVisitor(insertedRows);
    const visitors = (latestRows || []).map(mapDbRowToVisitor);

    return NextResponse.json({ visitor, visitors, storage: 'supabase' }, { status: 201 });
  }

  // Fallback in-memory path
  const rate = checkInMemoryRateLimit(ipHash);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many submissions. Please wait ${rate.retryAfterSec}s before adding another.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  const entry = {
    id: clientRequestId || `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    designId,
    note,
    ...(designId === 'custom'
      ? {
          customStars,
          customEdges:
            customEdges && customEdges.length > 0
              ? customEdges.filter(
                  ([a, b]) => a < customStars.length && b < customStars.length && a !== b
                )
              : customStars.slice(0, -1).map((_, idx) => [idx, idx + 1]),
          customColor: customColor || '#00FFFF',
        }
      : {}),
    createdAt: new Date().toISOString(),
  };

  const store = globalStore.__visitorConstellationStore;
  const existingIdx = clientRequestId ? store.findIndex((v) => v.id === clientRequestId) : -1;
  if (existingIdx >= 0) {
    return NextResponse.json(
      { visitor: store[existingIdx], visitors: store, storage: 'memory' },
      { status: 201 }
    );
  }

  store.push(entry);
  if (store.length > MAX_VISITORS) {
    const seededCount = SEEDED_VISITORS.length;
    store.splice(seededCount, store.length - MAX_VISITORS);
  }

  return NextResponse.json({ visitor: entry, visitors: store, storage: 'memory' }, { status: 201 });
}
