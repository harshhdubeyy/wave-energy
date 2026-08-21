import { Activity, Radio } from "lucide-react";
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
import type { MotionTelemetry } from "@/types/mission";

interface MpuMotionProps {
  motion: MotionTelemetry;
  samples: Array<{ t: number; ax: number; ay: number; az: number }>;
  isError?: boolean;
}

export function MpuMotionPanel({ motion, samples, isError }: MpuMotionProps) {
  const peak = Math.max(...samples.map((d) => Math.max(d.ax, d.ay, d.az)));
  const critical = peak > 3.5;

  return (
    <section className="lg:col-span-2 flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-500">
          <Activity className="h-4 w-4 text-sky-500" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            WAVE / BUOY MOTION · MPU6050
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-400">
            RIGIDLY MOUNTED TO BUOY · 100 Hz
          </span>
          {isError ? (
            <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] text-rose-600 font-semibold">
              I²C ERROR
            </span>
          ) : (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-600 font-semibold">
              0x68 ONLINE
            </span>
          )}
        </div>
      </header>

      <div className="p-4 space-y-4">
        {/* Real-time 3-Axis IMU Acceleration Waveform */}
        <div className="h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={samples}
              margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
            >
              <defs>
                {[
                  ["gx", "#0ea5e9"],
                  ["gy", "#6366f1"],
                  ["gz", "#14b8a6"],
                ].map(([id, c]) => (
                  <linearGradient key={id} id={id!} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={c} stopOpacity={0.02} />
                  </linearGradient>
                ))}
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
                domain={[0, 4.5]}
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
              />
              <ReferenceLine
                y={3.5}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{
                  value: "Impact Threshold",
                  fill: "#f43f5e",
                  fontSize: 9,
                  position: "insideTopRight",
                }}
              />
              <Area
                type="monotone"
                dataKey="ax"
                name="Acc X (g)"
                stroke="#0ea5e9"
                strokeWidth={1.6}
                fill="url(#gx)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="ay"
                name="Acc Y (g)"
                stroke="#6366f1"
                strokeWidth={1.4}
                fill="url(#gy)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="az"
                name="Acc Z (g)"
                stroke="#14b8a6"
                strokeWidth={1.4}
                fill="url(#gz)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Structured Spec Table: Motion Telemetry */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-100">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Acceleration X
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-sky-600">
              {motion.ax >= 0 ? "+" : ""}
              {motion.ax.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">g</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Acceleration Y
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-indigo-600">
              {motion.ay >= 0 ? "+" : ""}
              {motion.ay.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">g</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Acceleration Z
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-teal-600">
              {motion.az >= 0 ? "+" : ""}
              {motion.az.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">g</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Motion RMS
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-slate-800">
              {motion.motionRms.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">g</span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Gyro X
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-700">
              {motion.gx >= 0 ? "+" : ""}
              {motion.gx.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">°/s</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Gyro Y
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-700">
              {motion.gy >= 0 ? "+" : ""}
              {motion.gy.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">°/s</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Gyro Z
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-700">
              {motion.gz >= 0 ? "+" : ""}
              {motion.gz.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">°/s</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Wave Frequency
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-sky-700">
              {motion.waveFreq.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">Hz</span>
            </div>
          </div>
        </div>

        {/* Attitude Summary */}
        <div className="flex items-center justify-between rounded-lg bg-slate-100/70 px-3 py-2 text-xs font-mono text-slate-700">
          <div>
            <span className="text-slate-500 uppercase text-[10px]">
              Attitude:{" "}
            </span>
            <span>
              Pitch{" "}
              <strong className="text-slate-900">
                {motion.pitch >= 0 ? "+" : ""}
                {motion.pitch.toFixed(1)}°
              </strong>
            </span>
            <span className="mx-2 text-slate-300">|</span>
            <span>
              Roll{" "}
              <strong className="text-slate-900">
                {motion.roll >= 0 ? "+" : ""}
                {motion.roll.toFixed(1)}°
              </strong>
            </span>
          </div>
          <span className="text-[10px] text-slate-500">
            {critical ? "⚠️ SEVERE SWELL" : "NORMAL BUOY ATTITUDE"}
          </span>
        </div>
      </div>
    </section>
  );
}
