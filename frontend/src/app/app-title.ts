import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** The app's name (ticket 25): a spoon for eating, a lift in the gym; food and lifting in one app. */
export const APP_NAME = 'Spoonlift';

/** Sets the document title to "<screen> · Spoonlift" from each route's `title`. */
@Injectable()
export class AppTitle extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const screen = this.buildTitle(snapshot);
    this.title.setTitle(screen ? `${screen} · ${APP_NAME}` : APP_NAME);
  }
}
