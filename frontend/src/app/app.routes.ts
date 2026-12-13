import { Routes } from '@angular/router';
import { ComingSoon } from './coming-soon/coming-soon';
import { Home } from './home/home';
import { Profile } from './profile/profile';
import { Progress } from './progress/progress';
import { Workouts } from './workouts/workouts';

/** Screens of the signed-in, onboarded app, one per bottom tab. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home, title: 'Home' },
  { path: 'diary', component: ComingSoon, title: 'Diary' },
  { path: 'workouts', component: Workouts, title: 'Workouts' },
  { path: 'progress', component: Progress, title: 'Progress' },
  { path: 'profile', component: Profile, title: 'Profile' },
  { path: '**', redirectTo: '' },
];
