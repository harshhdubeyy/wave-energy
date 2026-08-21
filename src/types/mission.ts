export interface MotionTelemetry {
    ax: number; // Acceleration X (g)
    ay: number; // Acceleration Y (g)
    az: number; // Acceleration Z (g)
    gx: number; // Gyro X (°/s)
    gy: number; // Gyro Y (°/s)
    gz: number; // Gyro Z (°/s)
    pitch: number; // Pitch (°)
    roll: number; // Roll (°)
    motionRms: number; // Motion RMS (g)
    waveFreq: number; // Wave frequency (Hz)
  }
  
  export interface DisplacementTelemetry {
    distance: number; // mm
    reference: number; // mm
    displacement: number; // mm (distance - reference)
    maxDisplacement: number; // mm
    minDisplacement: number; // mm
    status: "NORMAL" | "OSCILLATING" | "LIMIT_WARNING";
  }
  
  export interface GeneratorTelemetry {
    rpm: number;
    pulseFreq: number; // Hz
    revolutions: number;
    magneticEvents: number;
    status: "ROTATING" | "IDLE" | "TRANSIENT";
    mode: "rotary" | "linear";
  }
  
  export interface HarvestingTelemetry {
    voltage: number; // V
    current: number; // mA
    power: number; // mW
    energyWh: number; // Wh
    peakPower: number; // mW
    history: Array<{ t: number; power: number }>;
  }
  
  export interface SensorStatusItem {
    id: string;
    name: string;
    addressOrPin: string;
    type: string;
    online: boolean;
    errorMsg?: string;
    latencyMs?: number;
  }
  