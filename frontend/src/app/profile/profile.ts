import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { heightCmFrom, showHeightIn } from '../height-fields';
import { Device, timeZoneOptions } from '../device';
import { firstValueFrom } from 'rxjs';
import { DisplayUnits, cmToFeetInches } from '../units';

/** GET /api/profile: metric, as stored (ADR-0009). */
interface StoredProfile {
  displayUnits: DisplayUnits;
  heightCm: number;
  timeZone: string;
  calorieGoal: number;
  proteinTargetG: number | null;
}

/** PUT /api/profile: metric, plus the device's today, from which a changed goal applies (ADR-0010). */
interface ProfileEdit {
  displayUnits: DisplayUnits;
  heightCm: number;
  timeZone: string;
  calorieGoal: number;
  proteinTargetG: number | null;
  localDate: string;
}

/** The Profile tab: edit units, height, time zone, calorie goal, and protein target (stories 8, 10, 11). */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private readonly http = inject(HttpClient);
  private readonly device = inject(Device);

  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveFailed = signal(false);
  protected readonly timeZones = timeZoneOptions(this.device.timeZone());

  protected readonly form = inject(FormBuilder).group({
    displayUnits: ['metric' as DisplayUnits],
    heightCm: [null as number | null, [Validators.required, Validators.min(1)]],
    heightFeet: [null as number | null, [Validators.required, Validators.min(1)]],
    heightInches: [
      0 as number | null,
      [Validators.required, Validators.min(0), Validators.max(11)],
    ],
    calorieGoal: [null as number | null, [Validators.required, Validators.min(1)]],
    proteinTargetG: [null as number | null, [Validators.min(1)]],
    timeZone: ['', Validators.required],
  });

  constructor() {
    this.form.controls.displayUnits.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((units) => showHeightIn(units ?? 'metric', this.form.controls));
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.saved.set(false));
    this.http
      .get<StoredProfile>('/api/profile')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (profile) => this.show(profile),
        error: () => this.loadFailed.set(true),
      });
  }

  protected get units(): DisplayUnits {
    return this.form.controls.displayUnits.value ?? 'metric';
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;
    const value = this.form.getRawValue();
    const units = this.units;
    const edit: ProfileEdit = {
      displayUnits: units,
      heightCm: heightCmFrom(units, this.form.controls),
      timeZone: value.timeZone!,
      calorieGoal: value.calorieGoal!,
      proteinTargetG: value.proteinTargetG ?? null,
      localDate: this.device.today(),
    };

    this.saving.set(true);
    this.saveFailed.set(false);
    try {
      this.show(await firstValueFrom(this.http.put<StoredProfile>('/api/profile', edit)));
      this.saved.set(true);
    } catch {
      // Nothing changed on the server: keep the user's edits on screen so they can retry.
      this.saveFailed.set(true);
    } finally {
      this.saving.set(false);
    }
  }

  private show(profile: StoredProfile): void {
    const { feet, inches } = cmToFeetInches(profile.heightCm);
    this.form.setValue(
      {
        displayUnits: profile.displayUnits,
        heightCm: profile.heightCm,
        heightFeet: feet,
        heightInches: inches,
        calorieGoal: profile.calorieGoal,
        proteinTargetG: profile.proteinTargetG,
        timeZone: profile.timeZone,
      },
      { emitEvent: false },
    );
    showHeightIn(profile.displayUnits, this.form.controls);
    if (!this.timeZones.includes(profile.timeZone)) this.timeZones.push(profile.timeZone);
    this.loaded.set(true);
  }
}
