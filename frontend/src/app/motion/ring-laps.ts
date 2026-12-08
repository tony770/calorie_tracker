export interface RingLaps {
  /** 0 to 1: how much of the calorie goal is used (eaten minus burned). */
  firstLap: number;
  /** 0 to 1: the soft second lap, drawn only when over goal. */
  secondLap: number;
  /** kcal over goal, shown as "N over"; 0 when not over. */
  over: number;
}

/** The progress ring's laps for a calorie goal and remaining (remaining = goal − eaten + burned). */
export function ringLaps(goal: number, remaining: number): RingLaps {
  const used = (goal - remaining) / goal;
  const over = Math.max(0, -remaining);
  return {
    firstLap: clamp(used),
    secondLap: clamp(over / goal),
    over,
  };
}

function clamp(lap: number): number {
  return Math.min(1, Math.max(0, lap));
}
