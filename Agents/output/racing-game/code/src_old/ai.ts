import { GameState } from "./types";
import { AI_MAX_SPEED, BOOST_MULTIPLIER } from "./constants";
import { buildTrack, getSegmentAt } from "./track";

/**
 * Updates all AI cars for the given frame.
 *
 * @param state The mutable game state containing player and AI cars.
 * @param dt    Time delta for the frame in seconds.
 */
export function updateAiCars(state: GameState, dt: number): void {
  // Build (or retrieve) the track once per update.
  const track = buildTrack();
  const SEGMENT_LENGTH = 10; // meters per segment – arbitrary but consistent.
  const trackLength = track.length * SEGMENT_LENGTH;

  // Helper to keep values inside a range.
  const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));

  // Simple target speed based on player speed, never exceeding AI_MAX_SPEED.
  const baseTargetSpeed = Math.min(AI_MAX_SPEED, state.player.speed * 0.9);
  const acceleration = 30; // m/s² – arbitrary constant for AI acceleration.

  for (const ai of state.aiCars) {
    // 1️⃣ Determine current track segment for steering / boost logic.
    const segment = getSegmentAt(track, ai.position);

    // 2️⃣ Speed handling.
    let targetSpeed = baseTargetSpeed;

    // Apply boost if the segment provides it.
    if (segment?.hasBoost) {
      targetSpeed *= BOOST_MULTIPLIER;
    }

    if (ai.speed < targetSpeed) {
      ai.speed = Math.min(ai.speed + acceleration * dt, targetSpeed);
    } else {
      ai.speed = Math.max(ai.speed - acceleration * dt, targetSpeed);
    }

    // 3️⃣ Lateral offset (steering) – follow the curve of the road.
    // `segment.curve` is expected to be in the range [-1, 1].
    const curve = segment?.curve ?? 0;
    ai.offset += curve * dt * 0.5; // gentle steering response.
    ai.offset = clamp(ai.offset, -1, 1);

    // 4️⃣ Overtake logic.
    // If the AI is behind the player but close enough, attempt an overtake.
    const distanceToPlayer = state.player.position - ai.position;
    if (distanceToPlayer > 0 && distanceToPlayer < 10) {
      // Choose a side opposite to the player's current offset when possible.
      const side = Math.random() > 0.5 ? 1 : -1;
      ai.offset = clamp(state.player.offset + side * 0.5, -1, 1);
      // Give a small speed boost to complete the overtake.
      ai.speed = Math.min(ai.speed * 1.1, AI_MAX_SPEED);
    }

    // 5️⃣ Update position along the track.
    ai.position += ai.speed * dt;

    // 6️⃣ Lap handling – wrap around when completing a lap.
    if (ai.position >= trackLength) {
      ai.position -= trackLength;
      ai.lap = (ai.lap ?? 0) + 1;
    }

    // 7️⃣ Visual helpers.
    ai.lean = ai.offset; // simple lean proportional to lateral offset.
    ai.drifting = Math.abs(curve) > 0.5 && ai.speed > AI_MAX_SPEED * 0.7;
  }
}