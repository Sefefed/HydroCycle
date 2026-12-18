export const GRAVITY_MPS2 = 9.81 // Standard gravitational acceleration near Earth's surface.
export const KINEMATIC_VISCOSITY_M2PS = 1.004e-6 // Water kinematic viscosity at approximately 20 C.
export const HEAD_TO_BAR = 0.0980665 // One metre of water head expressed as bar.
export const DEFAULT_FITTING_K = Object.freeze({ elbows: 0.9, valves: 0.2, tees: 1.8 }) // TODO-CONFIRM fitting loss coefficients with Civil Engineering.
export const DEFAULT_PIPE_ROUGHNESS_MM = 0.0015 // Representative smooth PVC roughness; validate against supplier data.
