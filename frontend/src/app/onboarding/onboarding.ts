import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { heightCmFrom, showHeightIn } from '../height-fields';
import { Device, timeZoneOptions } from '../device';
import { Session } from '../session';
import { DisplayUnits, toStoredKg } from '../units';

/** What POST /api/onboarding expects: metric values plus the device's date, instant, and zone. */
interface OnboardingRequest {
  displayUnits: DisplayUnits;
  weightKg: number;
  heightCm: number;
  calorieGoal: number;
  proteinTargetG: number | null;
  timeZone: string;
  localDate: string;
  loggedAt: string;
}

/** The one-screen onboarding form (user stories 4–7, 10). */
@Component({
  selector: 'app-onboarding',
  imports: [ReactiveFormsModule],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.css',
})
export class Onboarding {
  private readonly http = inject(HttpClient);
  private readonly session = inject(Session);
  private readonly device = inject(Device);

  protected readonly saving = signal(false);
  protected readonly saveFailed = signal(false);
  protected readonly timeZones = timeZoneOptions(this.device.timeZone());

  protected readonly form = inject(FormBuilder).group({
    displayUnits: ['metric' as DisplayUnits],
    weight: [null as number | null, [Validators.required, Validators.min(0.1)]],
    heightCm: [null as number | null, [Validators.required, Validators.min(1)]],
    heightFeet: [null as number | null, [Validators.required, Validators.min(1)]],
    heightInches: [
      0 as number | null,
      [Validators.required, Validators.min(0), Validators.max(11)],
    ],
    calorieGoal: [null as number | null, [Validators.required, Validators.min(1)]],
    proteinTargetG: [null as number | null, [Validators.min(1)]],
    timeZone: [this.device.timeZone(), Validators.required],
  });

  constructor() {
    showHeightIn('metric', this.form.controls);
    this.form.controls.displayUnits.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((units) => showHeightIn(units ?? 'metric', this.form.controls));
  }

  protected get units(): DisplayUnits {
    return this.form.controls.displayUnits.value ?? 'metric';
  }

  protected async start(): Promise<void> {
    if (this.form.invalid || this.saving()) return;
    const value = this.form.getRawValue();
    const units = this.units;
    const request: OnboardingRequest = {
      displayUnits: units,
      weightKg: toStoredKg(value.weight!, units),
      heightCm: heightCmFrom(units, this.form.controls),
      calorieGoal: value.calorieGoal!,
      proteinTargetG: value.proteinTargetG ?? null,
      timeZone: value.timeZone!,
      localDate: this.device.today(),
      loggedAt: this.device.now().toISOString(),
    };

    this.saving.set(true);
    this.saveFailed.set(false);
    try {
      await firstValueFrom(this.http.post<void>('/api/onboarding', request));
      this.session.onboarded();
    } catch {
      // Nothing was saved: stay here so the user can try again (a 401 ends the session instead).
      this.saveFailed.set(true);
    } finally {
      this.saving.set(false);
    }
  }
}
