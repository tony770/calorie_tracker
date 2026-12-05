import { Routes } from '@angular/router';
import { Profile } from './profile/profile';

/** Screens of the signed-in, onboarded app. Home's dashboard arrives in ticket 06. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', children: [] },
  { path: 'profile', component: Profile, title: 'Profile' },
  { path: '**', redirectTo: '' },
];
