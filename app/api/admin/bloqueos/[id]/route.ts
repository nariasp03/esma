import { NextResponse } from "next/server";
import { esAdmin } from "@/app/lib/adminAuth";
import { borrarBloqueo } from "@/app/lib/db";

// DELETE /api/admin/bloqueos/[id] — quita un bloqueo.
export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  if (!(await esAdmin())) {
    return NextResponse.json({ ok: false, error: "No autorizada." }, { status: 401 });
  }
  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ ok: false, error: "Id no válido." }, { status: 400 });
  }
  const ok = await borrarBloqueo(id);
  return NextResponse.json({ ok });
}
