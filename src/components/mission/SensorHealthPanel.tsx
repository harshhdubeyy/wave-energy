import {
    HeartPulse,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Wifi,
  } from "lucide-react";
  import type { SensorStatusItem } from "@/types/mission";
  
  interface SensorHealthProps {
    sensors: SensorStatusItem[];
    wifiConnected: boolean;
    onToggleSensorFault?: (sensorId: string) => void;
  }
  
  export function SensorHealthPanel({
    sensors,
    wifiConnected,
    onToggleSensorFault,
  }: SensorHealthProps) {
    const onlineCount = sensors.filter((s) => s.online).length;
    const totalCount = sensors.length;
    const allHealthy = onlineCount === totalCount && wifiConnected;
  
    return (
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2 text-slate-500">
            <HeartPulse
              className={`h-4 w-4 ${allHealthy ? "text-emerald-500" : "text-amber-500"}`}
            />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              SENSOR HEALTH
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-slate-500">
              {onlineCount}/{totalCount} NODES ONLINE
            </span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                allHealthy
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {allHealthy ? "ALL NOMINAL" : "SUB-SYSTEM FAULT"}
            </span>
          </div>
        </header>
  
        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50">
            {sensors.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-3 py-2 text-xs transition-colors hover:bg-white"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-2 w-2 rounded-full ${
                      s.online ? "bg-emerald-500" : "bg-rose-500 animate-pulse"
                    }`}
                  />
                  <span className="font-mono font-semibold text-slate-800">
                    {s.name}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    ({s.addressOrPin})
                  </span>
                </div>
  
                <div className="flex items-center gap-2">
                  {s.online ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600">
                      <CheckCircle2 className="h-3 w-3" /> ONLINE
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                      <XCircle className="h-3 w-3" /> ERROR
                    </span>
                  )}
                  {onToggleSensorFault && (
                    <button
                      onClick={() => onToggleSensorFault(s.id)}
                      className="ml-1 text-[9px] font-mono text-slate-400 hover:text-slate-700 border border-slate-200 bg-white rounded px-1.5 py-0.5 shadow-2xs"
                      title="Simulate probe fault / recover"
                    >
                      {s.online ? "Sim Fault" : "Recover"}
                    </button>
                  )}
                </div>
              </div>
            ))}
  
            {/* Wi-Fi Radio status */}
            <div className="flex items-center justify-between px-3 py-2 text-xs bg-slate-100/60">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-2 w-2 rounded-full ${
                    wifiConnected ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <span className="font-mono font-semibold text-slate-800 flex items-center gap-1">
                  <Wifi className="h-3 w-3 text-sky-500" /> Wi-Fi AP Link
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  (2.4 GHz ESP-NOW / AP)
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600">
                <CheckCircle2 className="h-3 w-3" /> CONNECTED
              </span>
            </div>
          </div>
  
          <p className="text-[10px] text-slate-400 leading-tight">
            Discrete health polling prevents node-wide disconnect when a single
            peripheral bus encounters timeout.
          </p>
        </div>
      </section>
    );
  }
  