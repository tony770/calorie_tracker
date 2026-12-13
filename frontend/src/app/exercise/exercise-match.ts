/** What the exercise picker shows for what the user typed (user stories 45, 46). */
export interface ExerciseMatches<T> {
  /** Names that start with the query first, then names with a later word that does; each in catalog order. */
  matches: T[];
  /** The name to offer as "Create …", or null when the query is blank or an exercise already has it. */
  create: string | null;
}

/**
 * A name as the server stores and compares it: trimmed, single spaces inside. The server refuses a
 * second exercise with the same name ignoring case (409), so the picker never offers one.
 */
export function normalizedName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Whether two names are the same exercise's, as the server compares them (ignoring case). */
export function sameName(a: string, b: string): boolean {
  return normalizedName(a).toLowerCase() === normalizedName(b).toLowerCase();
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((word) => word !== '');
}

/**
 * Searches the catalog the way the picker does: every word of the query must start a word of the
 * name, ignoring case, in any order. Hyphens split words, so "up" finds "Pull-up".
 */
export function matchExercises<T extends { name: string }>(
  query: string,
  exercises: T[],
): ExerciseMatches<T> {
  const queryWords = words(query);
  const startsWithQuery: T[] = [];
  const rest: T[] = [];
  for (const exercise of exercises) {
    const nameWords = words(exercise.name);
    if (!queryWords.every((q) => nameWords.some((word) => word.startsWith(q)))) {
      continue;
    }
    if (nameWords.join(' ').startsWith(queryWords.join(' '))) {
      startsWithQuery.push(exercise);
    } else {
      rest.push(exercise);
    }
  }

  const name = normalizedName(query);
  const taken = exercises.some((exercise) => sameName(exercise.name, name));
  return { matches: [...startsWithQuery, ...rest], create: name === '' || taken ? null : name };
}
