# ESP32 Telemetry Contract

This contract is for the Electrical team. ESP32 firmware sends readings to the software backend; it does not write directly to the database or React application.

## Connection

- Send an HTTP POST every 2 seconds by default.
- Endpoint: `http://<laptop-lan-ip>:5000/api/telemetry`
- Header: `x-api-key: <DEVICE_API_KEY>`
- Content type: `application/json`
- Retry with backoff when Wi-Fi or the server is unavailable.
- The ESP32 needs a 2.4 GHz network. Never connect more than 3.3 V to an ESP32 GPIO.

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
