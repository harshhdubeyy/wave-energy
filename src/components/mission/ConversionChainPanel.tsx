import {
    ArrowRight,
    ArrowDown,
    Activity,
    Gauge,
    Disc,
    Zap,
    Cpu,
  } from "lucide-react";
  import type {
    MotionTelemetry,
    DisplacementTelemetry,
    GeneratorTelemetry,
    HarvestingTelemetry,
  } from "@/types/mission";
  
  interface ConversionChainProps {
    motion: MotionTelemetry;
    displacement: DisplacementTelemetry;
    generator: GeneratorTelemetry;
    harvesting: HarvestingTelemetry;
  }
  
  export function ConversionChainPanel({
    motion,
    displacement,
    generator,
    harvesting,
  }: ConversionChainProps) {
    const steps = [
      {
        id: "wave",
        title: "WAVE MOTION",
        sensor: "MPU6050 (6-Axis IMU)",
        icon: <Activity className="h-4 w-4 text-sky-500" />,
        primaryMetric: `Accel: ${motion.motionRms.toFixed(2)} g`,
        subMetric: `Freq: ${motion.waveFreq.toFixed(2)} Hz`,
        highlight: "Physical Kinetic Force",
      },
      {
        id: "displacement",
        title: "BUOY DISPLACEMENT",
        sensor: "VL53L0X (ToF Optical)",
        icon: <Gauge className="h-4 w-4 text-indigo-500" />,
        primaryMetric: `Displacement: ${displacement.displacement >= 0 ? "+" : ""}${displacement.displacement} mm`,
        subMetric: `Dist: ${displacement.distance} mm (Ref: ${displacement.reference} mm)`,
        highlight: "Mechanical Linear Travel",
      },
      {
        id: "generator",
        title: "GENERATOR MOTION",
        sensor: "Hall Sensor (GPIO27)",
        icon: <Disc className="h-4 w-4 text-teal-500" />,
        primaryMetric:
          generator.mode === "rotary"
            ? `${generator.rpm} RPM`
            : `${generator.magneticEvents} Events`,
        subMetric: `Pulse Freq: ${generator.pulseFreq.toFixed(2)} Hz`,
        highlight:
          generator.mode === "rotary" ? "Shaft Rotation" : "Magnetic PTO Flux",
      },
      {
        id: "electrical",
        title: "ELECTRICAL OUTPUT",
        sensor: "INA226 #1 (I²C 0x40)",
        icon: <Zap className="h-4 w-4 text-amber-500" />,
        primaryMetric: `${harvesting.voltage.toFixed(2)} V / ${harvesting.current.toFixed(2)} mA`,
        subMetric: `Shunt Transduced`,
        highlight: "EMF Generation",
      },
      {
        id: "power",
        title: "INSTANT POWER",
        sensor: "Edge Power Compute",
        icon: <Cpu className="h-4 w-4 text-emerald-500" />,
        primaryMetric: `${harvesting.power.toFixed(1)} mW`,
        subMetric: `Peak: ${harvesting.peakPower.toFixed(1)} mW`,
        highlight: `Harvested: ${harvesting.energyWh.toFixed(3)} Wh`,
      },
    ];
  
    return (
      <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <header className="mb-4 flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-50 text-sky-600 font-mono text-xs font-bold">
              01
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                WAVE → ELECTRICITY CONVERSION PIPELINE
              </h2>
              <p className="text-[11px] text-slate-500">
                End-to-end physics transducer telemetry: Kinetic wave motion to
                stored electrical microgrid power
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            ACTIVE CONVERSION LOOP
          </span>
        </header>
  
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, idx) => (
            <div
              key={s.id}
              className="relative flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    {s.icon}
                    <span className="text-[10px] font-bold uppercase tracking-wider">
                      {s.title}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] text-slate-400">
                    Stage 0{idx + 1}
                  </span>
                </div>
  
                <div className="mt-2 text-[10px] font-mono text-slate-500">
                  {s.sensor}
                </div>
  
                <div className="mt-1.5 font-mono text-base font-bold text-slate-900">
                  {s.primaryMetric}
                </div>
  
                <div className="text-[11px] font-mono text-slate-500">
                  {s.subMetric}
                </div>
              </div>
  
              <div className="mt-3 border-t border-slate-200/80 pt-2 flex items-center justify-between">
                <span className="text-[10px] font-medium text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                  {s.highlight}
                </span>
                {idx < steps.length - 1 && (
                  <span className="hidden lg:inline text-slate-300">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
                {idx < steps.length - 1 && (
                  <span className="lg:hidden inline text-slate-300 self-center">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }
  