import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { APP_NAME, AppTitle } from './app-title';

@Component({ template: '' })
class Screen {}

/** The browser tab and task switcher say which screen, and which app. */
describe('AppTitle', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Screen, title: 'Home' },
          { path: 'untitled', component: Screen },
        ]),
        { provide: TitleStrategy, useClass: AppTitle },
      ],
    });
  });

  it("shows the screen's title, then the app's name", async () => {
    await RouterTestingHarness.create('/');

    expect(TestBed.inject(Title).getTitle()).toBe('Home · Spoonlift');
  });

  it("shows just the app's name on a screen without a title", async () => {
    await RouterTestingHarness.create('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe(APP_NAME);
  });
});
