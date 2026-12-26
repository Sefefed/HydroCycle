# Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-12-18 | Phase 1 uses placeholder React pages and a basic health-check backend. | Later phases own telemetry and live dashboard behavior. |
| 2026-12-24 | Raw sensor calibration is opt-in and disabled by default; startup requires explicit calibration values before it can be enabled. | Electrical calibration is not yet confirmed, so unverified coefficients must not silently affect reported readings. |
| 2026-12-24 | Raw flow pulse counts include their measured sampling interval in each payload. | Wi-Fi retry delays mean the send cadence cannot safely stand in for the actual pulse-count duration. |
| 2026-12-24 | Raw diagnostics stay in a bounded in-memory log and require `x-admin-key`; the hidden developer page asks for the key at runtime and does not persist it. | Preserve the prototype's admin boundary without embedding credentials in the frontend bundle. |
| 2026-12-24 | Device restart and rejected-reading counts are process-local; raw diagnostics and validation failures are not persisted. | Phase 6 requires lightweight prototype diagnostics, not a new persistent audit subsystem. The UI/API report these limits rather than implying durable counters. |

Unresolved technical assumptions are listed in `docs/PROGRESS.md` until confirmed.
