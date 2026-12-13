import { Component } from '@angular/core';
import { ExercisePicker } from '../exercise/exercise-picker';

/**
 * The Workouts tab. Until logging a workout lands (ticket 10), it holds the exercise catalog: find
 * an exercise, create one that's missing, and set the type and rest time of your own (user stories
 * 45–48). Ticket 10 puts the same picker inside the active workout.
 */
@Component({
  selector: 'app-workouts',
  imports: [ExercisePicker],
  styleUrl: './workouts.css',
  template: `
    <section class="workouts" data-testid="workouts">
      <h2>Workouts</h2>
      <p class="lead">Logging workouts is coming soon. Meanwhile, set up your exercises.</p>
      <h3>Exercises</h3>
      <app-exercise-picker [pickable]="false" />
    </section>
  `,
})
export class Workouts {}
