import crypto from "crypto";
import { nombreDia, formatearFecha } from "@/app/lib/disponibilidad";

// Integración con Google Calendar usando una "cuenta de servicio". La prima
// comparte su calendario con el correo de la cuenta de servicio y el sistema
// crea/actualiza/borra los eventos de las citas.
//
// Variables de entorno necesarias (si faltan, todo hace no-op):
//   GOOGLE_SA_EMAIL        → correo de la cuenta de servicio
//   GOOGLE_SA_PRIVATE_KEY  → llave privada de la cuenta de servicio (con \n)
//   GOOGLE_CALENDAR_ID     → id del calendario (normalmente el correo de la prima)

const TZ = "America/Mexico_City";

function config() {
  const email = process.env.GOOGLE_SA_EMAIL;
  const key = process.env.GOOGLE_SA_PRIVATE_KEY;
  const calendarId = process.env.GOOGLE_CALENDAR_ID;
  if (!email || !key || !calendarId) return null;
  // Las llaves en env suelen venir con "\n" escapados; los volvemos saltos.
  return { email, key: key.replace(/\\n/g, "\n"), calendarId };
}

function base64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Obtiene un access token de Google firmando un JWT con la llave de la cuenta
// de servicio (RS256). Sin dependencias externas.
async function getAccessToken(email: string, key: string): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/calendar",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const signature = base64url(
    crypto.sign("RSA-SHA256", Buffer.from(unsigned), key),
  );
  const jwt = `${unsigned}.${signature}`;

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const d = await r.json().catch(() => ({}));
  return d.access_token ?? null;
}

// Suma minutos a una hora "HH:MM" (sin pasar de medianoche; las citas no lo
// hacen). Devuelve "HH:MM".
function sumarMinutos(hora: string, min: number): string {
  const [h, m] = hora.split(":").map(Number);
  const total = h * 60 + m + min;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export type DatosEvento = {
  nombre: string;
  whatsapp: string;
  servicios: string;
  fecha_cita: string; // YYYY-MM-DD
  hora_cita: string; // HH:MM
  duracion_min: number;
};

function cuerpoEvento(d: DatosEvento) {
  const fin = sumarMinutos(d.hora_cita, d.duracion_min);
  return {
    summary: `${d.nombre} — ${d.servicios}`,
    description:
      `Cliente: ${d.nombre}\n` +
      `WhatsApp: ${d.whatsapp}\n` +
      `Servicio(s): ${d.servicios}\n` +
      `${nombreDia(d.fecha_cita)} ${formatearFecha(d.fecha_cita)} ${d.hora_cita}`,
    start: { dateTime: `${d.fecha_cita}T${d.hora_cita}:00`, timeZone: TZ },
    end: { dateTime: `${d.fecha_cita}T${fin}:00`, timeZone: TZ },
  };
}

async function req(
  method: string,
  path: string,
  body?: object,
): Promise<Response | null> {
  const c = config();
  if (!c) return null;
  const token = await getAccessToken(c.email, c.key);
  if (!token) return null;
  const controlador = new AbortController();
  const t = setTimeout(() => controlador.abort(), 8000);
  try {
    return await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controlador.signal,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

// Crea el evento de una cita. Devuelve el id del evento (o null si no se pudo /
// no está configurado).
export async function crearEventoCalendar(
  d: DatosEvento,
): Promise<string | null> {
  const c = config();
  if (!c) return null;
  try {
    const r = await req(
      "POST",
      `/calendars/${encodeURIComponent(c.calendarId)}/events`,
      cuerpoEvento(d),
    );
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => ({}));
    return j.id ?? null;
  } catch {
    return null;
  }
}

// Actualiza el evento (al reagendar).
export async function actualizarEventoCalendar(
  eventId: string,
  d: DatosEvento,
): Promise<void> {
  const c = config();
  if (!c || !eventId) return;
  try {
    await req(
      "PATCH",
      `/calendars/${encodeURIComponent(c.calendarId)}/events/${encodeURIComponent(eventId)}`,
      cuerpoEvento(d),
    );
  } catch {
    // no-op
  }
}

// Borra el evento (al cancelar).
export async function borrarEventoCalendar(eventId: string): Promise<void> {
  const c = config();
  if (!c || !eventId) return;
  try {
    await req(
      "DELETE",
      `/calendars/${encodeURIComponent(c.calendarId)}/events/${encodeURIComponent(eventId)}`,
    );
  } catch {
    // no-op
  }
}
