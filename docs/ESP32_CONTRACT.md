# ESP32 Telemetry Contract

This contract is for the Electrical team. ESP32 firmware sends readings to the software backend; it does not write directly to the database or React application.

## Connection

- Send an HTTP POST every 2 seconds by default.
- Endpoint: `http://<laptop-lan-ip>:5000/api/telemetry`
- Header: `x-api-key: <DEVICE_API_KEY>`
- Content type: `application/json`
- Retry with backoff when Wi-Fi or the server is unavailable.
- The ESP32 needs a 2.4 GHz network. Never connect more than 3.3 V to an ESP32 GPIO.
- The backend uses server receipt time as authoritative; `deviceTime` is optional and is never trusted.

## Payload

```json
{
  "deviceId": "IETP-G74-ESP32",
  "flowRate": 18.5,
  "pressure": 0.42,
  "flowSensorOk": true,
  "pressureSensorOk": true,
  "uptimeSec": 3600,
  "wifiRssi": -61
}
```

When a sensor is disconnected or invalid, send null and set its corresponding flag to false:

```json
{
  "deviceId": "IETP-G74-ESP32",
  "flowRate": null,
  "pressure": 0.42,
  "flowSensorOk": false,
  "pressureSensorOk": true
}
```

Do not send zero for a disconnected sensor.

### Optional raw-sensor fields

Processed `flowRate` and `pressure` are the default contract. Raw conversion is disabled unless the backend operator deliberately enables `CALIBRATION_ENABLED` and configures confirmed calibration values in `backend/.env`.

If raw flow calibration is enabled, include `rawFlowPulses` as the integer pulses counted since the previous sample and `rawFlowIntervalSec` as the actual duration of that pulse-count window. Do not assume the nominal two-second send interval equals the measured pulse window after a Wi-Fi interruption. The backend computes:

`flowRate [L/min] = rawFlowPulses / PULSES_PER_LITRE × 60 / rawFlowIntervalSec`

If pressure calibration is enabled, include `rawPressureVoltage` as the voltage measured at the ESP32 ADC pin after the voltage divider. The backend maps configured `PRESSURE_V_MIN`..`PRESSURE_V_MAX` linearly to 0..`PRESSURE_MAX_BAR`. Values outside the configured calibration span are rejected, not clamped.

Raw fields can be sent alongside processed values; while calibration is enabled, a valid raw field takes precedence for its corresponding calculated value. If a sensor is faulty, send its processed value as `null`, flag it `false`, and omit or send `null` for its raw field. Calibration constants are unconfirmed; leave calibration off until Electrical has measured and approved them. The voltage at GPIO 34 must remain at or below 3.3 V.

## Short Arduino/ESP32 example

```cpp
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>

void postReading() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin("http://192.168.1.20:5000/api/telemetry");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", "replace-with-device-api-key");

  StaticJsonDocument<256> payload;
  payload["deviceId"] = "IETP-G74-ESP32";
  payload["flowRate"] = 18.5;
  payload["pressure"] = 0.42;
  payload["flowSensorOk"] = true;
  payload["pressureSensorOk"] = true;
  payload["uptimeSec"] = millis() / 1000;
  payload["wifiRssi"] = WiFi.RSSI();

  String body;
  serializeJson(payload, body);
  http.POST(body);
  http.end();
}
```

## Bring-up questions

- Is 0.30 bar gauge or absolute pressure?
- What is the transducer output-voltage range and transfer function?
- What is the YF-S201 calibration in pulses per litre after testing?
- What does the voltage divider output at full scale (must be <= 3.3 V)?
- How is a disconnected sensor detected?

## Bring-up procedure

Run the backend on a laptop connected to the same 2.4 GHz Wi-Fi network as the ESP32. Find the laptop's LAN IPv4 address (for example with `ipconfig` on Windows), use `http://<LAN-IP>:5000` in the firmware, and allow inbound TCP port 5000 through the laptop firewall only on the trusted private network. Keep the laptop awake and connected while testing. Do not expose this prototype API directly to the public internet.

1. **Network and fixed values:** with both sensors marked healthy, post safe fixed test values using the payload above. Confirm the HTTP response is 201 and the dashboard's latest values and server timestamp update. Check `/api/system/status` for online status. If the device is not posting, check the laptop LAN IP, Wi-Fi band, firewall, device key, and serial output.
2. **Flow sensor only:** keep pressure marked faulty (`pressure: null`, `pressureSensorOk: false`). Compare the flow reading against a measured bucket volume over a timed interval. Record the pulse count, actual counting interval, and flow error; do not enable pulse calibration before Electrical confirms pulses per litre.
3. **Pressure sensor only:** keep flow marked faulty (`flowRate: null`, `flowSensorOk: false`). Compare the pressure sensor against a reference gauge at multiple safe points. Verify the divider voltage at the ESP32 input never exceeds 3.3 V. Do not infer the voltage transfer function; have Electrical confirm its endpoints before enabling pressure calibration.
4. **Both sensors:** post both readings with both health flags true. Confirm units, freshness, Wi-Fi RSSI, and sensor health on the dashboard. Unplugging or invalidating one sensor must set its value to `null` and its flag false; it must never be reported as a healthy zero.
5. **Low-pressure behavior:** with the Mechanical/Electrical team controlling a safe test condition, verify the displayed pressure crosses the configured threshold and returns to normal after recovery. Confirm whether the 0.30 bar threshold is gauge or absolute before interpreting the result.

Record measured calibration comparisons and unresolved issues in `docs/TEST_LOG.md`. A successful simulator run is not evidence that the hardware calibration or pump performance is correct.
