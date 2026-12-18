# Hydraulic Pipe Sizing Calculator

The browser-only calculator provides a **preliminary estimate**, not a construction recommendation. Civil Engineering must review the inputs and results before any pipe is selected.

## Inputs and units

- Flow: L/min, converted to m³/s by dividing by 60,000.
- Static head and pipe length: metres.
- Target water velocity: m/s.
- Stream depth: metres, recorded in the design input only. It is not used in a calculation until the Civil Engineering team defines its role.
- Fitting counts and local-loss coefficients K.
- Pipe roughness: mm, converted to metres for the friction-factor equation.

## Calculation

1. Discharge: `Q [m³/s] = flow [L/min] / 60000`
2. Ideal internal diameter: `D = sqrt(4Q / (π × target velocity))`
3. Select the smallest listed standard PVC internal diameter that is at least D.
4. Actual pipe velocity: `V = Q / (πD²/4)`
5. Reynolds number: `Re = VD / ν`, using `ν = 1.004e-6 m²/s` for water near 20 °C.
6. Friction factor: `f = 64/Re` for laminar flow (`Re < 2000`); otherwise use Swamee–Jain.
7. Friction loss: `hf = f × (L/D) × V² / (2g)`.
8. Fitting loss: `hm = ΣK × V² / (2g)`.
9. Total head: `Htotal = Hstatic + hf + hm`.
10. Pressure equivalent: `P [bar] = 0.0980665 × Htotal [m]`.

The UI shows the input values used for a calculation, intermediate formula steps, adjacent pipe-size candidates, and warnings for velocity, head loss, transition flow, long pipe runs, and size-limit cases.

## Assumptions and TODO-CONFIRM

- The PVC size table is illustrative SDR 11 data and must be checked against the local supplier catalogue and pressure class.
- Fitting K values (elbow 0.9, valve 0.2, tee 1.8) need Civil Engineering confirmation.
- Water viscosity assumes approximately 20 °C.
- Stream depth is captured but intentionally has no formula.
- The target size model selects by ideal internal diameter and does not model pump-specific chamber behavior.