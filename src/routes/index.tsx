import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  Battery,
  ChevronDown,
  Cpu,
  Hexagon,
  Plug,
  Radio,
  Terminal,
  TriangleAlert,
  Waves,
  Zap,
} from "lucide-react";
import { ConversionChainPanel } from "@/components/mission/ConversionChainPanel";
import { MpuMotionPanel } from "@/components/mission/MpuMotionPanel";
import { BuoyDisplacementPanel } from "@/components/mission/BuoyDisplacementPanel";
import { GeneratorPanel } from "@/components/mission/GeneratorPanel";
import { EnergyHarvestingPanel } from "@/components/mission/EnergyHarvestingPanel";
import { SensorHealthPanel } from "@/components/mission/SensorHealthPanel";
import { SensorDiagnosticsPanel } from "@/components/mission/SensorDiagnosticsPanel";
import type {
  MotionTelemetry,
  DisplacementTelemetry,
  GeneratorTelemetry,
  HarvestingTelemetry,
  SensorStatusItem,
} from "@/types/mission";

const DigitalTwin = lazy(() => import("@/components/mission/DigitalTwin"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WaveSense Mission Control | Edge AI Wave & Microgrid Monitor" },
      {
        name: "description",
        content:
          "Real-time mission control dashboard for edge AI wave impact detection, DSP telemetry, and solar microgrid relay management on ESP32 buoy nodes.",
      },
      { property: "og:title", content: "WaveSense Mission Control" },
      {
        property: "og:description",
        content:
          "Live 3D digital twin, wave DSP telemetry, edge AI inference and microgrid power control in one dashboard.",
      },
    ],
  }),
  component: MissionControl,
});

/* ---------------- helpers ---------------- */

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const fmt = (v: number, d = 1) => v.toFixed(d);

type Sample = { t: number; ax: number; ay: number; az: number };

// Fully deterministic integer LCG noise: identical on server and client, so the
// first render hydrates cleanly (Math.random or raw trig would mismatch).
const lcg = (n: number) => ((n * 1103515245 + 12345) >>> 8) % 1000;
const q = (v: number) => Math.round(v * 100) / 100;

function makeSample(i: number): Sample {
  return {
    t: i,
    ax: q(0.42 + (lcg(i * 3 + 1) / 1000) * 0.4),
    ay: q(0.18 + (lcg(i * 3 + 2) / 1000) * 0.3),
    az: q(1.07 + (lcg(i * 3 + 3) / 1000) * 0.25),
  };
}

type LogEntry = {
  time: string;
  tag: "SYS" | "AI" | "PWR" | "NET" | "I2C";
  msg: string;
};

const TAG_STYLE: Record<LogEntry["tag"], string> = {
  SYS: "text-slate-500",
  AI: "text-rose-500",
  PWR: "text-amber-500",
  NET: "text-sky-500",
  I2C: "text-teal-600",
};

const LOG_POOL: Omit<LogEntry, "time">[] = [
  { tag: "SYS", msg: "MPU6050 IMU buffer filled (256 samples @ 100Hz)." },
  {
    tag: "I2C",
    msg: "VL53L0X ToF range validated (158 mm, displacement +18 mm).",
  },
  {
    tag: "SYS",
    msg: "Hall interrupt GPIO27 triggered: 326 RPM (5.43 Hz pulse).",
  },
  {
    tag: "PWR",
    msg: "INA226 #1 Harvester active: 4.01 V / 4.02 mA (16.1 mW).",
  },
  { tag: "AI", msg: "IMPACT DETECTED - Conf 98.4% (TFLM quantised)." },
  {
    tag: "PWR",
    msg: "INA226 #2 Battery SOC 22.5% - Relay armed above cutoff threshold.",
  },
  { tag: "NET", msg: "Local AP stream heartbeat OK (12ms RTT)." },
  { tag: "I2C", msg: "I2C bus arbitration nominal: 4/4 devices ACK @ 400kHz." },
  { tag: "SYS", msg: "FFT feature extraction committed to ring buffer." },
];

function stamp(d = new Date()) {
  return d.toTimeString().slice(0, 8);
}

/* ---------------- shell ---------------- */

function Panel({
  title,
  icon,
  span = "lg:col-span-2",
  right,
  bodyClass = "",
  children,
}: {
  title: string;
  icon: React.ReactNode;
  span?: string;
  right?: React.ReactNode;
  bodyClass?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`${span} flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2 text-slate-400">
          {icon}
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </h2>
        </div>
        {right}
      </header>
      <div className={`flex-1 p-4 ${bodyClass}`}>{children}</div>
    </section>
  );
}

function Bar({
  label,
  value,
  display,
  color,
}: {
  label: string;
  value: number;
  display: string;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <span className="font-mono text-xs text-slate-800">{display}</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500 ease-out`}
          style={{ width: `${clamp(value, 0, 100)}%` }}
        />
      </div>
    </div>
  );
}

function SocArc({ soc }: { soc: number }) {
  const r = 70;
  const cx = 90;
  const cy = 80;
  const len = Math.PI * r;
  const path = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 180 92" className="w-full max-w-[220px]">
        <path
          d={path}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={12}
          strokeLinecap="round"
        />
        <path
          d={path}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - clamp(soc, 0, 100) / 100)}
          style={{ transition: "stroke-dashoffset 500ms ease-out" }}
        />
      </svg>
      <div className="-mt-8 text-center">
        <div className="font-mono text-3xl text-slate-800">{fmt(soc)}%</div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          State of charge
        </div>
      </div>
    </div>
  );
}

/* ---------------- site chrome ---------------- */

const NAV = [
  ["Overview", "#overview"],
  ["Pipeline", "#pipeline"],
  ["Hardware", "#hardware"],
  ["Monitoring", "#monitoring"],
  ["FAQ", "#faq"],
] as const;

function SiteNav() {
  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-slate-50/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <a href="#overview" className="flex items-center gap-2 text-slate-900">
          <Hexagon
            className="h-5 w-5 fill-sky-500/10 text-sky-500"
            strokeWidth={2.2}
          />
          <span className="text-sm font-bold tracking-tight">WaveSense</span>
        </a>
        <ul className="hidden items-center gap-6 md:flex">
          {NAV.map(([label, href]) => (
            <li key={href}>
              <a
                href={href}
                className="text-[13px] font-medium text-slate-500 transition-colors hover:text-slate-900"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href="#monitoring"
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-[13px] font-semibold text-slate-50 transition-colors hover:bg-slate-800"
        >
          Live dashboard
        </a>
      </div>
    </nav>
  );
}

function SectionHead({
  eyebrow,
  title,
  desc,
}: {
  eyebrow: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="font-mono text-[11px] uppercase tracking-wider text-sky-600">
        {eyebrow}
      </span>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-500">{desc}</p>
    </div>
  );
}

function Capabilities() {
  const items = [
    {
      icon: <Waves className="h-5 w-5 text-sky-500" />,
      title: "100 Hz MPU6050 Motion Sensing",
      body: "Rigidly mounted six-axis IMU capturing 3-axis acceleration, angular gyro rates, pitch/roll, and wave frequency.",
    },
    {
      icon: <Activity className="h-5 w-5 text-sky-500" />,
      title: "VL53L0X PTO Displacement",
      body: "Time-of-Flight optical ranging measuring internal mechanical linear travel against calibrated datum.",
    },
    {
      icon: <Cpu className="h-5 w-5 text-sky-500" />,
      title: "Hall Generator Speed & TinyML",
      body: "Hardware interrupt pulse counter tracking rotary RPM / linear magnetic events with on-device AI inference.",
    },
    {
      icon: <Zap className="h-5 w-5 text-sky-500" />,
      title: "Dual INA226 Power Shunts",
      body: "Independent precision monitoring for wave harvesting output and battery/load microgrid balancing.",
    },
    {
      icon: <Radio className="h-5 w-5 text-sky-500" />,
      title: "Sub-Second Telemetry & Diagnostics",
      body: "Continuous I²C bus arbitration, per-sensor health polling, and local AP streaming with zero cloud dependence.",
    },
    {
      icon: <Terminal className="h-5 w-5 text-sky-500" />,
      title: "Transducer Conversion Trace",
      body: "End-to-end physics pipeline linking wave acceleration → displacement → generator speed → electrical milliwatts.",
    },
  ];
  return (
    <section
      id="overview"
      className="border-t border-slate-200 bg-slate-50 px-6 py-20"
    >
      <SectionHead
        eyebrow="Capabilities"
        title="Everything the node does at the edge"
        desc="No cloud round-trip in the control loop. Sensing, signal processing, inference, power arbitration, and telemetry all run on the buoy itself."
      />
      <div className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <div
            key={it.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
              {it.icon}
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              {it.title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
              {it.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pipeline() {
  const steps = [
    [
      "01",
      "Wave Motion",
      "MPU6050 rigidly mounted inside buoy measures 3-axis accel and gyro rates at 100 Hz.",
    ],
    [
      "02",
      "PTO Displacement",
      "VL53L0X optical ToF sensor subtracts reference to calculate linear mechanical travel.",
    ],
    [
      "03",
      "Generator Speed",
      "Hall effect sensor triggers GPIO interrupt pulses: RPM = pulses/s × 60.",
    ],
    [
      "04",
      "Electrical Harvesting",
      "INA226 #1 measures generator voltage, current, and instantaneous milliwatts.",
    ],
    [
      "05",
      "Microgrid & Inference",
      "INA226 #2 monitors LiFePO4 storage while TFLM model classifies wave impact.",
    ],
  ];
  return (
    <section
      id="pipeline"
      className="border-t border-slate-200 bg-white px-6 py-20"
    >
      <SectionHead
        eyebrow="Pipeline"
        title="From wave motion to harvested electricity"
        desc="A deterministic transducer conversion chain monitored across dedicated digital and analog sensing channels."
      />
      <ol className="mx-auto mt-12 grid max-w-6xl gap-4 md:grid-cols-5">
        {steps.map(([n, title, body]) => (
          <li
            key={n}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
          >
            <span className="font-mono text-[11px] text-sky-600">{n}</span>
            <h3 className="mt-2 text-sm font-semibold text-slate-900">
              {title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
              {body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Hardware() {
  const specs: [string, string][] = [
    ["MCU", "ESP32-S3 · 240 MHz"],
    ["IMU", "MPU-6050 (0x68) · 6-Axis"],
    ["Displacement", "VL53L0X (0x29) · ToF Optical"],
    ["Speed Sensor", "Hall Effect · GPIO27 Interrupt"],
    ["Harvester Shunt", "INA226 #1 (0x40) · High-Side"],
    ["Storage Shunt", "INA226 #2 (0x41) · Battery/Load"],
    ["Inference", "TFLite Micro · int8 (12ms)"],
    ["Storage", "microSD · CSV Ring Trace"],
    ["Battery", "12 V LiFePO4 · 20 Ah"],
    ["Relay", "30 A Latching · SOC Gated"],
    ["Link", "Local Wi-Fi AP · 2 Hz Stream"],
    ["Enclosure", "IP67 Sealed Marine Buoy"],
  ];
  return (
    <section
      id="hardware"
      className="border-t border-slate-200 bg-slate-50 px-6 py-20"
    >
      <SectionHead
        eyebrow="Hardware"
        title="Node Alpha bill of materials"
        desc="A field-serviceable stack chosen for low idle draw, marine tolerance and deterministic timing."
      />
      <dl className="mx-auto mt-12 grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {specs.map(([k, v]) => (
          <div
            key={k}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          >
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {k}
            </dt>
            <dd className="mt-1 font-mono text-[13px] text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Faq() {
  const qa: [string, string][] = [
    [
      "How is buoy mechanical displacement measured vs wave height?",
      "The VL53L0X optical Time-of-Flight sensor measures internal linear displacement within the mechanical PTO housing by subtracting a calibrated reference datum. It quantifies mechanical stroke rather than external ocean wave height.",
    ],
    [
      "How does the Hall sensor compute generator RPM?",
      "The Hall sensor on GPIO27 detects magnet passes. Using the standard relation RPM = pulses/sec × 60 (e.g. 5.43 pulses/sec × 60 ≈ 326 RPM), rotary generator speed is computed. The system can also switch to Linear PTO mode for moving-coil flux events.",
    ],
    [
      "Why are there two INA226 current/voltage sensors?",
      "INA226 #1 (0x40) is dedicated to the wave energy harvesting circuit (measuring instantaneous generator voltage, current, and power). INA226 #2 (0x41) monitors overall LiFePO4 battery pack storage and system load.",
    ],
    [
      "What happens if one sensor on the I²C bus encounters an error?",
      "The ESP32 firmware isolates faults on a per-sensor basis. If VL53L0X or INA226 times out, the diagnostic panel flags the specific address with an I²C timeout error while maintaining telemetry from all other online peripherals.",
    ],
  ];
  return (
    <section id="faq" className="border-t border-slate-200 bg-white px-6 py-20">
      <SectionHead
        eyebrow="FAQ"
        title="Operating questions"
        desc="The details operators ask most often before a deployment window."
      />
      <div className="mx-auto mt-12 grid max-w-4xl gap-3">
        {qa.map(([q_, a]) => (
          <details
            key={q_}
            className="group rounded-xl border border-slate-200 bg-slate-50/60 px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              {q_}
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 px-6 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2 text-slate-900">
            <Hexagon
              className="h-5 w-5 fill-sky-500/10 text-sky-500"
              strokeWidth={2.2}
            />
            <span className="text-sm font-bold tracking-tight">WaveSense</span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
            Real-time edge AI wave monitoring and autonomous microgrid control
            for offshore buoy networks.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10">
          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              System
            </h3>
            <ul className="mt-3 space-y-2">
              {NAV.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-[13px] text-slate-500 transition-colors hover:text-slate-900"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Node
            </h3>
            <ul className="mt-3 space-y-2 font-mono text-[12px] text-slate-500">
              <li>ESP32-NODE-ALPHA</li>
              <li>18.92°N 72.83°E</li>
              <li>FW 1.4.2 · TFLM int8</li>
              <li>Status: online</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t border-slate-200 pt-6 font-mono text-[11px] text-slate-400 sm:flex-row sm:justify-between">
        <span>© 2026 WaveSense Systems</span>
        <span>Telemetry interval 500 ms · Live Simulated Transducer Feed</span>
      </div>
    </footer>
  );
}

/* ---------------- hero ---------------- */

function Hero() {
  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-6 font-sans text-slate-800">
      {/* grid backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(100,116,139,.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,.13) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 70% 60% at 50% 45%, #000 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 60% at 50% 45%, #000 40%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-500 shadow-sm backdrop-blur-sm">
          <Hexagon className="h-3.5 w-3.5 fill-sky-500/10 text-sky-500" />{" "}
          WaveSense · ESP32 Node Alpha
        </span>

        <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-6xl">
          Real-time edge AI for
          <br />
          <span className="text-sky-600">wave impact & microgrid</span>{" "}
          intelligence
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-500">
          An offshore buoy platform that samples MPU6050 motion, VL53L0X PTO
          displacement, Hall generator RPM, and dual INA226 harvesting shunts —
          classifying wave impacts and autonomously balancing a microgrid with
          sub-second telemetry.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href="#monitoring"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-50 shadow-sm transition-colors hover:bg-slate-800"
          >
            View live monitoring <ArrowDown className="h-4 w-4" />
          </a>
          <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 font-mono text-[11px] uppercase tracking-wider text-slate-500 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Node online · 18.92°N 72.83°E
          </span>
        </div>

        <dl className="mx-auto mt-14 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Sample rate", "100 Hz MPU"],
            ["Displacement", "VL53L0X ToF"],
            ["Generator", "Hall RPM"],
            ["Power Shunt", "Dual INA226"],
          ].map(([k, v]) => (
            <div
              key={k}
              className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2.5 text-left shadow-sm backdrop-blur-sm"
            >
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {k}
              </dt>
              <dd className="font-mono text-sm text-slate-800">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <a
        href="#monitoring"
        aria-label="Scroll to live monitoring"
        className="absolute bottom-8 z-10 text-slate-400 transition-colors hover:text-slate-600"
      >
        <ChevronDown className="h-6 w-6 animate-bounce" />
      </a>
    </section>
  );
}

/* ---------------- page ---------------- */

const INITIAL_SENSORS: SensorStatusItem[] = [
  {
    id: "esp32",
    name: "ESP32-S3",
    addressOrPin: "Core MCU",
    type: "Processor",
    online: true,
  },
  {
    id: "mpu6050",
    name: "MPU6050",
    addressOrPin: "0x68",
    type: "IMU Motion",
    online: true,
  },
  {
    id: "vl53l0x",
    name: "VL53L0X",
    addressOrPin: "0x29",
    type: "ToF Displacement",
    online: true,
  },
  {
    id: "ina226_1",
    name: "INA226 #1",
    addressOrPin: "0x40",
    type: "Harvester Shunt",
    online: true,
  },
  {
    id: "ina226_2",
    name: "INA226 #2",
    addressOrPin: "0x41",
    type: "Storage/Load Shunt",
    online: true,
  },
  {
    id: "hall",
    name: "HALL",
    addressOrPin: "GPIO27",
    type: "Speed/Event Interrupt",
    online: true,
  },
];

function MissionControl() {
  const [data, setData] = useState<Sample[]>(() =>
    Array.from({ length: 48 }, (_, i) => makeSample(i)),
  );

  // 1. MPU6050 Motion State
  const [motion, setMotion] = useState<MotionTelemetry>({
    ax: 0.42,
    ay: 0.18,
    az: 1.07,
    gx: 4.2,
    gy: -2.1,
    gz: 8.7,
    pitch: 12.4,
    roll: -4.2,
    motionRms: 0.84,
    waveFreq: 1.44,
  });

  // 2. VL53L0X Displacement State
  const [displacement, setDisplacement] = useState<DisplacementTelemetry>({
    distance: 158,
    reference: 140,
    displacement: 18,
    maxDisplacement: 42,
    minDisplacement: -31,
    status: "NORMAL",
  });

  // 3. Hall Sensor Generator State
  const [generator, setGenerator] = useState<GeneratorTelemetry>({
    rpm: 326,
    pulseFreq: 5.43,
    revolutions: 326,
    magneticEvents: 326,
    status: "ROTATING",
    mode: "rotary",
  });

  // 4. INA226 #1 Energy Harvesting State
  const [harvesting, setHarvesting] = useState<HarvestingTelemetry>({
    voltage: 4.01,
    current: 4.02,
    power: 16.1,
    energyWh: 0.004,
    peakPower: 28.7,
    history: Array.from({ length: 30 }, (_, i) => ({
      t: i,
      power: 14 + Math.sin(i * 0.4) * 8 + (lcg(i * 7) / 1000) * 4,
    })),
  });

  // Edge AI & Microgrid (INA226 #2) State
  const [ai, setAi] = useState({
    conf: 98.4,
    anomaly: 0.84,
    dsp: 12,
    ram: 184,
  });
  const [soc, setSoc] = useState(22.5);
  const [power, setPower] = useState({ solar: 12.4, load: 45.0 });
  const [relay, setRelay] = useState(true);

  // Sensor Health & Diagnostics State
  const [sensors, setSensors] = useState<SensorStatusItem[]>(INITIAL_SENSORS);
  const [lastScanTime, setLastScanTime] = useState(stamp());

  const [logs, setLogs] = useState<LogEntry[]>(() =>
    LOG_POOL.slice(0, 4).map((l, i) => ({ ...l, time: `14:22:${10 + i * 4}` })),
  );
  const tick = useRef(48);

  useEffect(() => {
    const id = setInterval(() => {
      tick.current += 1;
      const i = tick.current;

      // 1. Update MPU6050 waveform & telemetry
      const curAx =
        0.42 + Math.sin(i * 0.35) * 0.45 + (Math.random() - 0.5) * 0.15;
      const curAy =
        0.18 + Math.cos(i * 0.22) * 0.35 + (Math.random() - 0.5) * 0.12;
      const curAz =
        1.07 + Math.sin(i * 0.5 + 1) * 0.3 + (Math.random() - 0.5) * 0.1;
      const curPitch =
        12.4 + Math.sin(i * 0.3) * 4 + (Math.random() - 0.5) * 1.5;
      const curRoll =
        -4.2 + Math.cos(i * 0.24) * 2.5 + (Math.random() - 0.5) * 1.0;
      const curRms = 0.84 + Math.abs(Math.sin(i * 0.2)) * 0.25;
      const curFreq = 1.44 + Math.sin(i * 0.15) * 0.12;

      setData((prev) => [
        ...prev.slice(-47),
        {
          t: i,
          ax: q(Math.max(0, curAx * 2.5)),
          ay: q(Math.max(0, curAy * 3.0)),
          az: q(Math.max(0, curAz * 1.8)),
        },
      ]);

      setMotion({
        ax: curAx,
        ay: curAy,
        az: curAz,
        gx: 4.2 + Math.sin(i * 0.4) * 2.5,
        gy: -2.1 + Math.cos(i * 0.35) * 1.8,
        gz: 8.7 + Math.sin(i * 0.28) * 3.2,
        pitch: curPitch,
        roll: curRoll,
        motionRms: curRms,
        waveFreq: curFreq,
      });

      // 2. Update VL53L0X displacement
      setDisplacement((prev) => {
        const rawDist = Math.round(
          140 + Math.sin(i * 0.3) * 26 + (Math.random() - 0.5) * 6,
        );
        const disp = rawDist - prev.reference;
        return {
          ...prev,
          distance: rawDist,
          displacement: disp,
          maxDisplacement: Math.max(prev.maxDisplacement, disp),
          minDisplacement: Math.min(prev.minDisplacement, disp),
          status: Math.abs(disp) > 35 ? "LIMIT_WARNING" : "NORMAL",
        };
      });

      // 3. Update Hall Generator RPM & pulse freq
      const curPulse = clamp(
        5.43 + Math.sin(i * 0.3) * 1.8 + (Math.random() - 0.5) * 0.4,
        1.2,
        9.5,
      );
      const curRpm = Math.round(curPulse * 60);
      setGenerator((prev) => ({
        ...prev,
        pulseFreq: curPulse,
        rpm: curRpm,
        revolutions: prev.revolutions + 1,
        magneticEvents: prev.magneticEvents + Math.round(curPulse * 0.5),
        status: curPulse > 0.5 ? "ROTATING" : "IDLE",
      }));

      // 4. Update INA226 #1 Harvesting values
      const curV = clamp(
        4.01 + Math.sin(i * 0.3) * 0.65 + (Math.random() - 0.5) * 0.15,
        1.5,
        6.2,
      );
      const curI = clamp(
        4.02 + Math.sin(i * 0.3) * 1.2 + (Math.random() - 0.5) * 0.3,
        0.5,
        8.5,
      );
      const curP = curV * curI;
      setHarvesting((prev) => ({
        ...prev,
        voltage: curV,
        current: curI,
        power: curP,
        energyWh: prev.energyWh + (curP / 1000) * (0.5 / 3600),
        peakPower: Math.max(prev.peakPower, curP),
        history: [...prev.history.slice(-29), { t: i, power: curP }],
      }));

      // 5. Update AI, SOC, Power
      setAi((p) => ({
        conf: clamp(p.conf + (Math.random() - 0.5) * 2, 85, 99.6),
        anomaly: clamp(p.anomaly + (Math.random() - 0.5) * 0.05, 0.2, 0.95),
        dsp: Math.round(clamp(p.dsp + (Math.random() - 0.5) * 2, 10, 18)),
        ram: Math.round(clamp(p.ram + (Math.random() - 0.5) * 6, 170, 240)),
      }));

      setSoc((p) => clamp(p + (Math.random() - 0.55) * 0.15, 20.0, 48.0));
      setPower({
        solar: clamp(12.4 + (Math.random() - 0.5) * 3, 4, 18),
        load: clamp(45 + (Math.random() - 0.5) * 5, 32, 58),
      });

      // 6. Log pool emission
      if (i % 4 === 0) {
        const entry = LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)]!;
        setLogs((prev) => [{ ...entry, time: stamp() }, ...prev].slice(0, 40));
      }
    }, 500);

    return () => clearInterval(id);
  }, []);

  const handleTareDisplacement = (newRef: number) => {
    setDisplacement((prev) => ({
      ...prev,
      reference: newRef,
      displacement: prev.distance - newRef,
    }));
    setLogs((prev) => [
      {
        time: stamp(),
        tag: "I2C",
        msg: `VL53L0X zero reference datum updated to ${newRef} mm.`,
      },
      ...prev,
    ]);
  };

  const handleToggleGeneratorMode = () => {
    setGenerator((prev) => {
      const nextMode = prev.mode === "rotary" ? "linear" : "rotary";
      return { ...prev, mode: nextMode };
    });
    setLogs((prev) => [
      {
        time: stamp(),
        tag: "SYS",
        msg: `Generator PTO mode switched to: ${generator.mode === "rotary" ? "Linear PTO Flux" : "Rotary Shaft RPM"}.`,
      },
      ...prev,
    ]);
  };

  const handleToggleSensorFault = (sensorId: string) => {
    setSensors((prev) =>
      prev.map((s) => {
        if (s.id === sensorId) {
          const nextOnline = !s.online;
          return { ...s, online: nextOnline };
        }
        return s;
      }),
    );
    const target = sensors.find((s) => s.id === sensorId);
    if (target) {
      const isFaulting = target.online;
      setLogs((prev) => [
        {
          time: stamp(),
          tag: "I2C",
          msg: isFaulting
            ? `FAULT INJECTION: ${target.addressOrPin} ${target.name} stopped responding (I²C TIMEOUT).`
            : `RECOVERED: ${target.addressOrPin} ${target.name} bus ACK re-established.`,
        },
        ...prev,
      ]);
    }
  };

  const handleRescanBus = () => {
    setLastScanTime(stamp());
    setLogs((prev) => [
      {
        time: stamp(),
        tag: "I2C",
        msg: `I2C Wire0 scan completed @ 400kHz. ${sensors.filter((s) => s.online).length} ACKs received.`,
      },
      ...prev,
    ]);
  };

  const mpuSensor = sensors.find((s) => s.id === "mpu6050");
  const vl53Sensor = sensors.find((s) => s.id === "vl53l0x");
  const hallSensor = sensors.find((s) => s.id === "hall");
  const ina1Sensor = sensors.find((s) => s.id === "ina226_1");

  return (
    <>
      <SiteNav />
      <Hero />
      <Capabilities />
      <Pipeline />
      <Hardware />

      <main
        id="monitoring"
        className="min-h-screen scroll-mt-14 bg-slate-50 p-4 font-sans text-slate-800 lg:p-6"
      >
        {/* 1. Command ribbon */}
        <header className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div className="flex items-center gap-2.5">
            <Hexagon
              className="h-6 w-6 fill-sky-500/10 text-sky-500"
              strokeWidth={2.2}
            />
            <h1 className="text-sm font-bold tracking-tight text-slate-900">
              WAVESENSE <span className="text-slate-300">//</span>{" "}
              ESP32-NODE-ALPHA
            </h1>
          </div>
          <p className="font-mono text-[11px] text-slate-500">
            LAT: <span className="text-slate-800">18.92°N</span> | LON:{" "}
            <span className="text-slate-800">72.83°E</span> | I²C:{" "}
            <span className="text-teal-600 font-semibold">400 kHz WIRE0</span> |
            LINK:{" "}
            <span className="text-sky-500 font-semibold">LOCAL AP STREAM</span>
          </p>
          <div className="flex items-center gap-3">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-600">
              <Plug className="h-3.5 w-3.5" /> Connect WebSerial
            </button>
            <span className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                System live
              </span>
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          {/* 5. WAVE → ELECTRICITY CONVERSION CHAIN PIPELINE (Top highlight) */}
          <ConversionChainPanel
            motion={motion}
            displacement={displacement}
            generator={generator}
            harvesting={harvesting}
          />

          {/* 2. 3D Digital Twin visualizer */}
          <Panel
            title="3D Digital Twin Visualizer"
            icon={<Waves className="h-4 w-4" />}
            span="lg:col-span-2"
            bodyClass="p-0"
            right={
              <span className="font-mono text-[11px] text-slate-400">
                ORBIT · DRAG TO INSPECT
              </span>
            }
          >
            <div className="relative h-[300px] overflow-hidden rounded-b-xl bg-slate-50">
              <ClientOnly
                fallback={
                  <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
                    initialising twin…
                  </div>
                }
              >
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
                      loading mesh…
                    </div>
                  }
                >
                  <DigitalTwin />
                </Suspense>
              </ClientOnly>
              <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-slate-200 bg-white/85 px-3 py-1.5 font-mono text-[11px] text-slate-700 shadow-sm backdrop-blur-sm">
                PITCH: {motion.pitch >= 0 ? "+" : ""}
                {fmt(motion.pitch)}° | ROLL: {motion.roll >= 0 ? "+" : ""}
                {fmt(motion.roll)}°
              </div>
            </div>
          </Panel>

          {/* 1. MPU6050 Motion Panel */}
          <MpuMotionPanel
            motion={motion}
            samples={data}
            isError={mpuSensor?.online === false}
          />

          {/* 2. VL53L0X Buoy Displacement Panel */}
          <div className="lg:col-span-2">
            <BuoyDisplacementPanel
              displacement={displacement}
              onTareReference={handleTareDisplacement}
              isError={vl53Sensor?.online === false}
            />
          </div>

          {/* 3. Hall Sensor Generator Panel */}
          <div className="lg:col-span-2">
            <GeneratorPanel
              generator={generator}
              onToggleMode={handleToggleGeneratorMode}
              isError={hallSensor?.online === false}
            />
          </div>

          {/* 4. INA226 #1 Energy Harvesting Panel with Live Power vs Time Graph */}
          <EnergyHarvestingPanel
            harvesting={harvesting}
            isError={ina1Sensor?.online === false}
          />

          {/* Edge AI Inference Core */}
          <Panel
            title="Edge AI Inference Core"
            icon={<Cpu className="h-4 w-4" />}
            span="lg:col-span-1"
            right={
              <span className="font-mono text-[11px] text-slate-400">
                TFLM · v0.9.3
              </span>
            }
          >
            <div
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 ${
                motion.motionRms > 1.2
                  ? "bg-rose-50 text-rose-700"
                  : ai.anomaly > 0.6
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
              }`}
            >
              <Radio className="h-4 w-4 shrink-0" />
              <span className="font-mono text-xs font-semibold tracking-wide">
                STATE:{" "}
                {motion.motionRms > 1.2
                  ? "HIGH WAVE IMPACT"
                  : ai.anomaly > 0.6
                    ? "ELEVATED SWELL"
                    : "NOMINAL SEA STATE"}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <Bar
                label="Confidence"
                value={ai.conf}
                display={`${fmt(ai.conf)}%`}
                color="bg-sky-500"
              />
              <Bar
                label="Anomaly score"
                value={ai.anomaly * 100}
                display={fmt(ai.anomaly, 2)}
                color={ai.anomaly > 0.6 ? "bg-rose-500" : "bg-emerald-500"}
              />
            </div>

            <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100 text-xs">
              {[
                ["DSP execution", `${ai.dsp}ms`],
                ["RAM", `${ai.ram}/320KB`],
                ["Window", "2.0s"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <dt className="font-semibold uppercase tracking-wider text-slate-500">
                    {k}
                  </dt>
                  <dd className="font-mono text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          {/* Microgrid Power & Hardware Relay (INA226 #2 - Storage & Load) */}
          <Panel
            title="Microgrid & Relay · INA226 #2"
            icon={<Zap className="h-4 w-4" />}
            span="lg:col-span-1"
            right={
              <span className="font-mono text-[11px] text-slate-400">
                0x41 · 12V LiFePO4
              </span>
            }
          >
            <SocArc soc={soc} />

            <div className="mt-3 divide-y divide-slate-100 border-y border-slate-100 text-xs">
              <div className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 font-semibold uppercase tracking-wider text-slate-500">
                  <Battery className="h-3.5 w-3.5 text-emerald-500" /> Battery %
                </span>
                <span className="font-mono text-emerald-500">{fmt(soc)}%</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 font-semibold uppercase tracking-wider text-slate-500">
                  <Plug className="h-3.5 w-3.5 text-sky-500" /> System load
                </span>
                <span className="font-mono text-rose-500">
                  -{fmt(power.load)}W
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Auto-cutoff relay
                </div>
                <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10px] text-amber-700">
                  <TriangleAlert className="h-3 w-3" /> Cutoff @ 20.0% SOC
                </span>
              </div>
              <button
                role="switch"
                aria-checked={relay}
                aria-label="Auto-cutoff relay"
                onClick={() => setRelay((v) => !v)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
                  relay ? "bg-emerald-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    relay ? "translate-x-[1.375rem]" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </Panel>

          {/* 6. SENSOR HEALTH PANEL */}
          <div className="lg:col-span-2">
            <SensorHealthPanel
              sensors={sensors}
              wifiConnected={true}
              onToggleSensorFault={handleToggleSensorFault}
            />
          </div>

          {/* 7. SENSOR DIAGNOSTICS PANEL */}
          <div className="lg:col-span-2">
            <SensorDiagnosticsPanel
              sensors={sensors}
              i2cClockKhz={400}
              lastScanTime={lastScanTime}
              onRescanBus={handleRescanBus}
            />
          </div>

          {/* 8. Event log */}
          <Panel
            title="Telemetry Event Log"
            icon={<Terminal className="h-4 w-4" />}
            span="lg:col-span-4"
            right={
              <span className="font-mono text-[11px] text-slate-400">
                {logs.length} events
              </span>
            }
          >
            <div className="h-56 overflow-y-auto rounded-lg bg-slate-100 p-3 font-mono text-[11px] leading-relaxed">
              {logs.map((l, i) => (
                <div
                  key={`${l.time}-${i}`}
                  className="flex gap-2 whitespace-nowrap"
                >
                  <span className="text-slate-400">[{l.time}]</span>
                  <span className={`font-semibold ${TAG_STYLE[l.tag]}`}>
                    [{l.tag}]
                  </span>
                  <span className="text-slate-700">{l.msg}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </main>
      <Faq />
      <SiteFooter />
    </>
  );
}
