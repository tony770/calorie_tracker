import { Injectable } from '@angular/core';

/**
 * The device's clock and time zone: the only place the app reads them, so tests can swap in a fake
 * (provide `{ provide: Device, useValue: ... }`).
 */
@Injectable({ providedIn: 'root' })
export class Device {
  now(): Date {
    return new Date();
  }

  /** The device's IANA time zone, such as America/New_York. */
  timeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  /** Today's local date on this device (ADR-0008). */
  today(): string {
    return localDate(this.now(), this.timeZone());
  }
}

/** The calendar day (YYYY-MM-DD) that an instant falls on in a time zone. */
export function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Every IANA zone the browser knows, for a time zone picker, always including `current`. */
export function timeZoneOptions(current: string): string[] {
  const zones = new Set(Intl.supportedValuesOf('timeZone'));
  zones.add(current);
  return [...zones].sort();
}
