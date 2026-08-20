import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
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

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fmt = (v: number, d = 1) => v.toFixed(d);

type Sample = { t: number; ax: number; ay: number; az: number };

// Fully deterministic integer LCG noise: identical on server and client, so the
// first render hydrates cleanly (Math.random or raw trig would mismatch).
const lcg = (n: number) => ((n * 1103515245 + 12345) >>> 8) % 1000;
const q = (v: number) => Math.round(v * 100) / 100;

function makeSample(i: number): Sample {
  return {
    t: i,
    ax: q(2 + (lcg(i * 3 + 1) / 1000) * 1.9),
    ay: q(1.6 + (lcg(i * 3 + 2) / 1000) * 1.4),
    az: q(1.1 + (lcg(i * 3 + 3) / 1000) * 1.1),
  };
}

type LogEntry = { time: string; tag: "SYS" | "AI" | "PWR" | "NET"; msg: string };

const TAG_STYLE: Record<LogEntry["tag"], string> = {
  SYS: "text-slate-500",
  AI: "text-rose-500",
  PWR: "text-amber-500",
  NET: "text-sky-500",
};

const LOG_POOL: Omit<LogEntry, "time">[] = [
  { tag: "SYS", msg: "Buffer filled (256 samples)." },
  { tag: "AI", msg: "IMPACT DETECTED - Conf 98%." },
  { tag: "PWR", msg: "SOC dropping to 22.5%. Nearing cutoff." },
  { tag: "NET", msg: "Local AP stream heartbeat OK (12ms RTT)." },
  { tag: "SYS", msg: "IMU calibration drift within tolerance." },
  { tag: "AI", msg: "Anomaly score 0.84 — window 2.0s." },
  { tag: "PWR", msg: "Solar input +12.4W / load -45.0W." },
  { tag: "SYS", msg: "FFT window committed to ring buffer." },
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h2>
        </div>
        {right}
      </header>
      <div className={`flex-1 p-4 ${bodyClass}`}>{children}</div>
    </section>
  );
}

function Metric({ label, value, unit, tone = "text-slate-800" }: {
  label: string;
  value: string;
  unit?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className={`font-mono text-lg leading-tight ${tone}`}>
        {value}
        {unit ? <span className="ml-0.5 text-xs text-slate-400">{unit}</span> : null}
      </div>
    </div>
  );
}

function Bar({ label, value, display, color }: {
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
        <path d={path} fill="none" stroke="#e2e8f0" strokeWidth={12} strokeLinecap="round" />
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
          <Hexagon className="h-5 w-5 fill-sky-500/10 text-sky-500" strokeWidth={2.2} />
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
      <span className="font-mono text-[11px] uppercase tracking-wider text-sky-600">{eyebrow}</span>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-500">{desc}</p>
    </div>
  );
}

function Capabilities() {
  const items = [
    {
      icon: <Waves className="h-5 w-5 text-sky-500" />,
      title: "100 Hz motion sensing",
      body: "Six-axis IMU sampling with hardware timestamping, ring-buffered into 2.0 s analysis windows.",
    },
    {
      icon: <Activity className="h-5 w-5 text-sky-500" />,
      title: "On-device DSP",
      body: "Bandpass filtering, RMS and peak extraction plus FFT features computed entirely on the ESP32.",
    },
    {
      icon: <Cpu className="h-5 w-5 text-sky-500" />,
      title: "TinyML inference",
      body: "A quantised TFLite Micro classifier scores wave impacts and anomalies in under 20 ms.",
    },
    {
      icon: <Zap className="h-5 w-5 text-sky-500" />,
      title: "Autonomous microgrid",
      body: "Wave-energy harvesting with SOC-aware load shedding and relay cutoff below safe thresholds.",
    },
    {
      icon: <Radio className="h-5 w-5 text-sky-500" />,
      title: "Sub-second telemetry",
      body: "Local AP streaming at 2 Hz with heartbeat monitoring and automatic reconnection.",
    },
    {
      icon: <Terminal className="h-5 w-5 text-sky-500" />,
      title: "Full event trace",
      body: "Every system, AI, power and network event is tagged and retained for post-mission review.",
    },
  ];
  return (
    <section id="overview" className="border-t border-slate-200 bg-slate-50 px-6 py-20">
      <SectionHead
        eyebrow="Capabilities"
        title="Everything the node does at the edge"
        desc="No cloud round-trip in the control loop. Sensing, signal processing, inference and power arbitration all run on the buoy itself."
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
            <h3 className="mt-4 text-sm font-semibold text-slate-900">{it.title}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{it.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pipeline() {
  const steps = [
    ["01", "Acquire", "IMU + pressure sampled at 100 Hz into a lock-free ring buffer."],
    ["02", "Process", "Bandpass, detrend and FFT features extracted per 2.0 s window."],
    ["03", "Infer", "TFLM model emits impact class, confidence and anomaly score."],
    ["04", "Actuate", "Relay and load profile adjusted from SOC and inference output."],
    ["05", "Stream", "Frames pushed to mission control and mirrored to the event log."],
  ];
  return (
    <section id="pipeline" className="border-t border-slate-200 bg-white px-6 py-20">
      <SectionHead
        eyebrow="Pipeline"
        title="From wave motion to decision in one cycle"
        desc="A deterministic five-stage loop that completes well inside the 500 ms telemetry interval."
      />
      <ol className="mx-auto mt-12 grid max-w-6xl gap-4 md:grid-cols-5">
        {steps.map(([n, title, body]) => (
          <li key={n} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
            <span className="font-mono text-[11px] text-sky-600">{n}</span>
            <h3 className="mt-2 text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Hardware() {
  const specs: [string, string][] = [
    ["MCU", "ESP32-S3 · 240 MHz"],
    ["IMU", "MPU-6050 · ±4 g"],
    ["Sample rate", "100 Hz"],
    ["Window", "2.0 s / 200 samples"],
    ["Model", "TFLite Micro · int8"],
    ["Inference", "12–20 ms"],
    ["Storage", "microSD · CSV trace"],
    ["Battery", "12 V LiFePO4 · 20 Ah"],
    ["Harvester", "Wave linear generator"],
    ["Relay", "30 A latching · SOC gated"],
    ["Link", "Local Wi-Fi AP · 2 Hz"],
    ["Enclosure", "IP67 sealed buoy"],
  ];
  return (
    <section id="hardware" className="border-t border-slate-200 bg-slate-50 px-6 py-20">
      <SectionHead
        eyebrow="Hardware"
        title="Node Alpha bill of materials"
        desc="A field-serviceable stack chosen for low idle draw, marine tolerance and deterministic timing."
      />
      <dl className="mx-auto mt-12 grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {specs.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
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
      "Does the buoy need connectivity to work?",
      "No. Inference and power arbitration run locally. If the link drops the node keeps logging to microSD and replays events once mission control reconnects.",
    ],
    [
      "Where does the energy come from?",
      "A linear wave-motion generator charges the 12 V LiFePO4 pack. There is no solar array — the microgrid is sized around wave harvesting and SOC-gated load shedding.",
    ],
    [
      "How is an impact classified?",
      "Each 2.0 s window is reduced to time and frequency features, then scored by a quantised TFLM model. Confidence above the operating threshold raises an AI event in the log.",
    ],
    [
      "Is the dashboard data live?",
      "The dashboard streams a simulated node feed at 500 ms intervals so the full telemetry, inference and power path can be reviewed without deploying hardware.",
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
            <p className="mt-3 text-[13px] leading-relaxed text-slate-500">{a}</p>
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
            <Hexagon className="h-5 w-5 fill-sky-500/10 text-sky-500" strokeWidth={2.2} />
            <span className="text-sm font-bold tracking-tight">WaveSense</span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
            Real-time edge AI wave monitoring and autonomous microgrid control for offshore buoy
            networks.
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
        <span>Telemetry interval 500 ms · Simulated feed</span>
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
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, #000 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 60% at 50% 45%, #000 40%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-500 shadow-sm backdrop-blur-sm">
          <Hexagon className="h-3.5 w-3.5 fill-sky-500/10 text-sky-500" /> WaveSense · ESP32 Node
          Alpha
        </span>

        <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-6xl">
          Real-time edge AI for
          <br />
          <span className="text-sky-600">wave impact & microgrid</span> intelligence
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-500">
          An offshore buoy platform that samples IMU motion at 100 Hz, runs on-device DSP and
          TinyML inference to classify wave impacts, and autonomously balances a solar LiFePO4
          microgrid — all streamed to mission control with sub-second latency.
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
            ["Sample rate", "100 Hz"],
            ["Inference", "TFLM"],
            ["Window", "2.0 s"],
            ["Battery", "12V LiFePO4"],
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


function MissionControl() {
  const [data, setData] = useState<Sample[]>(() =>
    Array.from({ length: 48 }, (_, i) => makeSample(i)),
  );
  const [attitude, setAttitude] = useState({ pitch: 12.4, roll: -4.2 });
  const [ai, setAi] = useState({ conf: 98, anomaly: 0.84, dsp: 12, ram: 184 });
  const [soc, setSoc] = useState(22.5);
  const [power, setPower] = useState({ solar: 12.4, load: 45.0 });
  const [relay, setRelay] = useState(true);
  const [logs, setLogs] = useState<LogEntry[]>(() =>
    LOG_POOL.slice(0, 3).map((l, i) => ({ ...l, time: `14:22:${10 + i * 4}` })),
  );
  const tick = useRef(48);

  useEffect(() => {
    const id = setInterval(() => {
      tick.current += 1;
      const i = tick.current;
      setData((prev) => [
        ...prev.slice(-47),
        {
          t: i,
          ax: 2 + Math.sin(i * 0.35) * 1.5 + Math.random() * 0.5,
          ay: 1.6 + Math.cos(i * 0.22) * 1.1 + Math.random() * 0.4,
          az: 1.1 + Math.sin(i * 0.5 + 1) * 0.8 + Math.random() * 0.3,
        },
      ]);
      setAttitude({
        pitch: Math.sin(i * 0.3) * 14 + (Math.random() - 0.5) * 2,
        roll: Math.cos(i * 0.24) * 7 + (Math.random() - 0.5) * 1.6,
      });
      setAi((p) => ({
        conf: clamp(p.conf + (Math.random() - 0.5) * 3, 78, 99.4),
        anomaly: clamp(p.anomaly + (Math.random() - 0.5) * 0.06, 0.1, 0.99),
        dsp: Math.round(clamp(p.dsp + (Math.random() - 0.5) * 3, 8, 21)),
        ram: Math.round(clamp(p.ram + (Math.random() - 0.5) * 8, 150, 268)),
      }));
      setSoc((p) => clamp(p + (Math.random() - 0.62) * 0.35, 18.4, 46));
      setPower({
        solar: clamp(12.4 + (Math.random() - 0.5) * 4, 2, 22),
        load: clamp(45 + (Math.random() - 0.5) * 8, 28, 62),
      });
      if (i % 4 === 0) {
        const entry = LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)]!;
        setLogs((prev) => [{ ...entry, time: stamp() }, ...prev].slice(0, 40));
      }
    }, 500);
    return () => clearInterval(id);
  }, []);

  const peak = Math.max(...data.map((d) => d.ax));
  const rms = Math.sqrt(data.reduce((s, d) => s + d.ay * d.ay, 0) / data.length);
  const critical = peak > 3.5;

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
          <Hexagon className="h-6 w-6 fill-sky-500/10 text-sky-500" strokeWidth={2.2} />
          <h1 className="text-sm font-bold tracking-tight text-slate-900">
            WAVESENSE <span className="text-slate-300">//</span> ESP32-NODE-ALPHA
          </h1>
        </div>
        <p className="font-mono text-[11px] text-slate-500">
          LAT: <span className="text-slate-800">18.92°N</span> | LON:{" "}
          <span className="text-slate-800">72.83°E</span> | STATUS:{" "}
          <span className="text-sky-500">LOCAL AP STREAM</span>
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
        {/* 2. Digital twin */}
        <Panel
          title="3D Digital Twin Visualizer"
          icon={<Waves className="h-4 w-4" />}
          bodyClass="p-0"
          right={
            <span className="font-mono text-[11px] text-slate-400">ORBIT · DRAG TO INSPECT</span>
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
              PITCH: {attitude.pitch >= 0 ? "+" : ""}
              {fmt(attitude.pitch)}° | ROLL: {attitude.roll >= 0 ? "+" : ""}
              {fmt(attitude.roll)}°
            </div>
          </div>
        </Panel>

        {/* 3. Wave telemetry */}
        <Panel
          title="Wave Telemetry & DSP"
          icon={<Activity className="h-4 w-4" />}
          right={<span className="font-mono text-[11px] text-slate-400">100 Hz · IMU6</span>}
        >
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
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
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="t" tick={false} axisLine={{ stroke: "#e2e8f0" }} height={8} />
                <YAxis
                  domain={[0, 5]}
                  tick={{ fontSize: 10, fill: "#94a3b8", fontFamily: "monospace" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    fontSize: 11,
                    fontFamily: "monospace",
                    boxShadow: "0 4px 16px rgba(15,23,42,.06)",
                  }}
                />
                <ReferenceLine
                  y={3.5}
                  stroke="#f43f5e"
                  strokeDasharray="6 4"
                  label={{
                    value: "Critical Impact",
                    position: "insideTopRight",
                    fill: "#f43f5e",
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ax"
                  stroke="#0ea5e9"
                  strokeWidth={1.6}
                  fill="url(#gx)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="ay"
                  stroke="#6366f1"
                  strokeWidth={1.4}
                  fill="url(#gy)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="az"
                  stroke="#14b8a6"
                  strokeWidth={1.4}
                  fill="url(#gz)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Metric
              label="Peak"
              value={fmt(peak, 2)}
              unit="g"
              tone={critical ? "text-rose-500" : "text-slate-800"}
            />
            <Metric label="RMS Vel" value={fmt(rms, 2)} unit="mm/s" />
            <Metric label="Freq" value={fmt(1.2 + rms * 0.1, 2)} unit="Hz" />
          </div>
        </Panel>

        {/* 4. Edge AI */}
        <Panel
          title="Edge AI Inference Core"
          icon={<Cpu className="h-4 w-4" />}
          right={<span className="font-mono text-[11px] text-slate-400">TFLM · v0.9.3</span>}
        >
          <div
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 ${
              critical
                ? "bg-rose-50 text-rose-700"
                : ai.anomaly > 0.6
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <Radio className="h-4 w-4 shrink-0" />
            <span className="font-mono text-xs font-semibold tracking-wide">
              STATE:{" "}
              {critical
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
                <dt className="font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
                <dd className="font-mono text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        {/* 5. Microgrid */}
        <Panel
          title="Microgrid Power & Hardware Relay"
          icon={<Zap className="h-4 w-4" />}
          right={<span className="font-mono text-[11px] text-slate-400">LiFePO4 · 12V</span>}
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
              <span className="font-mono text-rose-500">-{fmt(power.load)}W</span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Auto-cutoff relay
              </div>
              <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10px] text-amber-700">
                <TriangleAlert className="h-3 w-3" /> Cuts load at 20.0% SOC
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

        {/* 6. Event log */}
        <Panel
          title="Telemetry Event Log"
          icon={<Terminal className="h-4 w-4" />}
          span="lg:col-span-4"
          right={<span className="font-mono text-[11px] text-slate-400">{logs.length} events</span>}
        >
          <div className="h-56 overflow-y-auto rounded-lg bg-slate-100 p-3 font-mono text-[11px] leading-relaxed">
            {logs.map((l, i) => (
              <div key={`${l.time}-${i}`} className="flex gap-2 whitespace-nowrap">
                <span className="text-slate-400">[{l.time}]</span>
                <span className={`font-semibold ${TAG_STYLE[l.tag]}`}>[{l.tag}]</span>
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
