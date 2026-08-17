import { NextResponse } from "next/server";
import { esAdmin } from "@/app/lib/adminAuth";
import { listarBloqueos, crearBloqueo } from "@/app/lib/db";

// GET /api/admin/bloqueos — lista los bloqueos próximos (para el panel).
export async function GET() {
  if (!(await esAdmin())) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const bloqueos = await listarBloqueos();
  return NextResponse.json({ ok: true, bloqueos });
}

// POST /api/admin/bloqueos — crea un bloqueo (día completo o rango de horas).
export async function POST(request: Request) {
  if (!(await esAdmin())) {
    return NextResponse.json({ ok: false, error: "No autorizada." }, { status: 401 });
  }
  const b = await request.json().catch(() => ({}));
  const fecha = typeof b.fecha === "string" ? b.fecha : "";
  const todoElDia = !!b.todo_el_dia;
  const horaInicio = typeof b.hora_inicio === "string" ? b.hora_inicio : "";
  const horaFin = typeof b.hora_fin === "string" ? b.hora_fin : "";
  const motivo = typeof b.motivo === "string" ? b.motivo.trim() : "";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return NextResponse.json({ ok: false, error: "Fecha no válida." }, { status: 400 });
  }
  if (!todoElDia) {
    if (
      !/^\d{2}:\d{2}$/.test(horaInicio) ||
      !/^\d{2}:\d{2}$/.test(horaFin) ||
      horaInicio >= horaFin
    ) {
      return NextResponse.json(
        { ok: false, error: "El rango de horas no es válido (la hora de inicio debe ser antes que la de fin)." },
        { status: 400 },
      );
    }
  }

  const bloqueo = await crearBloqueo(fecha, horaInicio, horaFin, todoElDia, motivo || null);
  return NextResponse.json({ ok: true, bloqueo });
}
