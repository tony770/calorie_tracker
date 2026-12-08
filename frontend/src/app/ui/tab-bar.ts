import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface Tab {
  path: string;
  label: string;
  /** An SVG path on a 24×24 grid, drawn as a 2 px line. */
  icon: string;
}

const TABS: Tab[] = [
  { path: '/', label: 'Home', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' },
  {
    path: '/diary',
    label: 'Diary',
    icon: 'M6 3h11a1 1 0 0 1 1 1v17H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1zM9 8h6M9 12h6',
  },
  { path: '/workouts', label: 'Workouts', icon: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12' },
  { path: '/progress', label: 'Progress', icon: 'M4 19h16M5 15l4-5 4 3 6-7' },
  {
    path: '/profile',
    label: 'Profile',
    icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  },
];

/**
 * The bottom tabs: Home, Diary, Workouts, Progress, Profile (user story 28). Ticket 06 puts it in
 * the app shell and adds the routes it links to.
 */
@Component({
  selector: 'app-tab-bar',
  imports: [RouterLink, RouterLinkActive],
  styleUrl: './tab-bar.css',
  template: `
    <nav aria-label="Main">
      @for (tab of tabs; track tab.path) {
        <a
          class="tab"
          [routerLink]="tab.path"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: tab.path === '/' }"
          ariaCurrentWhenActive="page"
          [attr.data-testid]="'tab-' + tab.label.toLowerCase()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="tab.icon" /></svg>
          <span>{{ tab.label }}</span>
        </a>
      }
    </nav>
  `,
})
export class TabBar {
  protected readonly tabs = TABS;
}
