"use client";

import { useEffect, useMemo, useState } from "react";
import Calendario from "@/app/reservar/Calendario";
import CalendarIcon from "@/app/components/CalendarIcon";
import AlertIcon from "@/app/components/AlertIcon";
import type { Bloqueo } from "@/app/lib/db";
import { rangoFechas, nombreDia, formatearFecha } from "@/app/lib/disponibilidad";

// Horas seleccionables para el rango (10:00 a 18:00, cada 30 min).
const HORAS: string[] = [];
for (let h = 10; h <= 18; h++) {
  HORAS.push(`${String(h).padStart(2, "0")}:00`);
  if (h < 18) HORAS.push(`${String(h).padStart(2, "0")}:30`);
}

export default function Bloqueos() {
  const { min, max } = useMemo(() => rangoFechas(), []);
  const [bloqueos, setBloqueos] = useState<Bloqueo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [fecha, setFecha] = useState("");
  const [todoElDia, setTodoElDia] = useState(true);
  const [horaInicio, setHoraInicio] = useState("10:00");
  const [horaFin, setHoraFin] = useState("18:00");
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function cargar() {
    setCargando(true);
    try {
      const r = await fetch("/api/admin/bloqueos");
      const d = await r.json();
      setBloqueos(Array.isArray(d.bloqueos) ? d.bloqueos : []);
    } catch {
      setBloqueos([]);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function crear() {
    if (!fecha) {
      setError("Elige el día que quieres bloquear.");
      return;
    }
    if (!todoElDia && horaInicio >= horaFin) {
      setError("La hora de inicio debe ser antes que la de fin.");
      return;
    }
    setError("");
    setGuardando(true);
    try {
      const r = await fetch("/api/admin/bloqueos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha,
          todo_el_dia: todoElDia,
          hora_inicio: horaInicio,
          hora_fin: horaFin,
          motivo,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) throw new Error(d.error || "No se pudo bloquear.");
      setFecha("");
      setMotivo("");
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hubo un problema.");
    } finally {
      setGuardando(false);
    }
  }

  async function quitar(id: number) {
    if (!confirm("¿Quitar este bloqueo? Ese horario volverá a estar disponible."))
      return;
    try {
      await fetch(`/api/admin/bloqueos/${id}`, { method: "DELETE" });
      setBloqueos((prev) => prev.filter((b) => b.id !== id));
    } catch {
      // no-op
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Formulario para bloquear */}
      <div className="rounded-2xl border border-line bg-white p-5">
        <h2 className="font-display text-lg font-bold text-wine">
          Bloquear un horario
        </h2>
        <p className="mt-1 text-sm text-muted">
          Marca los días u horas en los que no puedes atender. Nadie podrá
          reservar en ese tiempo.
        </p>

        <div className="mt-4 space-y-4">
          <Calendario
            value={fecha}
            onChange={setFecha}
            minDate={min}
            maxDate={max}
            diasCerrados={[0]}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTodoElDia(true)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                todoElDia
                  ? "border-wine bg-wine text-white"
                  : "border-line bg-white text-ink hover:border-wine"
              }`}
            >
              Todo el día
            </button>
            <button
              type="button"
              onClick={() => setTodoElDia(false)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                !todoElDia
                  ? "border-wine bg-wine text-white"
                  : "border-line bg-white text-ink hover:border-wine"
              }`}
            >
              Un rango de horas
            </button>
          </div>

          {!todoElDia && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
              <span>De</span>
              <select
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-wine"
              >
                {HORAS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span>a</span>
              <select
                value={horaFin}
                onChange={(e) => setHoraFin(e.target.value)}
                className="rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-wine"
              >
                {HORAS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo (opcional, solo para ti)"
            className="w-full rounded-xl border border-line px-4 py-3 text-ink outline-none focus:border-wine"
          />

          {error && (
            <p className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <button
            disabled={guardando || !fecha}
            onClick={crear}
            className="w-full rounded-full bg-wine px-6 py-3 font-semibold text-white transition-colors hover:bg-wine-light disabled:opacity-50"
          >
            {guardando ? "Bloqueando…" : "Bloquear"}
          </button>
        </div>
      </div>

      {/* Lista de bloqueos existentes */}
      <div>
        <h2 className="font-display text-lg font-bold text-ink">
          Horarios bloqueados
        </h2>
        {cargando ? (
          <p className="mt-3 text-sm text-muted">Cargando…</p>
        ) : bloqueos.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-line bg-beige/40 p-6 text-center text-sm text-muted">
            No tienes horarios bloqueados.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {bloqueos.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-sm text-ink">
                    <CalendarIcon className="h-4 w-4 text-wine" />
                    <strong>{nombreDia(b.fecha)}</strong> {formatearFecha(b.fecha)}
                  </div>
                  <div className="mt-1 text-sm text-muted">
                    {b.todo_el_dia
                      ? "Todo el día"
                      : `${b.hora_inicio} a ${b.hora_fin}`}
                    {b.motivo ? ` · ${b.motivo}` : ""}
                  </div>
                </div>
                <button
                  onClick={() => quitar(b.id)}
                  className="shrink-0 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-beige"
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
