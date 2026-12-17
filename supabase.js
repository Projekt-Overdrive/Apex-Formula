import { createClient } from "@supabase/supabase-js";

const ALLOWED_CIRCUITS = new Set(["monza", "silverstone", "monaco", "spa", "suzuka", "interlagos"]);
const ALLOWED_MODES = new Set(["race", "timetrial"]);
const ALLOWED_STATUSES = new Set(["lobby", "running", "finished", "cancelled"]);
const ALLOWED_COMPOUNDS = new Set(["supersoft", "soft", "medium", "hard", "inter", "wet"]);
const ALLOWED_WEATHER_PRESETS = new Set(["auto", "clear", "sunset", "twilight", "overcast", "drizzle", "rain", "dynamic"]);
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const WEATHER_PRESET_META = {
  auto: { id: "auto", name: "Synced Weather", badge: "WORLD CLOCK", desc: "Deterministic live weather shared by all drivers on this circuit" },
  clear: { id: "clear", name: "Clear Sun", condition: "clear", timeOfDay: "day", wetness: 0, rainIntensity: 0, ambientTempC: 29, dynamic: false, label: "Clear Sun · Dry" },
  sunset: { id: "sunset", name: "Golden Sunset", condition: "sunset", timeOfDay: "sunset", wetness: 0, rainIntensity: 0, ambientTempC: 23, dynamic: false, label: "Golden Sunset · Dry" },
  twilight: { id: "twilight", name: "Twilight Floodlights", condition: "twilight", timeOfDay: "twilight", wetness: 0.08, rainIntensity: 0, ambientTempC: 19, dynamic: false, label: "Twilight Lights · Cool" },
  overcast: { id: "overcast", name: "Overcast Mist", condition: "overcast", timeOfDay: "overcast", wetness: 0.16, rainIntensity: 0, ambientTempC: 18, dynamic: false, label: "Overcast Mist · Damp" },
  drizzle: { id: "drizzle", name: "Light Rain", condition: "drizzle", timeOfDay: "overcast", wetness: 0.50, rainIntensity: 0.46, ambientTempC: 16, dynamic: false, label: "Light Rain · Damp Track" },
  rain: { id: "rain", name: "Heavy Storm", condition: "rain", timeOfDay: "storm", wetness: 0.92, rainIntensity: 0.96, ambientTempC: 14, dynamic: false, label: "Heavy Storm · Standing Water" },
  dynamic: { id: "dynamic", name: "Dynamic Squall", condition: "overcast", timeOfDay: "overcast", wetness: 0.24, rainIntensity: 0.15, ambientTempC: 17, dynamic: true, label: "Dynamic Squall · Shifting" },
};

const CIRCUIT_WEATHER_TABLE = {
  monza: [
    ["clear", 48], ["sunset", 20], ["overcast", 14], ["drizzle", 10], ["rain", 8],
  ],
  silverstone: [
    ["overcast", 32], ["drizzle", 30], ["clear", 18], ["rain", 14], ["dynamic", 6],
  ],
  monaco: [
    ["clear", 42], ["sunset", 24], ["drizzle", 16], ["overcast", 10], ["rain", 8],
  ],
  spa: [
    ["drizzle", 32], ["rain", 24], ["overcast", 24], ["dynamic", 12], ["clear", 8],
  ],
  suzuka: [
    ["twilight", 34], ["clear", 24], ["drizzle", 18], ["rain", 16], ["overcast", 8],
  ],
  interlagos: [
    ["rain", 26], ["dynamic", 20], ["sunset", 22], ["clear", 20], ["drizzle", 12],
  ],
};

function hashWeatherInt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveSyncedCircuitWeather(circuitId = "monza", presetOverride = "auto", nowMs = Date.now()) {
  const safeCircuit = ALLOWED_CIRCUITS.has(circuitId) ? circuitId : "monza";
  const safePreset = ALLOWED_WEATHER_PRESETS.has(presetOverride) ? presetOverride : "auto";
  const epochSlot = Math.floor(Math.max(0, Number(nowMs) || Date.now()) / (15 * 60 * 1000));
  const seed = hashWeatherInt(`${safeCircuit}:${epochSlot}:${safePreset}`);
  let pickedKey = safePreset;
  if (pickedKey === "auto") {
    const weights = CIRCUIT_WEATHER_TABLE[safeCircuit] || CIRCUIT_WEATHER_TABLE.monza;
    const total = weights.reduce((acc, w) => acc + w[1], 0);
    let roll = (seed % 1000) / 1000 * total;
    pickedKey = weights[0][0];
    for (const [cond, wt] of weights) {
      roll -= wt;
      if (roll <= 0) {
        pickedKey = cond;
        break;
      }
    }
  }
  const base = WEATHER_PRESET_META[pickedKey] || WEATHER_PRESET_META.clear;
  return {
    preset: safePreset,
    condition: base.condition,
    timeOfDay: base.timeOfDay,
    wetness: base.wetness,
    rainIntensity: base.rainIntensity,
    ambientTempC: base.ambientTempC,
    dynamic: Boolean(base.dynamic),
    seed,
    epochSlot,
    label: base.label,
  };
}

export function sanitizeWeatherPayload(raw, circuitId = "monza") {
  if (!raw || typeof raw !== "object") return resolveSyncedCircuitWeather(circuitId, "auto");
  const preset = ALLOWED_WEATHER_PRESETS.has(raw.preset) ? raw.preset : "auto";
  const cond = ALLOWED_WEATHER_PRESETS.has(raw.condition) && raw.condition !== "auto" && raw.condition !== "dynamic"
    ? raw.condition
    : (WEATHER_PRESET_META[preset]?.condition || "clear");
  const base = WEATHER_PRESET_META[cond] || WEATHER_PRESET_META.clear;
  const wetRaw = Number(raw.wetness);
  const rainRaw = Number(raw.rainIntensity);
  const tempRaw = Number(raw.ambientTempC);
  const seedRaw = Number(raw.seed);
  const epochRaw = Number(raw.epochSlot);
  const timeOfDay = ["day", "sunset", "twilight", "overcast", "storm"].includes(raw.timeOfDay)
    ? raw.timeOfDay
    : base.timeOfDay;
  return {
    preset,
    condition: cond,
    timeOfDay,
    wetness: Number.isFinite(wetRaw) ? Math.max(0, Math.min(1, Number(wetRaw.toFixed(3)))) : base.wetness,
    rainIntensity: Number.isFinite(rainRaw) ? Math.max(0, Math.min(1, Number(rainRaw.toFixed(3)))) : base.rainIntensity,
    ambientTempC: Number.isFinite(tempRaw) ? Math.max(8, Math.min(42, Math.round(tempRaw))) : base.ambientTempC,
    dynamic: typeof raw.dynamic === "boolean" ? raw.dynamic : preset === "dynamic",
    seed: Number.isFinite(seedRaw) ? Math.abs(Math.round(seedRaw)) : resolveSyncedCircuitWeather(circuitId, preset).seed,
    epochSlot: Number.isFinite(epochRaw) ? Math.max(0, Math.round(epochRaw)) : Math.floor(Date.now() / (15 * 60 * 1000)),
    label: sanitizeText(raw.label, base.label, 48),
  };
}

export function evalRaceWeatherState(baseWeather, raceElapsedS = 0, circuitId = "monza") {
  const w = sanitizeWeatherPayload(baseWeather, circuitId);
  if (!w.dynamic) return w;
  const phaseOffset = ((w.seed % 100) / 100) * Math.PI * 2;
  const t = Math.max(0, Number(raceElapsedS) || 0);
  const wave = 0.5 - 0.5 * Math.cos(phaseOffset * 0.25 + (t / 70) * Math.PI);
  const rainIntensity = Math.max(0, Math.min(1, (wave - 0.28) / 0.58));
  const wetness = Math.max(0.08, Math.min(0.95, 0.14 + wave * 0.82));
  const condition = rainIntensity >= 0.62 ? "rain" : rainIntensity >= 0.16 ? "drizzle" : "overcast";
  const timeOfDay = rainIntensity >= 0.62 ? "storm" : "overcast";
  const ambientTempC = Math.round(20 - wetness * 6);
  const label = condition === "rain"
    ? "Squall · Heavy Rain"
    : condition === "drizzle"
      ? "Squall · Light Shower"
      : "Squall · Drying Track";
  return {
    ...w,
    condition,
    timeOfDay,
    wetness: Number(wetness.toFixed(3)),
    rainIntensity: Number(rainIntensity.toFixed(3)),
    ambientTempC,
    label,
  };
}

function sanitizeUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}

const SUPABASE_URL = sanitizeUrl(import.meta.env?.VITE_SUPABASE_URL ?? "");
const SUPABASE_ANON_KEY = typeof import.meta.env?.VITE_SUPABASE_ANON_KEY === "string"
  ? import.meta.env.VITE_SUPABASE_ANON_KEY.trim()
  : "";

const DRIVER_SESSION_STORAGE_KEY = "apex_driver_session_v1";
let client = null;
let driverSessionToken = "";
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 4 } },
  });
} else {
  try {
    driverSessionToken = localStorage.getItem(DRIVER_SESSION_STORAGE_KEY) || "";
  } catch {
    driverSessionToken = "";
  }
}

function setDriverToken(token) {
  driverSessionToken = typeof token === "string" ? token : "";
  if (!client) {
    try {
      if (driverSessionToken) localStorage.setItem(DRIVER_SESSION_STORAGE_KEY, driverSessionToken);
      else localStorage.removeItem(DRIVER_SESSION_STORAGE_KEY);
    } catch {}
  }
}

const isStaticPagesHost = typeof window !== "undefined" && /\.github\.io$/i.test(window.location?.hostname || "");
let staticHostMissingApi = false;

export function getOnlineBackendKind() {
  if (client) return "supabase";
  if (staticHostMissingApi || isStaticPagesHost) return "offline";
  return "server";
}

export function isSupabaseConfigured() {
  if (client) return true;
  if (staticHostMissingApi || isStaticPagesHost) return false;
  return true;
}

async function apiJson(url, options = {}) {
  const isApiRoute = String(url).startsWith("/api/");
  if (staticHostMissingApi || (isStaticPagesHost && isApiRoute)) {
    return {
      ok: false,
      status: 0,
      payload: null,
      staticMissingApi: true,
      error: new Error("Online server not available on static hosting. Configure Supabase keys or run the Node server for online multiplayer.")
    };
  }
  try {
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    if (driverSessionToken && !headers.Authorization) {
      headers.Authorization = `Bearer ${driverSessionToken}`;
    }
    const res = await fetch(url, { ...options, headers });
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    let payload = null;
    if (ct.includes("application/json") || ct.includes("+json")) {
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }
    }
    if (!res.ok) {
      if (isApiRoute && (res.status === 404 || payload === null)) {
        staticHostMissingApi = true;
        return {
          ok: false,
          status: res.status,
          payload: null,
          staticMissingApi: true,
          error: new Error("Online server not available on static hosting. Configure Supabase keys or run the Node server for online multiplayer.")
        };
      }
      const msg = payload?.error?.message || payload?.message || `Server request failed (${res.status})`;
      return { ok: false, status: res.status, payload, error: new Error(msg) };
    }
    if (isApiRoute && payload === null) {
      staticHostMissingApi = true;
      return {
        ok: false,
        status: 404,
        payload: null,
        staticMissingApi: true,
        error: new Error("Online server not available on static hosting.")
      };
    }
    if (payload?.error) {
      return { ok: false, status: res.status, payload, error: new Error(payload.error.message || "Request error") };
    }
    return { ok: true, status: res.status, payload, error: null };
  } catch (err) {
    return { ok: false, status: 0, payload: null, error: err instanceof Error ? err : new Error("Network error") };
  }
}

export function sanitizeText(raw, fallback = "Driver", maxLen = 32) {
  if (typeof raw !== "string") return fallback;
  const clean = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, maxLen);
  return clean || fallback;
}

export function sanitizeRoomCode(raw) {
  if (typeof raw !== "string") return "";
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

function generateRoomCode(len = 6) {
  let code = "";
  for (let i = 0; i < len; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

function sanitizeMaxPlayers(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(2, Math.min(100, n));
}

function sanitizeWagerCoins(raw) {
  if (raw === null || raw === undefined || raw === "") return 0;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function finiteOrNull(raw) {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Number(n.toFixed(3)) : null;
}

function sanitizeTraitsList(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 40);
    if (clean && !out.includes(clean)) out.push(clean);
    if (out.length >= 2) break;
  }
  return out;
}

function sanitizeAbilityCast(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = typeof raw.id === "string" ? raw.id.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 40) : "";
  const seq = Math.max(0, Math.round(Number(raw.seq) || 0));
  const untilMs = Math.max(0, Math.round(Number(raw.untilMs) || 0));
  if (!id && seq <= 0) return null;
  return { id, seq, untilMs };
}

function normalizeDriverEntry(d) {
  const rawComp = typeof d?.compound === "string" ? d.compound.toLowerCase().trim() : "";
  const entry = {
    driverId: sanitizeText(d?.driverId, "drv-" + Math.random().toString(36).slice(2, 8), 28),
    driverName: sanitizeText(d?.driverName, "Driver 1", 32),
    driverCode: sanitizeText(d?.driverCode, "DRV", 6).toUpperCase(),
    teamColor: typeof d?.teamColor === "string" && /^#[0-9A-Fa-f]{6}$/.test(d.teamColor) ? d.teamColor : "#E10600",
    carLabel: sanitizeText(d?.carLabel, "F1 Chassis", 40),
    compound: ALLOWED_COMPOUNDS.has(rawComp) ? rawComp : "medium",
    isHost: Boolean(d?.isHost),
    lap: Math.max(1, Math.round(Number(d?.lap) || 1)),
    position: Math.max(1, Math.round(Number(d?.position) || 1)),
    progress: Number.isFinite(Number(d?.progress)) ? Number(Number(d.progress).toFixed(3)) : 0,
    trackT: Number.isFinite(Number(d?.trackT)) ? Number(Number(d.trackT).toFixed(4)) : 0,
    bestLapMs: Number.isFinite(Number(d?.bestLapMs)) && Number(d.bestLapMs) > 0 ? Math.round(Number(d.bestLapMs)) : null,
    status: ["waiting", "racing", "finished", "dnf"].includes(d?.status) ? d.status : "waiting",
    x: finiteOrNull(d?.x),
    y: finiteOrNull(d?.y),
    z: finiteOrNull(d?.z),
    yaw: finiteOrNull(d?.yaw),
    speed: finiteOrNull(d?.speed),
    traits: sanitizeTraitsList(d?.traits),
    abilityCast: sanitizeAbilityCast(d?.abilityCast),
    health: d?.health && typeof d.health === "object"
      ? {
          leftWing: Math.max(0, Math.min(100, Math.round(Number(d.health.leftWing) ?? 100))),
          rightWing: Math.max(0, Math.min(100, Math.round(Number(d.health.rightWing) ?? 100))),
          chassis: Math.max(0, Math.min(100, Math.round(Number(d.health.chassis) ?? 100))),
          powerUnit: Math.max(0, Math.min(100, Math.round(Number(d.health.powerUnit) ?? 100))),
        }
      : { leftWing: 100, rightWing: 100, chassis: 100, powerUnit: 100 },
    updatedAt: new Date().toISOString(),
  };
  if (d?.roomMaxPlayers !== undefined) entry.roomMaxPlayers = sanitizeMaxPlayers(d.roomMaxPlayers);
  if (d?.roomWagerCoins !== undefined) entry.roomWagerCoins = sanitizeWagerCoins(d.roomWagerCoins);
  if (d?.roomIsPrivate !== undefined) entry.roomIsPrivate = Boolean(d.roomIsPrivate);
  if (d?.roomTraitsDisabled !== undefined) entry.roomTraitsDisabled = Boolean(d.roomTraitsDisabled);
  if (d?.roomWeather && typeof d.roomWeather === "object") entry.roomWeather = sanitizeWeatherPayload(d.roomWeather);
  return entry;
}

function upsertParticipant(list, entry) {
  const arr = Array.isArray(list) ? list.map(normalizeDriverEntry) : [];
  const norm = normalizeDriverEntry(entry);
  const idx = arr.findIndex((p) => p.driverId === norm.driverId);
  if (idx >= 0) {
    const prev = arr[idx];
    const merged = { ...prev, ...norm, isHost: prev.isHost || norm.isHost };
    if (norm.roomMaxPlayers === undefined && prev.roomMaxPlayers !== undefined) merged.roomMaxPlayers = prev.roomMaxPlayers;
    if (norm.roomWagerCoins === undefined && prev.roomWagerCoins !== undefined) merged.roomWagerCoins = prev.roomWagerCoins;
    if (norm.roomIsPrivate === undefined && prev.roomIsPrivate !== undefined) merged.roomIsPrivate = prev.roomIsPrivate;
    if (norm.roomTraitsDisabled === undefined && prev.roomTraitsDisabled !== undefined) merged.roomTraitsDisabled = prev.roomTraitsDisabled;
    if (norm.roomWeather === undefined && prev.roomWeather !== undefined) merged.roomWeather = prev.roomWeather;
    arr[idx] = merged;
  } else {
    arr.push(norm);
  }
  return arr;
}

export function getMatchMaxPlayers(match) {
  if (match && match.max_players !== undefined && match.max_players !== null) {
    return sanitizeMaxPlayers(match.max_players);
  }
  const parts = Array.isArray(match?.participants) ? match.participants : [];
  for (const p of parts) {
    if (p && p.roomMaxPlayers !== undefined && p.roomMaxPlayers !== null) {
      return sanitizeMaxPlayers(p.roomMaxPlayers);
    }
  }
  return null;
}

export function getMatchWagerCoins(match) {
  if (match && match.wager_coins !== undefined && match.wager_coins !== null) {
    return sanitizeWagerCoins(match.wager_coins);
  }
  const parts = Array.isArray(match?.participants) ? match.participants : [];
  for (const p of parts) {
    if (p && p.roomWagerCoins !== undefined && p.roomWagerCoins !== null) {
      return sanitizeWagerCoins(p.roomWagerCoins);
    }
  }
  return 0;
}

export function getMatchIsPrivate(match) {
  if (match && typeof match.is_private === "boolean") {
    return match.is_private;
  }
  const parts = Array.isArray(match?.participants) ? match.participants : [];
  for (const p of parts) {
    if (p && typeof p.roomIsPrivate === "boolean") {
      return p.roomIsPrivate;
    }
  }
  return false;
}

export function getMatchTraitsDisabled(match) {
  if (match && typeof match.traits_disabled === "boolean") {
    return match.traits_disabled;
  }
  const parts = Array.isArray(match?.participants) ? match.participants : [];
  for (const p of parts) {
    if (p && typeof p.roomTraitsDisabled === "boolean") {
      return p.roomTraitsDisabled;
    }
  }
  return false;
}

export function getMatchWeather(match) {
  const cId = ALLOWED_CIRCUITS.has(match?.circuit_id) ? match.circuit_id : "monza";
  if (match && match.weather && typeof match.weather === "object") {
    return sanitizeWeatherPayload(match.weather, cId);
  }
  const parts = Array.isArray(match?.participants) ? match.participants : [];
  for (const p of parts) {
    if (p && p.roomWeather && typeof p.roomWeather === "object") {
      return sanitizeWeatherPayload(p.roomWeather, cId);
    }
  }
  return resolveSyncedCircuitWeather(cId, "auto");
}

function normalizeMatchRow(row) {
  if (!row) return row;
  return {
    ...row,
    max_players: getMatchMaxPlayers(row),
    wager_coins: getMatchWagerCoins(row),
    is_private: getMatchIsPrivate(row),
    traits_disabled: getMatchTraitsDisabled(row),
    weather: getMatchWeather(row),
  };
}

export const APEX_MATCHES_SQL = `create table if not exists public.apex_matches (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (char_length(room_code) between 4 and 12),
  host_name text not null default 'Driver 1' check (char_length(host_name) between 1 and 40),
  circuit_id text not null check (circuit_id in ('monza', 'silverstone', 'monaco', 'spa', 'suzuka', 'interlagos')),
  session_mode text not null default 'race' check (session_mode in ('race', 'timetrial')),
  total_laps integer not null default 5 check (total_laps between 1 and 50),
  max_players integer check (max_players is null or max_players between 2 and 100),
  wager_coins integer not null default 0 check (wager_coins >= 0),
  is_private boolean not null default false,
  traits_disabled boolean not null default false,
  weather jsonb not null default '{}'::jsonb,
  status text not null default 'lobby' check (status in ('lobby', 'running', 'finished', 'cancelled')),
  started_at timestamptz,
  finished_at timestamptz,
  winner_name text,
  best_lap_ms integer check (best_lap_ms is null or best_lap_ms > 0),
  participants jsonb not null default '[]'::jsonb,
  results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.apex_matches drop constraint if exists apex_matches_circuit_id_check;
alter table public.apex_matches add constraint apex_matches_circuit_id_check
  check (circuit_id in ('monza', 'silverstone', 'monaco', 'spa', 'suzuka', 'interlagos'));
alter table public.apex_matches add column if not exists max_players integer check (max_players is null or max_players between 2 and 100);
alter table public.apex_matches add column if not exists wager_coins integer not null default 0 check (wager_coins >= 0);
alter table public.apex_matches add column if not exists is_private boolean not null default false;
alter table public.apex_matches add column if not exists traits_disabled boolean not null default false;
alter table public.apex_matches add column if not exists weather jsonb not null default '{}'::jsonb;

create index if not exists idx_apex_matches_status_created
  on public.apex_matches (status, created_at desc);

create or replace function public.set_apex_matches_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_apex_matches_updated_at on public.apex_matches;
create trigger trg_apex_matches_updated_at
  before update on public.apex_matches
  for each row
  execute function public.set_apex_matches_updated_at();

alter table public.apex_matches enable row level security;

drop policy if exists "apex_matches_select_all" on public.apex_matches;
create policy "apex_matches_select_all"
  on public.apex_matches for select
  to anon, authenticated
  using (true);

drop policy if exists "apex_matches_insert_all" on public.apex_matches;
create policy "apex_matches_insert_all"
  on public.apex_matches for insert
  to anon, authenticated
  with check (char_length(room_code) between 4 and 12 and status in ('lobby', 'running', 'finished'));

drop policy if exists "apex_matches_update_all" on public.apex_matches;
create policy "apex_matches_update_all"
  on public.apex_matches for update
  to anon, authenticated
  using (true)
  with check (status in ('lobby', 'running', 'finished', 'cancelled'));

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.apex_matches to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'apex_matches'
  ) then
    alter publication supabase_realtime add table public.apex_matches;
  end if;
end $$;`;

export async function listApexMatches(limit = 20) {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 20));
  if (!client) {
    const res = await apiJson(`/api/matches?limit=${safeLimit}`);
    const list = Array.isArray(res.payload?.data)
      ? res.payload.data.map(normalizeMatchRow).filter((m) => !m.is_private)
      : [];
    return { data: list, error: res.error, notConfigured: false };
  }
  const { data, error } = await client
    .from("apex_matches")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(Math.min(100, safeLimit * 2));
  const publicMatches = Array.isArray(data)
    ? data.map(normalizeMatchRow).filter((m) => !m.is_private).slice(0, safeLimit)
    : [];
  return { data: publicMatches, error, notConfigured: false };
}

export async function createApexMatch({ hostName, circuitId, sessionMode, totalLaps, maxPlayers = null, wagerCoins = 0, isPrivate = false, traitsDisabled = false, weather = null, weatherPreset = "auto", driver, initialStatus = "lobby" }) {
  const safeCircuit = ALLOWED_CIRCUITS.has(circuitId) ? circuitId : "monza";
  const resolvedWeather = weather && typeof weather === "object"
    ? sanitizeWeatherPayload(weather, safeCircuit)
    : resolveSyncedCircuitWeather(safeCircuit, weatherPreset || "auto");
  if (!client) {
    const res = await apiJson("/api/matches", {
      method: "POST",
      body: JSON.stringify({
        hostName,
        circuitId: safeCircuit,
        sessionMode,
        totalLaps,
        maxPlayers,
        wagerCoins,
        isPrivate,
        traitsDisabled,
        weather: resolvedWeather,
        driver,
        initialStatus,
      }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const safeMode = ALLOWED_MODES.has(sessionMode) ? sessionMode : "race";
  const safeLaps = Math.max(1, Math.min(50, Math.round(Number(totalLaps) || 5)));
  const safeMaxPlayers = sanitizeMaxPlayers(maxPlayers);
  const safeWager = sanitizeWagerCoins(wagerCoins);
  const safePrivate = Boolean(isPrivate);
  const safeTraitsDisabled = Boolean(traitsDisabled);
  const safeStatus = ALLOWED_STATUSES.has(initialStatus) ? initialStatus : "lobby";
  const safeHost = sanitizeText(hostName, "Driver 1", 40);
  const participants = driver
    ? [normalizeDriverEntry({ ...driver, isHost: true, roomMaxPlayers: safeMaxPlayers, roomWagerCoins: safeWager, roomIsPrivate: safePrivate, roomTraitsDisabled: safeTraitsDisabled, roomWeather: resolvedWeather })]
    : [];

  for (let attempt = 0; attempt < 3; attempt++) {
    const roomCode = generateRoomCode(6);
    const basePayload = {
      room_code: roomCode,
      host_name: safeHost,
      circuit_id: safeCircuit,
      session_mode: safeMode,
      total_laps: safeLaps,
      status: safeStatus,
      started_at: safeStatus === "running" ? new Date().toISOString() : null,
      participants,
    };
    const fullPayload = {
      ...basePayload,
      max_players: safeMaxPlayers,
      wager_coins: safeWager,
      is_private: safePrivate,
      traits_disabled: safeTraitsDisabled,
      weather: resolvedWeather,
    };
    let { data, error } = await client
      .from("apex_matches")
      .insert(fullPayload)
      .select()
      .single();
    if (error && (error.code === "42703" || error.code === "PGRST204" || /column|schema cache/i.test(error.message || ""))) {
      const retry = await client
        .from("apex_matches")
        .insert(basePayload)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (!error) return { data: normalizeMatchRow(data), error: null, notConfigured: false };
    if (error.code !== "23505") return { data: null, error, notConfigured: false };
  }
  return { data: null, error: new Error("Failed to allocate unique room code."), notConfigured: false };
}

export async function joinApexMatch(roomCode, driver, { availableCoins = null } = {}) {
  const code = sanitizeRoomCode(roomCode);
  if (code.length < 4) return { data: null, error: new Error("Enter a valid room code."), notConfigured: false, wagerCharged: 0 };
  if (!client) {
    const res = await apiJson("/api/matches/join", {
      method: "POST",
      body: JSON.stringify({ roomCode: code, driver, availableCoins }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
      wagerCharged: Number(res.payload?.wagerCharged) || 0,
    };
  }

  const { data: match, error: findErr } = await client
    .from("apex_matches")
    .select("*")
    .eq("room_code", code)
    .maybeSingle();
  if (findErr) return { data: null, error: findErr, notConfigured: false, wagerCharged: 0 };
  if (!match) return { data: null, error: new Error(`No match found for code ${code}.`), notConfigured: false, wagerCharged: 0 };
  if (match.status === "finished" || match.status === "cancelled") {
    return { data: normalizeMatchRow(match), error: new Error(`Match ${code} is already ${match.status}.`), notConfigured: false, wagerCharged: 0 };
  }

  const currentParticipants = Array.isArray(match.participants) ? match.participants : [];
  const alreadyJoined = Boolean(driver?.driverId && currentParticipants.some((p) => p.driverId === driver.driverId));
  const maxPlayers = getMatchMaxPlayers(match);
  const wagerCoins = getMatchWagerCoins(match);

  if (!alreadyJoined) {
    if (maxPlayers !== null && currentParticipants.length >= maxPlayers) {
      return {
        data: normalizeMatchRow(match),
        error: new Error(`Room ${code} is full (${currentParticipants.length}/${maxPlayers} players).`),
        notConfigured: false,
        wagerCharged: 0,
      };
    }
    if (wagerCoins > 0 && availableCoins !== null && Number(availableCoins) < wagerCoins) {
      return {
        data: normalizeMatchRow(match),
        error: new Error(`Room ${code} requires a ${wagerCoins.toLocaleString()} Coin wager (you have ${Math.max(0, Math.round(Number(availableCoins) || 0)).toLocaleString()} Coins).`),
        notConfigured: false,
        wagerCharged: 0,
      };
    }
  }

  const nextParticipants = upsertParticipant(match.participants, { ...driver, isHost: false });
  const { data, error } = await client
    .from("apex_matches")
    .update({ participants: nextParticipants })
    .eq("id", match.id)
    .select()
    .single();
  return {
    data: normalizeMatchRow(data),
    error,
    notConfigured: false,
    wagerCharged: !error && !alreadyJoined ? wagerCoins : 0,
  };
}

export async function leaveApexMatch(matchId, driverId) {
  if (!matchId || !driverId) return { data: null, error: null, notConfigured: false };
  if (!client) {
    const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}/leave`, {
      method: "POST",
      body: JSON.stringify({ driverId }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const { data: existing, error: readErr } = await client
    .from("apex_matches")
    .select("participants, status, host_name")
    .eq("id", matchId)
    .maybeSingle();
  if (readErr || !existing) return { data: null, error: readErr, notConfigured: false };
  const current = Array.isArray(existing.participants) ? existing.participants : [];
  const nextParticipants = current.filter((p) => p?.driverId !== driverId);
  let nextHostName = existing.host_name;
  let nextStatus = existing.status;
  if (nextParticipants.length > 0 && !nextParticipants.some((p) => p?.isHost)) {
    nextParticipants[0] = { ...nextParticipants[0], isHost: true };
    nextHostName = nextParticipants[0].driverName || nextHostName;
  } else if (nextParticipants.length === 0 && existing.status === "lobby") {
    nextStatus = "cancelled";
  }
  const { data, error } = await client
    .from("apex_matches")
    .update({ participants: nextParticipants, host_name: nextHostName, status: nextStatus })
    .eq("id", matchId)
    .select()
    .single();
  return { data: normalizeMatchRow(data), error, notConfigured: false };
}

export async function launchApexMatch(matchId, driverPatch) {
  if (!matchId) return { data: null, error: null, notConfigured: false };
  if (!client) {
    const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}/launch`, {
      method: "POST",
      body: JSON.stringify({ driverPatch }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const { data: existing, error: readErr } = await client
    .from("apex_matches")
    .select("participants")
    .eq("id", matchId)
    .maybeSingle();
  if (readErr) return { data: null, error: readErr, notConfigured: false };
  const nextParticipants = driverPatch
    ? upsertParticipant(existing?.participants, { ...driverPatch, status: "racing" })
    : (existing?.participants || []);
  const { data, error } = await client
    .from("apex_matches")
    .update({
      status: "running",
      started_at: new Date().toISOString(),
      participants: nextParticipants,
    })
    .eq("id", matchId)
    .select()
    .single();
  return { data: normalizeMatchRow(data), error, notConfigured: false };
}

export async function updateApexMatchTraitsRule(matchId, driverId, traitsDisabled, weatherPreset = null) {
  if (!matchId) return { data: null, error: null, notConfigured: false };
  const hasTraits = typeof traitsDisabled === "boolean";
  const hasWeather = typeof weatherPreset === "string" && ALLOWED_WEATHER_PRESETS.has(weatherPreset);
  if (!client) {
    const body = { driverId };
    if (hasTraits) body.traitsDisabled = traitsDisabled;
    if (hasWeather) body.weatherPreset = weatherPreset;
    const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}/settings`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const { data: existing, error: readErr } = await client
    .from("apex_matches")
    .select("participants, status, circuit_id")
    .eq("id", matchId)
    .maybeSingle();
  if (readErr || !existing) return { data: null, error: readErr, notConfigured: false };
  if (existing.status !== "lobby") {
    return { data: normalizeMatchRow(existing), error: new Error("Match settings can only be changed while in lobby."), notConfigured: false };
  }
  const nextWeather = hasWeather
    ? resolveSyncedCircuitWeather(existing.circuit_id || "monza", weatherPreset)
    : null;
  const nextParticipants = (Array.isArray(existing.participants) ? existing.participants : []).map((p) => {
    if (!p?.isHost) return p;
    const patched = { ...p };
    if (hasTraits) patched.roomTraitsDisabled = traitsDisabled;
    if (nextWeather) patched.roomWeather = nextWeather;
    return patched;
  });
  const updateBody = { participants: nextParticipants };
  if (hasTraits) updateBody.traits_disabled = traitsDisabled;
  if (nextWeather) updateBody.weather = nextWeather;
  let { data, error } = await client
    .from("apex_matches")
    .update(updateBody)
    .eq("id", matchId)
    .select()
    .single();
  if (error && (error.code === "42703" || error.code === "PGRST204" || /column|schema cache/i.test(error.message || ""))) {
    const retry = await client
      .from("apex_matches")
      .update({ participants: nextParticipants })
      .eq("id", matchId)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }
  return { data: normalizeMatchRow(data), error, notConfigured: false };
}

export async function syncApexMatchDriver(matchId, driverPatch) {
  if (!matchId || !driverPatch) return { data: null, error: null, notConfigured: false };
  if (!client) {
    const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}/sync`, {
      method: "POST",
      body: JSON.stringify({ driverPatch }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const { data: existing, error: readErr } = await client
    .from("apex_matches")
    .select("participants, status")
    .eq("id", matchId)
    .maybeSingle();
  if (readErr || !existing) return { data: null, error: readErr, notConfigured: false };
  if (existing.status === "cancelled") return { data: normalizeMatchRow(existing), error: null, notConfigured: false };
  const nextParticipants = upsertParticipant(existing.participants, driverPatch);
  const { data, error } = await client
    .from("apex_matches")
    .update({ participants: nextParticipants })
    .eq("id", matchId)
    .select()
    .single();
  return { data: normalizeMatchRow(data), error, notConfigured: false };
}

export async function recordApexMatchResult({ matchId, driverPatch, winnerName, bestLapMs, results }) {
  if (!matchId) return { data: null, error: null, notConfigured: false };
  const safeResults = Array.isArray(results) ? results : [];
  const safeWinner = sanitizeText(winnerName, "Driver", 40);
  const safeBest = Number.isFinite(Number(bestLapMs)) && Number(bestLapMs) > 0 ? Math.round(Number(bestLapMs)) : null;

  if (!client) {
    const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}/finish`, {
      method: "POST",
      body: JSON.stringify({ driverPatch, winnerName: safeWinner, bestLapMs: safeBest, results: safeResults }),
    });
    return {
      data: res.payload?.data ? normalizeMatchRow(res.payload.data) : null,
      error: res.error,
      notConfigured: false,
    };
  }

  const { data: existing } = await client
    .from("apex_matches")
    .select("participants, best_lap_ms")
    .eq("id", matchId)
    .maybeSingle();
  const nextParticipants = driverPatch
    ? upsertParticipant(existing?.participants, driverPatch)
    : (existing?.participants || []);
  const bestOfMatch = existing?.best_lap_ms && safeBest
    ? Math.min(existing.best_lap_ms, safeBest)
    : (safeBest || existing?.best_lap_ms || null);
  const { data, error } = await client
    .from("apex_matches")
    .update({
      status: "finished",
      finished_at: new Date().toISOString(),
      winner_name: safeWinner,
      best_lap_ms: bestOfMatch,
      participants: nextParticipants,
      results: safeResults,
    })
    .eq("id", matchId)
    .select()
    .single();
  return { data: normalizeMatchRow(data), error, notConfigured: false };
}

export function subscribeToApexMatch(matchId, onChange) {
  if (!matchId) return () => {};
  if (!client) {
    if (staticHostMissingApi || isStaticPagesHost) return () => {};
    let closed = false;
    let es = null;
    let pollTimer = null;
    let lastSseAt = 0;

    const pollOnce = async () => {
      if (closed || staticHostMissingApi) return;
      const res = await apiJson(`/api/matches/${encodeURIComponent(matchId)}`);
      if (!closed && res.ok && res.payload?.data) {
        onChange(normalizeMatchRow(res.payload.data));
      }
    };

    const ensurePollTimer = (immediate = false) => {
      if (closed) return;
      if (immediate) pollOnce();
      if (pollTimer) return;
      pollTimer = setInterval(() => {
        if (closed) return;
        if (Date.now() - lastSseAt < 1400) return;
        pollOnce();
      }, 1600);
    };

    try {
      es = new EventSource(`/api/matches/${encodeURIComponent(matchId)}/stream`);
      es.onmessage = (ev) => {
        if (closed || !ev?.data) return;
        try {
          const row = JSON.parse(ev.data);
          if (row) {
            lastSseAt = Date.now();
            onChange(normalizeMatchRow(row));
          }
        } catch {}
      };
      es.onerror = () => {
        if (!closed) ensurePollTimer(true);
      };
      ensurePollTimer(false);
    } catch {
      ensurePollTimer(true);
    }

    return () => {
      closed = true;
      if (es) {
        try { es.close(); } catch {}
        es = null;
      }
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };
  }
  const channel = client
    .channel(`apex-match-${matchId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "apex_matches", filter: `id=eq.${matchId}` },
      (payload) => {
        if (payload?.new) onChange(normalizeMatchRow(payload.new));
      }
    )
    .subscribe();
  return () => {
    try {
      client.removeChannel(channel);
    } catch {}
  };
}

export const APEX_DRIVERS_SQL = `create extension if not exists pgcrypto;

create table if not exists public.apex_driver_accounts (
  id uuid primary key default gen_random_uuid(),
  username_key text not null unique check (char_length(username_key) between 2 and 28),
  username text not null check (char_length(username) between 2 and 28),
  password_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.apex_driver_accounts enable row level security;
revoke all on public.apex_driver_accounts from anon, authenticated;

create table if not exists public.apex_driver_sessions (
  token text primary key,
  account_id uuid not null references public.apex_driver_accounts(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

alter table public.apex_driver_sessions enable row level security;
revoke all on public.apex_driver_sessions from anon, authenticated;

create table if not exists public.apex_drivers (
  id uuid primary key references public.apex_driver_accounts(id) on delete cascade,
  username text not null unique check (char_length(username) between 2 and 28),
  driver_name text not null default 'Driver 1' check (char_length(driver_name) between 1 and 28),
  car_build jsonb not null default '{}'::jsonb,
  races_started integer not null default 0 check (races_started >= 0),
  races_won integer not null default 0 check (races_won >= 0),
  podiums integer not null default 0 check (podiums >= 0),
  dnfs integer not null default 0 check (dnfs >= 0),
  laps_completed integer not null default 0 check (laps_completed >= 0),
  best_lap_ms integer check (best_lap_ms is null or best_lap_ms > 0),
  recent_races jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.apex_drivers add column if not exists username text;
alter table public.apex_drivers add column if not exists car_build jsonb not null default '{}'::jsonb;
delete from public.apex_drivers d
where not exists (select 1 from public.apex_driver_accounts a where a.id = d.id);
alter table public.apex_drivers drop constraint if exists apex_drivers_id_fkey;
alter table public.apex_drivers
  add constraint apex_drivers_id_fkey
  foreign key (id) references public.apex_driver_accounts(id) on delete cascade;
create unique index if not exists idx_apex_drivers_username on public.apex_drivers (username);

create or replace function public.set_apex_drivers_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_apex_drivers_updated_at on public.apex_drivers;
create trigger trg_apex_drivers_updated_at
  before update on public.apex_drivers
  for each row
  execute function public.set_apex_drivers_updated_at();

alter table public.apex_drivers enable row level security;

drop policy if exists "apex_drivers_insert_own" on public.apex_drivers;
drop policy if exists "apex_drivers_update_own" on public.apex_drivers;
drop policy if exists "apex_drivers_select_public" on public.apex_drivers;
create policy "apex_drivers_select_public"
  on public.apex_drivers for select
  to anon, authenticated
  using (true);

grant usage on schema public to anon, authenticated;
grant select on public.apex_drivers to anon, authenticated;

create or replace function public.apex_driver_register(
  p_username text,
  p_password text,
  p_car_build jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user text := btrim(coalesce(p_username, ''));
  v_key text := lower(v_user);
  v_id uuid;
  v_token text;
  v_driver public.apex_drivers;
begin
  if char_length(v_user) < 2 or char_length(v_user) > 28 then
    raise exception 'Username must be between 2 and 28 characters.';
  end if;
  if p_password is null or char_length(p_password) < 4 or char_length(p_password) > 128 then
    raise exception 'Password must be at least 4 characters.';
  end if;
  if exists (select 1 from public.apex_driver_accounts where username_key = v_key) then
    raise exception 'Username is already taken.';
  end if;

  insert into public.apex_driver_accounts (username_key, username, password_hash)
  values (v_key, v_user, crypt(p_password, gen_salt('bf')))
  returning id into v_id;

  insert into public.apex_drivers (id, username, driver_name, car_build)
  values (v_id, v_user, v_user, coalesce(p_car_build, '{}'::jsonb))
  returning * into v_driver;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.apex_driver_sessions (token, account_id) values (v_token, v_id);

  return jsonb_build_object('session_token', v_token, 'driver', to_jsonb(v_driver));
end;
$$;

create or replace function public.apex_driver_login(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_key text := lower(btrim(coalesce(p_username, '')));
  v_acc public.apex_driver_accounts;
  v_token text;
  v_driver public.apex_drivers;
begin
  if char_length(v_key) < 2 or p_password is null or char_length(p_password) < 4 then
    raise exception 'Invalid username or password.';
  end if;

  select * into v_acc from public.apex_driver_accounts where username_key = v_key;
  if not found or v_acc.password_hash <> crypt(p_password, v_acc.password_hash) then
    raise exception 'Invalid username or password.';
  end if;

  select * into v_driver from public.apex_drivers where id = v_acc.id;
  if not found then
    insert into public.apex_drivers (id, username, driver_name)
    values (v_acc.id, v_acc.username, v_acc.username)
    returning * into v_driver;
  end if;

  delete from public.apex_driver_sessions where account_id = v_acc.id and expires_at < now();
  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.apex_driver_sessions (token, account_id) values (v_token, v_acc.id);

  return jsonb_build_object('session_token', v_token, 'driver', to_jsonb(v_driver));
end;
$$;

create or replace function public.apex_driver_get_me(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_acc_id uuid;
  v_driver public.apex_drivers;
begin
  select account_id into v_acc_id
  from public.apex_driver_sessions
  where token = p_token and expires_at > now();

  if not found then
    return null;
  end if;

  select * into v_driver from public.apex_drivers where id = v_acc_id;
  return to_jsonb(v_driver);
end;
$$;

create or replace function public.apex_driver_save_profile(
  p_token text,
  p_driver_name text default null,
  p_car_build jsonb default null,
  p_stats jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_acc_id uuid;
  v_driver public.apex_drivers;
  v_clean_name text := nullif(btrim(coalesce(p_driver_name, '')), '');
begin
  select account_id into v_acc_id
  from public.apex_driver_sessions
  where token = p_token and expires_at > now();

  if not found then
    raise exception 'Session expired. Please sign in again.';
  end if;

  update public.apex_drivers
  set
    driver_name = coalesce(left(v_clean_name, 28), driver_name),
    car_build = coalesce(p_car_build, car_build),
    races_started = coalesce((p_stats->>'racesStarted')::integer, races_started),
    races_won = coalesce((p_stats->>'racesWon')::integer, races_won),
    podiums = coalesce((p_stats->>'podiums')::integer, podiums),
    dnfs = coalesce((p_stats->>'dnfs')::integer, dnfs),
    laps_completed = coalesce((p_stats->>'lapsCompleted')::integer, laps_completed),
    best_lap_ms = case
      when p_stats is not null and p_stats ? 'bestLapMs' then nullif((p_stats->>'bestLapMs')::integer, 0)
      else best_lap_ms
    end,
    recent_races = coalesce(p_stats->'recentRaces', recent_races)
  where id = v_acc_id
  returning * into v_driver;

  return to_jsonb(v_driver);
end;
$$;

create or replace function public.apex_driver_logout(p_token text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.apex_driver_sessions where token = p_token;
end;
$$;

grant execute on function public.apex_driver_register(text, text, jsonb) to anon, authenticated;
grant execute on function public.apex_driver_login(text, text) to anon, authenticated;
grant execute on function public.apex_driver_get_me(text) to anon, authenticated;
grant execute on function public.apex_driver_save_profile(text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.apex_driver_logout(text) to anon, authenticated;`;

const CAR_BUILD_KEYS = [
  "engineId", "frontWingId", "aeroId", "sidepodId", "floorId", "suspensionId", "brakesId", "diffId",
  "gearRatioId", "rimId", "ersModeId", "armorId", "chassisFinishId",
  "compound", "gearbox", "liveryId", "sessionMode", "specialCar"
];

export function sanitizeCarBuild(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const k of CAR_BUILD_KEYS) {
    if (typeof raw[k] === "string" && raw[k].trim()) {
      out[k] = sanitizeText(raw[k], "", 40);
    } else if (raw[k] === null && k === "specialCar") {
      out[k] = null;
    }
  }
  if (raw.totalLaps !== undefined) {
    const laps = Math.round(Number(raw.totalLaps));
    if (Number.isFinite(laps) && laps >= 1 && laps <= 50) out.totalLaps = laps;
  }
  return out;
}

function normalizeRecentRace(r) {
  return {
    circuitId: ALLOWED_CIRCUITS.has(r?.circuitId) ? r.circuitId : "monza",
    circuitName: sanitizeText(r?.circuitName, "Circuit", 32),
    sessionMode: ALLOWED_MODES.has(r?.sessionMode) ? r.sessionMode : "race",
    position: Math.max(1, Math.round(Number(r?.position) || 1)),
    laps: Math.max(0, Math.min(999, Math.round(Number(r?.laps) || 0))),
    bestLapMs: Number.isFinite(Number(r?.bestLapMs)) && Number(r.bestLapMs) > 0 ? Math.round(Number(r.bestLapMs)) : null,
    carLabel: sanitizeText(r?.carLabel, "F1 Chassis", 40),
    wipedOut: Boolean(r?.wipedOut),
    at: typeof r?.at === "string" ? r.at.slice(0, 40) : new Date().toISOString(),
  };
}

export function sanitizeTraitState(raw) {
  if (!raw || typeof raw !== "object") return null;
  const unlockedRaw = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  const unlocked = [];
  const unlockedSet = new Set();
  for (const item of unlockedRaw) {
    if (typeof item !== "string") continue;
    const clean = item.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 48);
    if (clean && !unlockedSet.has(clean)) {
      unlockedSet.add(clean);
      unlocked.push(clean);
      if (unlocked.length >= 120) break;
    }
  }
  const equippedRaw = Array.isArray(raw.equipped) ? raw.equipped : [];
  const equipped = [null, null];
  for (let i = 0; i < 2; i++) {
    const item = equippedRaw[i];
    if (typeof item !== "string") continue;
    const clean = item.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 48);
    if (clean && unlockedSet.has(clean) && !equipped.includes(clean)) {
      equipped[i] = clean;
    }
  }
  const freeRaw = Number(raw.freeRolls);
  const freeRolls = Number.isFinite(freeRaw) ? Math.max(0, Math.min(9999, Math.round(freeRaw))) : 5;
  const totalRaw = Number(raw.totalRolls);
  const totalRolls = Number.isFinite(totalRaw) ? Math.max(0, Math.min(999999, Math.round(totalRaw))) : 0;
  return {
    freeRolls,
    unlocked,
    equipped,
    totalRolls,
    updatedAt: typeof raw.updatedAt === "string" && raw.updatedAt ? raw.updatedAt.slice(0, 40) : new Date().toISOString(),
  };
}

export async function loadServerTraitState(driverId = "") {
  if (client && !driverSessionToken && staticHostMissingApi) {
    return { data: null, driverId: "", error: null };
  }
  const headers = {};
  if (typeof driverId === "string" && driverId.trim()) {
    headers["x-driver-id"] = driverId.trim().slice(0, 48);
  }
  const res = await apiJson("/api/traits", { method: "GET", headers });
  if (!res.ok) return { data: null, driverId: "", error: res.error };
  return {
    data: res.payload?.data ? sanitizeTraitState(res.payload.data) : null,
    driverId: typeof res.payload?.driverId === "string" ? res.payload.driverId : "",
    error: null,
  };
}

export async function saveServerTraitState(driverId = "", traitState = null, options = {}) {
  const clean = sanitizeTraitState(traitState);
  if (!clean) return { data: null, driverId: "", error: null };
  const headers = {};
  if (typeof driverId === "string" && driverId.trim()) {
    headers["x-driver-id"] = driverId.trim().slice(0, 48);
  }
  const res = await apiJson("/api/traits", {
    method: "POST",
    headers,
    keepalive: Boolean(options?.keepalive),
    body: JSON.stringify({
      driverId: typeof driverId === "string" ? driverId.trim().slice(0, 48) : "",
      traitState: clean,
    }),
  });
  if (!res.ok) return { data: null, driverId: "", error: res.error };
  return {
    data: res.payload?.data ? sanitizeTraitState(res.payload.data) : clean,
    driverId: typeof res.payload?.driverId === "string" ? res.payload.driverId : "",
    error: null,
  };
}

export function normalizeDriverStatsPayload(raw) {
  const best = Number(raw?.bestLapMs ?? raw?.best_lap_ms);
  const recentRaw = Array.isArray(raw?.recentRaces ?? raw?.recent_races) ? (raw.recentRaces ?? raw.recent_races) : [];
  const rawTraits = raw?.traitState ?? raw?.trait_state ?? raw?.car_build?.__traitState ?? raw?.carBuild?.__traitState ?? null;
  return {
    id: typeof raw?.id === "string" ? raw.id : null,
    username: sanitizeText(raw?.username, "", 28),
    driverName: sanitizeText(raw?.driverName ?? raw?.driver_name ?? raw?.username, "Driver 1", 28),
    carBuild: sanitizeCarBuild(raw?.carBuild ?? raw?.car_build),
    traitState: sanitizeTraitState(rawTraits),
    racesStarted: Math.max(0, Math.round(Number(raw?.racesStarted ?? raw?.races_started) || 0)),
    racesWon: Math.max(0, Math.round(Number(raw?.racesWon ?? raw?.races_won) || 0)),
    podiums: Math.max(0, Math.round(Number(raw?.podiums) || 0)),
    dnfs: Math.max(0, Math.round(Number(raw?.dnfs) || 0)),
    lapsCompleted: Math.max(0, Math.round(Number(raw?.lapsCompleted ?? raw?.laps_completed) || 0)),
    bestLapMs: Number.isFinite(best) && best > 0 ? Math.round(best) : null,
    recentRaces: recentRaw.slice(0, 15).map(normalizeRecentRace),
  };
}

function sanitizeUsername(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 28);
}

export async function getCurrentDriverSession() {
  if (!driverSessionToken) return { user: null, profile: null, error: null, notConfigured: false };
  if (!client) {
    const res = await apiJson("/api/driver/me");
    const driver = res.ok ? res.payload?.driver : null;
    if (!driver) {
      setDriverToken("");
      return { user: null, profile: null, error: null, notConfigured: false };
    }
    const profile = normalizeDriverStatsPayload(driver);
    return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
  }
  const { data, error } = await client.rpc("apex_driver_get_me", { p_token: driverSessionToken });
  if (error || !data) {
    setDriverToken("");
    return { user: null, profile: null, error: null, notConfigured: false };
  }
  const profile = normalizeDriverStatsPayload(data);
  return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
}

export async function signInDriver({ username, password }) {
  const cleanUser = sanitizeUsername(username);
  if (cleanUser.length < 2) {
    return { user: null, profile: null, error: new Error("Username must be at least 2 characters."), notConfigured: false };
  }
  if (typeof password !== "string" || password.length < 4) {
    return { user: null, profile: null, error: new Error("Password must be at least 4 characters."), notConfigured: false };
  }
  if (!client) {
    const res = await apiJson("/api/driver/login", {
      method: "POST",
      body: JSON.stringify({ username: cleanUser, password }),
    });
    if (res.error || !res.payload?.session_token || !res.payload?.driver) {
      return { user: null, profile: null, error: res.error || new Error("Invalid username or password."), notConfigured: false };
    }
    setDriverToken(res.payload.session_token);
    const profile = normalizeDriverStatsPayload(res.payload.driver);
    return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
  }
  const { data, error } = await client.rpc("apex_driver_login", {
    p_username: cleanUser,
    p_password: password,
  });
  if (error) return { user: null, profile: null, error, notConfigured: false };
  if (!data?.session_token || !data?.driver) {
    return { user: null, profile: null, error: new Error("Invalid username or password."), notConfigured: false };
  }
  setDriverToken(data.session_token);
  const profile = normalizeDriverStatsPayload(data.driver);
  return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
}

export async function signUpDriver({ username, password, carBuild, traitState }) {
  const cleanUser = sanitizeUsername(username);
  if (cleanUser.length < 2) {
    return { user: null, profile: null, error: new Error("Username must be at least 2 characters."), notConfigured: false };
  }
  if (typeof password !== "string" || password.length < 4) {
    return { user: null, profile: null, error: new Error("Password must be at least 4 characters."), notConfigured: false };
  }
  const cleanBuild = sanitizeCarBuild(carBuild);
  const cleanTraits = sanitizeTraitState(traitState);
  if (!client) {
    const res = await apiJson("/api/driver/register", {
      method: "POST",
      body: JSON.stringify({ username: cleanUser, password, carBuild: cleanBuild, traitState: cleanTraits }),
    });
    if (res.error || !res.payload?.session_token || !res.payload?.driver) {
      return { user: null, profile: null, error: res.error || new Error("Unable to register driver."), notConfigured: false };
    }
    setDriverToken(res.payload.session_token);
    const profile = normalizeDriverStatsPayload(res.payload.driver);
    return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
  }
  const rpcBuild = cleanTraits ? { ...cleanBuild, __traitState: cleanTraits } : cleanBuild;
  const { data, error } = await client.rpc("apex_driver_register", {
    p_username: cleanUser,
    p_password: password,
    p_car_build: rpcBuild,
  });
  if (error) return { user: null, profile: null, error, notConfigured: false };
  if (!data?.session_token || !data?.driver) {
    return { user: null, profile: null, error: new Error("Unable to register driver."), notConfigured: false };
  }
  setDriverToken(data.session_token);
  const profile = normalizeDriverStatsPayload(data.driver);
  return { user: { id: profile.id, username: profile.username }, profile, error: null, notConfigured: false };
}

export async function signOutDriver() {
  const token = driverSessionToken;
  setDriverToken("");
  if (!token) return { error: null };
  if (!client) {
    await apiJson("/api/driver/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    return { error: null };
  }
  const { error } = await client.rpc("apex_driver_logout", { p_token: token });
  return { error };
}

export async function saveDriverProfileInDb({ driverName, carBuild, stats, traitState } = {}) {
  if (!driverSessionToken) return { profile: null, error: null, notConfigured: false };
  const normStats = stats ? normalizeDriverStatsPayload(stats) : null;
  const statsBody = normStats
    ? {
        racesStarted: normStats.racesStarted,
        racesWon: normStats.racesWon,
        podiums: normStats.podiums,
        dnfs: normStats.dnfs,
        lapsCompleted: normStats.lapsCompleted,
        bestLapMs: normStats.bestLapMs,
        recentRaces: normStats.recentRaces,
      }
    : null;
  const cleanBuild = carBuild ? sanitizeCarBuild(carBuild) : null;
  const cleanTraits = traitState ? sanitizeTraitState(traitState) : null;
  if (!client) {
    const res = await apiJson("/api/driver/profile", {
      method: "POST",
      body: JSON.stringify({
        driverName: driverName ? sanitizeText(driverName, "Driver 1", 28) : null,
        carBuild: cleanBuild,
        traitState: cleanTraits,
        stats: statsBody,
      }),
    });
    return {
      profile: res.payload?.driver ? normalizeDriverStatsPayload(res.payload.driver) : null,
      error: res.error,
      notConfigured: false,
    };
  }
  const rpcBuild = cleanTraits && cleanBuild ? { ...cleanBuild, __traitState: cleanTraits } : cleanBuild;
  const { data, error } = await client.rpc("apex_driver_save_profile", {
    p_token: driverSessionToken,
    p_driver_name: driverName ? sanitizeText(driverName, "Driver 1", 28) : null,
    p_car_build: rpcBuild,
    p_stats: statsBody,
  });
  return { profile: data ? normalizeDriverStatsPayload(data) : null, error, notConfigured: false };
}

export const APEX_FULL_SQL = `${APEX_MATCHES_SQL}\n\n${APEX_DRIVERS_SQL}`;


