import { matchExercises } from './exercise-match';

/** The catalog as the server sends it: sorted by name. */
const catalog = [
  { name: 'Back squat' },
  { name: 'Bench press' },
  { name: 'Dumbbell bench press' },
  { name: 'Incline dumbbell press' },
  { name: 'Overhead press' },
  { name: 'Pull-up' },
  { name: 'Pressdown' },
];

const names = (query: string) => matchExercises(query, catalog).matches.map((e) => e.name);

/** The exercise picker's search (user story 45). */
describe('matchExercises', () => {
  it('finds exercises with a word that starts with the query, ignoring case', () => {
    expect(names('BEN')).toEqual(['Bench press', 'Dumbbell bench press']);
  });

  it('puts names that start with the query first, each group keeping catalog order', () => {
    expect(names('pre')).toEqual([
      'Pressdown',
      'Bench press',
      'Dumbbell bench press',
      'Incline dumbbell press',
      'Overhead press',
    ]);
  });

  it('needs every word of the query to start a word of the name, in any order', () => {
    expect(names('inc  dumb')).toEqual(['Incline dumbbell press']);
    expect(names('press bench')).toEqual(['Bench press', 'Dumbbell bench press']);
  });

  it('treats a hyphen as a break between words', () => {
    expect(names('up')).toEqual(['Pull-up']);
  });

  it('shows the whole catalog, and offers nothing to create, for a blank query', () => {
    for (const blank of ['', '   ']) {
      expect(names(blank)).toEqual(catalog.map((e) => e.name));
      expect(matchExercises(blank, catalog).create).toBeNull();
    }
  });

  it('offers to create the typed name, trimmed with single spaces, when no exercise has it', () => {
    expect(matchExercises('  Zercher   squat ', catalog).create).toBe('Zercher squat');
    expect(matchExercises('Bench', catalog).create).toBe('Bench');
  });

  it('offers nothing to create when an exercise has the name, ignoring case and spaces', () => {
    expect(matchExercises(' bench  PRESS', catalog).create).toBeNull();
  });
});
