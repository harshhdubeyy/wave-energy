import { Gauge, SlidersHorizontal, Info } from "lucide-react";
import type { DisplacementTelemetry } from "@/types/mission";

interface BuoyDisplacementProps {
  displacement: DisplacementTelemetry;
  onTareReference?: (newRef: number) => void;
  isError?: boolean;
}

export function BuoyDisplacementPanel({
  displacement,
  onTareReference,
  isError,
}: BuoyDisplacementProps) {
  const dispVal = displacement.displacement;
  const isPositive = dispVal >= 0;

  // Normalized displacement percentage for visual indicator (-50mm to +50mm range)
  const range = 60;
  const normPercent = Math.min(
    100,
    Math.max(0, ((dispVal + range) / (range * 2)) * 100),
  );

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-500">
          <Gauge className="h-4 w-4 text-indigo-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            BUOY DISPLACEMENT · VL53L0X
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-400">
            TIME-OF-FLIGHT (0x29)
          </span>
          {isError ? (
            <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] text-rose-600 font-semibold">
              I²C ERROR
            </span>
          ) : (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 font-semibold">
              ONLINE
            </span>
          )}
        </div>
      </header>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
        {/* Main Displacement Metric Callout */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
              Mechanical Displacement (Δ)
            </span>
            <span className="rounded bg-indigo-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-800">
              {displacement.status}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`font-mono text-3xl font-bold tracking-tight ${isPositive ? "text-indigo-900" : "text-amber-700"}`}
            >
              {isPositive ? "+" : ""}
              {dispVal}
            </span>
            <span className="font-mono text-sm text-indigo-600">mm</span>
            <span className="ml-auto font-mono text-[11px] text-indigo-500">
              (Dist {displacement.distance} mm − Ref {displacement.reference}{" "}
              mm)
            </span>
          </div>

          {/* Bi-directional mechanical travel bar */}
          <div className="mt-3">
            <div className="flex justify-between text-[9px] font-mono text-slate-400">
              <span>-{range}mm (Trough)</span>
              <span>0mm (Equilibrium)</span>
              <span>+{range}mm (Peak)</span>
            </div>
            <div className="relative mt-1 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full bg-indigo-600 transition-all duration-300 ease-out"
                style={{ left: `${normPercent}%` }}
              />
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400" />
            </div>
          </div>
        </div>

        {/* Structured Spec Table */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Raw Distance
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-800">
              {displacement.distance}{" "}
              <span className="text-xs font-normal text-slate-400">mm</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
              <span>Reference Target</span>
              {onTareReference && (
                <button
                  onClick={() => onTareReference(displacement.distance)}
                  className="text-[9px] text-sky-600 hover:underline flex items-center gap-0.5"
                  title="Tare to current distance"
                >
                  <SlidersHorizontal className="h-2.5 w-2.5" /> Tare
                </button>
              )}
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-800">
              {displacement.reference}{" "}
              <span className="text-xs font-normal text-slate-400">mm</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Maximum Peak
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-emerald-600">
              +{displacement.maxDisplacement}{" "}
              <span className="text-xs font-normal text-slate-400">mm</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Minimum Trough
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-amber-600">
              {displacement.minDisplacement}{" "}
              <span className="text-xs font-normal text-slate-400">mm</span>
            </div>
          </div>
        </div>

        {/* Physical Engineering Note */}
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 flex items-start gap-2 text-[11px] text-slate-600">
          <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
          <p className="leading-tight">
            <strong>PTO Kinematics:</strong> VL53L0X directly measures internal
            linear travel of the buoy mechanical linkage, not raw sea surface
            wave height.
          </p>
        </div>
      </div>
    </section>
  );
}
