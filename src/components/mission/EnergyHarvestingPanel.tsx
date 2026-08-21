import { Zap, TrendingUp, BatteryCharging } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HarvestingTelemetry } from "@/types/mission";

interface EnergyHarvestingProps {
  harvesting: HarvestingTelemetry;
  isError?: boolean;
}

export function EnergyHarvestingPanel({
  harvesting,
  isError,
}: EnergyHarvestingProps) {
  return (
    <section className="lg:col-span-2 flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-500">
          <Zap className="h-4 w-4 text-amber-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            ENERGY HARVESTING · INA226 #1
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-400">
            WAVE HARVESTER SHUNT (0x40)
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

      <div className="p-4 space-y-4">
        {/* Live POWER vs TIME Stream Graph */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-amber-500" /> Live Power vs
              Time (mW)
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Peak: {harvesting.peakPower.toFixed(1)} mW
            </span>
          </div>
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={harvesting.history}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="pwrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop
                      offset="100%"
                      stopColor="#f59e0b"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="t"
                  tick={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  height={6}
                />
                <YAxis
                  domain={[0, 35]}
                  tick={{
                    fontSize: 10,
                    fill: "#94a3b8",
                    fontFamily: "monospace",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 11,
                    fontFamily: "monospace",
                  }}
                  formatter={(val) => [
                    `${Number(val ?? 0).toFixed(2)} mW`,
                    "Power",
                  ]}
                />
                <ReferenceLine
                  y={harvesting.peakPower}
                  stroke="#d97706"
                  strokeDasharray="3 3"
                  label={{
                    value: `Peak ${harvesting.peakPower.toFixed(1)} mW`,
                    fill: "#d97706",
                    fontSize: 9,
                    position: "insideTopRight",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="power"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#pwrGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Structured Metric Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-slate-100">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Generator Voltage
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-amber-700">
              {harvesting.voltage.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">V</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Generator Current
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-sky-700">
              {harvesting.current.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">mA</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-amber-50/50 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
              Instant Power
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-amber-900">
              {harvesting.power.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">mW</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <BatteryCharging className="h-3 w-3 text-emerald-600" /> Harvested
              Energy
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-emerald-700">
              {harvesting.energyWh.toFixed(4)}{" "}
              <span className="text-xs font-normal text-slate-400">Wh</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 col-span-2 sm:col-span-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Peak Power
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-slate-800">
              {harvesting.peakPower.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">mW</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
