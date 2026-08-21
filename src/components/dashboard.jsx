import React, { useState } from 'react';

const SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const SENSOR_CHAR_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";
const CONTROL_CHAR_UUID = "8b00a12e-1b80-498c-85bc-223126f584e0";

export default function Dashboard() {
  const [isConnected, setIsConnected] = useState(false);
  const [sensorValue, setSensorValue] = useState('N/A');
  const [ledStatus, setLedStatus] = useState(false);
  const [controlChar, setControlChar] = useState(null);

  const connectBLE = async () => {
    try {
      // 1. Request Bluetooth Device
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ name: 'WaveSense ESP32' }],
        optionalServices: [SERVICE_UUID]
      });

      // 2. Connect to GATT Server
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);

      // 3. Listen to Live Sensor Stream
      const sensorChar = await service.getCharacteristic(SENSOR_CHAR_UUID);
      await sensorChar.startNotifications();
      sensorChar.addEventListener('characteristicvaluechanged', (event) => {
        const decodedValue = new TextDecoder().decode(event.target.value);
        setSensorValue(decodedValue);
      });

      // 4. Save Control Characteristic Reference
      const ctrlChar = await service.getCharacteristic(CONTROL_CHAR_UUID);
      setControlChar(ctrlChar);

      setIsConnected(true);
    } catch (error) {
      console.error("Bluetooth connection failed:", error);
    }
  };

  const toggleLED = async () => {
    if (!controlChar) return;
    const newState = !ledStatus;
    const encoder = new TextEncoder();
    
    // Send '1' for ON or '0' for OFF over Bluetooth
    await controlChar.writeValue(encoder.encode(newState ? '1' : '0'));
    setLedStatus(newState);
  };

  return (
    <div style={{ padding: '24px', fontFamily: 'sans-serif' }}>
      <h2>WaveSense Offline Bluetooth Dashboard</h2>
      
      {!isConnected ? (
        <button 
          onClick={connectBLE}
          style={{ padding: '12px 24px', fontSize: '16px', cursor: 'pointer' }}
        >
          Connect to WaveSense ESP32
        </button>
      ) : (
        <div>
          <p><strong>Status:</strong> Connected 🟢</p>
          <p><strong>Live Telemetry:</strong> {sensorValue}</p>
          <button 
            onClick={toggleLED}
            style={{
              padding: '10px 20px',
              backgroundColor: ledStatus ? '#ef4444' : '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            Turn LED {ledStatus ? 'OFF' : 'ON'}
          </button>
        </div>
      )}
    </div>
  );
}