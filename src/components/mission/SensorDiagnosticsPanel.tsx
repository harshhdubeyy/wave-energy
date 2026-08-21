import { Terminal, Check, X, RefreshCw, AlertOctagon } from "lucide-react";
import type { SensorStatusItem } from "@/types/mission";

interface SensorDiagnosticsProps {
  sensors: SensorStatusItem[];
  i2cClockKhz?: number;
  lastScanTime?: string;
  onRescanBus?: () => void;
}

export function SensorDiagnosticsPanel({
  sensors,
  i2cClockKhz = 400,
  lastScanTime = "00:00:00",
  onRescanBus,
}: SensorDiagnosticsProps) {
  const i2cSensors = sensors.filter((s) => s.addressOrPin.startsWith("0x"));
  const gpioSensors = sensors.filter((s) => s.addressOrPin.startsWith("GPIO"));
  const detectedI2cCount = i2cSensors.filter((s) => s.online).length;

  const failedSensors = sensors.filter((s) => !s.online);

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-500">
          <Terminal className="h-4 w-4 text-slate-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            DIAGNOSTICS · I²C & GPIO BUS
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {onRescanBus && (
            <button
              onClick={onRescanBus}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[9px] font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <RefreshCw className="h-2.5 w-2.5" /> Re-scan Wire
            </button>
          )}
          <span className="font-mono text-[10px] text-slate-400">
            {i2cClockKhz} kHz FAST-MODE
          </span>
        </div>
      </header>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        {/* I2C Address Map List */}
        <div className="rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-xs text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2 text-[11px] text-slate-400">
            <span>
              I²C Devices Detected:{" "}
              <strong className="text-emerald-400 font-bold">
                {detectedI2cCount}
              </strong>
              /{i2cSensors.length}
            </span>
            <span className="text-[10px]">Wire0 (SDA:21/SCL:22)</span>
          </div>

          <div className="space-y-1.5">
            {i2cSensors.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between py-0.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sky-400 font-semibold">
                    {s.addressOrPin}
                  </span>
                  <span className="text-slate-300">{s.name}</span>
                </div>
                <div>
                  {s.online ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Check className="h-3 w-3 stroke-[3]" /> ACK
                    </span>
                  ) : (
                    <span className="text-rose-400 font-bold flex items-center gap-1">
                      <X className="h-3 w-3 stroke-[3]" /> NACK (TIMEOUT)
                    </span>
                  )}
                </div>
              </div>
            ))}

            {/* GPIO Interrupt Status */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-teal-400 font-semibold">
                  {gpioSensors[0]?.addressOrPin ?? "GPIO27"}
                </span>
                <span className="text-slate-300">
                  {gpioSensors[0]?.name ?? "Hall Sensor"}
                </span>
              </div>
              <div>
                {gpioSensors[0]?.online !== false ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Check className="h-3 w-3 stroke-[3]" /> ISR OK
                  </span>
                ) : (
                  <span className="text-rose-400 font-bold flex items-center gap-1">
                    <X className="h-3 w-3 stroke-[3]" /> NO ISR
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Diagnostics Fault Warning or Nominal Banner */}
        {failedSensors.length > 0 ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 font-mono text-[11px] text-rose-700 flex items-start gap-2">
            <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <strong className="font-bold">FAULT LOG:</strong>{" "}
              {failedSensors
                .map((f) => `${f.addressOrPin} ${f.name} ERROR: I²C TIMEOUT`)
                .join(" | ")}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[10px] text-slate-500 font-mono flex items-center justify-between">
            <span>Bus Arbitration: PASSED (0 collisions)</span>
            <span>Last Scan: {lastScanTime}</span>
          </div>
        )}
      </div>
    </section>
  );
}
