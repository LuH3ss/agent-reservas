import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getActiveFlashPromo } from "@/lib/flash-promo";
import {
  generateStaffUIDecision,
  type StaffGenerativeDecision,
} from "@/lib/staff-generative-ui";
import { lanzarPromocionFlash, reubicarReservaConflictiva } from "./actions";

type HeatBucket = {
  hour: string;
  pax: number;
  occupancyPct: number;
};

function intensityClass(pct: number) {
  if (pct >= 80) return "bg-rose-500/70 border-rose-300/60";
  if (pct >= 60) return "bg-amber-500/70 border-amber-300/60";
  if (pct >= 40) return "bg-cyan-500/65 border-cyan-300/60";
  return "bg-emerald-500/55 border-emerald-300/60";
}

export async function StaffGenerativeOpsPanel({
  venueId,
  venueName,
  occupancyPct4h,
  maxCapacity,
  heatmap,
  zeroStockItems,
  conflictBooking,
}: {
  venueId: string;
  venueName: string;
  occupancyPct4h: number;
  maxCapacity: number;
  heatmap: HeatBucket[];
  zeroStockItems: string[];
  conflictBooking?: { id: string; nombreCliente: string };
}) {
  const decision: StaffGenerativeDecision = await generateStaffUIDecision({
    venueName,
    occupancyPct4h,
    bookingsCount4h: heatmap.reduce((acc, b) => acc + (b.pax > 0 ? 1 : 0), 0),
    maxCapacity,
    zeroStockItems,
    conflictBookingName: conflictBooking?.nombreCliente,
  });
  const promoActiva = getActiveFlashPromo(venueId);

  return (
    <section className="mb-6 grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Mapa de Calor (próximas 4 horas)</CardTitle>
            <Badge variant={occupancyPct4h < 40 ? "warning" : "success"}>
              {occupancyPct4h}% ocupación estimada
            </Badge>
          </div>
          <CardDescription>{decision.reasoning}</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {heatmap.map((bucket) => (
              <div
                key={bucket.hour}
                className="rounded-xl border border-white/10 bg-black/20 p-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {bucket.hour}
                </p>
                <div
                  className={`mt-2 h-12 rounded-lg border ${intensityClass(bucket.occupancyPct)}`}
                />
                <p className="mt-2 text-xs text-zinc-300">
                  {bucket.pax} pax · {bucket.occupancyPct}%
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-white/10">
          <CardTitle>Acciones Generativas</CardTitle>
          <CardDescription>
            UI renderizada dinámicamente según ocupación e inventario.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {decision.promo.shouldRender ? (
            <form action={lanzarPromocionFlash} className="space-y-2">
              <input type="hidden" name="title" value="Promoción Flash" />
              <input type="hidden" name="body" value={decision.promo.message} />
              <Button type="submit" className="w-full">
                {decision.promo.ctaLabel}
              </Button>
              <p className="text-xs text-zinc-400">{decision.promo.message}</p>
            </form>
          ) : (
            <p className="text-xs text-zinc-500">
              Sin recomendación de promoción por ocupación actual.
            </p>
          )}

          {promoActiva ? (
            <div className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-950/30 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-fuchsia-200">
                Flash activa
              </p>
              <p className="mt-1 text-sm text-fuchsia-100">{promoActiva.body}</p>
            </div>
          ) : null}

          {decision.inventoryAlert.shouldRender ? (
            <div className="rounded-xl border border-amber-400/40 bg-amber-950/30 p-3">
              <p className="text-sm font-semibold text-amber-100">
                {decision.inventoryAlert.title}
              </p>
              <p className="mt-1 text-xs text-amber-200">
                {decision.inventoryAlert.message}
              </p>
              {conflictBooking ? (
                <form action={reubicarReservaConflictiva} className="mt-3">
                  <input type="hidden" name="bookingId" value={conflictBooking.id} />
                  <Button type="submit" size="sm" variant="secondary">
                    Reubicar reserva de {conflictBooking.nombreCliente}
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
