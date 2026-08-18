"use client";

import { usePathname } from "next/navigation";
import { negocio } from "@/app/lib/servicios";
import { horarioResumen } from "@/app/lib/disponibilidad";
import InstagramIcon from "./InstagramIcon";
import WhatsAppIcon from "./WhatsAppIcon";
import ClockIcon from "./ClockIcon";

export default function Footer() {
  const pathname = usePathname();
  // En la página de reservas el footer va en tinto (vino); en el resto, blanco.
  const dark = pathname?.startsWith("/reservar") ?? false;
  // Los horarios salen de HORARIOS (disponibilidad.ts), la misma fuente que usa
  // el calendario de reservas, para que nunca se contradigan.
  const horarios = horarioResumen();

  return (
    <footer
      className={`mt-auto ${
        dark ? "bg-wine-dark text-white" : "border-t border-line bg-white text-ink"
      }`}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div
            className={`font-display text-2xl font-bold ${dark ? "text-white" : "text-wine"}`}
          >
            esma
          </div>
          <p className={`mt-2 text-sm ${dark ? "text-white/75" : "text-muted"}`}>
            Estudio de uñas en {negocio.ciudad}. Calidad y detalle en cada servicio.
          </p>
        </div>

        <div>
          <h3
            className={`font-display text-sm font-bold uppercase tracking-wide ${
              dark ? "text-beige-dark" : "text-wine"
            }`}
          >
            Ubicación
          </h3>
          <p className={`mt-3 text-sm ${dark ? "text-white/80" : "text-ink"}`}>
            {negocio.direccion}
          </p>
          <p className={`text-sm ${dark ? "text-white/80" : "text-ink"}`}>
            {negocio.ciudad}
          </p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${negocio.direccion}, ${negocio.ciudad}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-2 inline-block text-sm font-medium hover:underline ${
              dark ? "text-beige-dark hover:text-white" : "text-wine"
            }`}
          >
            Ver en el mapa →
          </a>
        </div>

        <div>
          <h3
            className={`font-display text-sm font-bold uppercase tracking-wide ${
              dark ? "text-beige-dark" : "text-wine"
            }`}
          >
            Horarios
          </h3>
          <ul className="mt-3 space-y-1">
            {horarios.map((h) => (
              <li
                key={h.dias}
                className={`flex justify-between gap-3 text-sm ${
                  dark ? "text-white/80" : "text-ink"
                }`}
              >
                <span>{h.dias}</span>
                <span
                  className={
                    h.horas
                      ? "whitespace-nowrap font-medium"
                      : dark
                        ? "text-white/50"
                        : "text-muted"
                  }
                >
                  {h.horas ?? "Cerrado"}
                </span>
              </li>
            ))}
          </ul>
          <p
            className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${
              dark
                ? "bg-white/10 text-white/90"
                : "border border-wine/30 bg-wine/5 text-ink"
            }`}
          >
            <ClockIcon
              className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-beige-dark" : "text-wine"}`}
            />
            <span>
              <strong className={dark ? "text-white" : "text-wine"}>
                Atendemos únicamente con cita previa.
              </strong>{" "}
              Reserva tu lugar en el sitio; no atendemos sin cita.
            </span>
          </p>
        </div>

        <div>
          <h3
            className={`font-display text-sm font-bold uppercase tracking-wide ${
              dark ? "text-beige-dark" : "text-wine"
            }`}
          >
            Contáctanos
          </h3>
          <div className="mt-3 flex flex-col items-start gap-2">
            <a
              href={`tel:${negocio.telefono}`}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                dark
                  ? "bg-white/10 text-white hover:bg-white/20"
                  : "border border-wine/30 text-wine hover:bg-wine hover:text-white"
              }`}
            >
              {negocio.telefonoTexto}
            </a>
            <a
              href={`https://wa.me/${negocio.telefono.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                dark
                  ? "bg-white/10 text-white hover:bg-white/20"
                  : "border border-wine/30 text-wine hover:bg-wine hover:text-white"
              }`}
            >
              <WhatsAppIcon className="h-5 w-5" />
              WhatsApp
            </a>
            <a
              href={negocio.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                dark
                  ? "bg-white/10 text-white hover:bg-white/20"
                  : "border border-wine/30 text-wine hover:bg-wine hover:text-white"
              }`}
            >
              <InstagramIcon className="h-5 w-5" />
              {negocio.instagramUser}
            </a>
          </div>
        </div>
      </div>
      <div
        className={`border-t py-4 text-center text-xs ${
          dark ? "border-white/15 text-white/60" : "border-line text-muted"
        }`}
      >
        © {new Date().getFullYear()} esma · {negocio.ciudad}. Todos los derechos reservados.
      </div>
    </footer>
  );
}
