/**
 * ReelConfig
 * ----------------
 * Reel-specific configuration: spin physics, timing, animation.
 * These are engine-level constants, not game-specific.
 * Game-specific layout lives in the GameDefinition.
 */
export const ReelConfig = {
  // Buffer symbols above/below visible area for smooth scrolling
  BUFFER_SYMBOLS: 2,

  // Spin physics
  SPIN_SPEED: 30,           // pixels per frame at full speed
  SPIN_ACCELERATION: 2,     // acceleration rate
  SPIN_DECELERATION: 0.95,  // deceleration multiplier

  // Stopping
  REEL_STOP_DELAY: 150,     // ms delay between each reel stopping
  BOUNCE_DISTANCE: 20,      // overshoot distance on stop
  BOUNCE_DURATION: 100,     // ms for bounce animation

  // Minimum spin time before stopping (ms)
  MIN_SPIN_TIME: 500,
};
