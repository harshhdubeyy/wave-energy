import { Disc, Repeat, Zap } from "lucide-react";
import type { GeneratorTelemetry } from "@/types/mission";

interface GeneratorProps {
  generator: GeneratorTelemetry;
  onToggleMode?: () => void;
  isError?: boolean;
}

export function GeneratorPanel({
  generator,
  onToggleMode,
  isError,
}: GeneratorProps) {
  const isRotary = generator.mode === "rotary";

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-500">
          <Disc
            className={`h-4 w-4 text-teal-500 ${generator.status === "ROTATING" ? "animate-spin" : ""}`}
          />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            GENERATOR · HALL SENSOR
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-400">
            GPIO27 · INTERRUPT
          </span>
          {isError ? (
            <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] text-rose-600 font-semibold">
              GPIO FAULT
            </span>
          ) : (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 font-semibold">
              ONLINE
            </span>
          )}
        </div>
      </header>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
        {/* Main Speed / Pulse Callout */}
        <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
              {isRotary ? "Rotary Shaft Speed" : "Linear PTO Flux Frequency"}
            </span>
            <div className="flex items-center gap-2">
              {onToggleMode && (
                <button
                  onClick={onToggleMode}
                  className="rounded border border-teal-200 bg-white px-2 py-0.5 font-mono text-[9px] text-teal-700 hover:bg-teal-50 transition-colors flex items-center gap-1"
                >
                  <Repeat className="h-2.5 w-2.5" />
                  {isRotary ? "Mode: Rotary Shaft" : "Mode: Linear Coil"}
                </button>
              )}
              <span className="rounded bg-teal-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-800">
                {generator.status}
              </span>
            </div>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            {isRotary ? (
              <>
                <span className="font-mono text-3xl font-bold tracking-tight text-teal-900">
                  {generator.rpm}
                </span>
                <span className="font-mono text-sm text-teal-600">RPM</span>
                <span className="ml-auto font-mono text-[11px] text-teal-600">
                  ({generator.pulseFreq.toFixed(2)} Hz × 60s)
                </span>
              </>
            ) : (
              <>
                <span className="font-mono text-3xl font-bold tracking-tight text-teal-900">
                  {generator.pulseFreq.toFixed(2)}
                </span>
                <span className="font-mono text-sm text-teal-600">
                  Hz (Events/s)
                </span>
                <span className="ml-auto font-mono text-[11px] text-teal-600">
                  Linear Induction Flux
                </span>
              </>
            )}
          </div>

          {/* Pulse Rhythm Progress Indicator */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-300 ease-out"
                style={{
                  width: `${Math.min(100, (generator.pulseFreq / 10) * 100)}%`,
                }}
              />
            </div>
            <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap">
              {generator.pulseFreq.toFixed(2)} pulses/sec
            </span>
          </div>
        </div>

        {/* Structured Spec Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Pulse Frequency
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-800">
              {generator.pulseFreq.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">Hz</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {isRotary ? "Total Revolutions" : "Total Cycles"}
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-800">
              {generator.revolutions}{" "}
              <span className="text-xs font-normal text-slate-400">rev</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Magnetic Events
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-teal-700">
              {generator.magneticEvents}{" "}
              <span className="text-xs font-normal text-slate-400">
                triggers
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Mechanical Status
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-emerald-600">
              {generator.status}
            </div>
          </div>
        </div>

        {/* Generator Formula Callout */}
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 text-[11px] text-slate-600 font-mono">
          {isRotary ? (
            <div>
              RPM Calculation:{" "}
              <strong>
                {generator.pulseFreq.toFixed(2)} pulses/s × 60 = {generator.rpm}{" "}
                RPM
              </strong>
            </div>
          ) : (
            <div>
              Linear BlueGrid PTO:{" "}
              <strong>
                {generator.pulseFreq.toFixed(2)} Hz magnetic coil passes
              </strong>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
