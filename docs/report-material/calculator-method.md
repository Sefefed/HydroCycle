# Preliminary Pipe-Sizing Calculator

The calculator runs in the browser and reports a **preliminary estimate**, not a construction approval. Civil Engineering and local supplier data must be confirmed before using a recommendation.

## Inputs and outputs

Inputs include requested flow (L/min), static head (m), pipe length (m), target velocity (m/s), stream depth (m, recorded only), fitting counts and loss coefficients, and PVC roughness (mm). Output includes an ideal internal diameter, selected illustrative nominal PVC size, actual velocity, Reynolds number, friction/minor/total head loss, pressure equivalent, warnings, comparison candidates, and substituted calculation steps.

## Equations

Let `Q` be flow in m³/s, `D` be pipe internal diameter in m, `V` be velocity in m/s, `L` be pipe length, `g = 9.81 m/s²`, `ν = 1.004e-6 m²/s`, and `ΣK` be total fitting loss coefficient.

```text
Q [m³/s] = flow [L/min] / 60000
D_ideal = sqrt(4 Q / (π V_target))
V_actual = 4 Q / (π D²)
Re = V_actual D / ν
f = 64 / Re                                  when Re < 2000
f = 0.25 / log10(e/(3.7D) + 5.74/Re^0.9)² otherwise (Swamee–Jain)
hf = f (L/D) V_actual² / (2g)
hm = (ΣK) V_actual² / (2g)
H_total = H_static + hf + hm
P [bar] = 0.0980665 × H_total [m water]
```

The chosen recommendation is the smallest listed standard internal diameter that is at least the ideal diameter; listed dimensions are illustrative SDR 11 values.

## Assumptions and limitations

- Water properties use approximately 20 °C; actual viscosity and density may differ.
- Darcy–Weisbach and Swamee–Jain are used within their usual engineering assumptions; transitional flow is flagged rather than treated as precise.
- Minor losses use editable K values that Civil Engineering must validate.
- The PVC size table is illustrative; local supplier dimensions and pressure class must be checked.
- Stream depth is recorded only; it is not in the hydraulic formula pending a Civil Engineering definition.
- The pressure equivalent is a head conversion, not a measured pump pressure or proof that the pump can achieve the design point.
