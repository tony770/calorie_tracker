import { FormControl } from '@angular/forms';
import { DisplayUnits, cmToFeetInches, feetInchesToCm } from './units';

/** A form's height inputs: cm for metric users, feet and inches for imperial users. */
export interface HeightControls {
  heightCm: FormControl<number | null>;
  heightFeet: FormControl<number | null>;
  heightInches: FormControl<number | null>;
}

/**
 * Switches the height inputs to `units`, carrying over whatever the user had entered in the other
 * units. Only the inputs for `units` stay enabled, and disabled inputs skip validation, so one form can
 * require cm from metric users and feet and inches from imperial users.
 */
export function showHeightIn(units: DisplayUnits, controls: HeightControls): void {
  const { heightCm, heightFeet, heightInches } = controls;
  const quietly = { emitEvent: false };
  if (units === 'imperial') {
    if (heightCm.enabled && heightCm.value) {
      const { feet, inches } = cmToFeetInches(heightCm.value);
      heightFeet.setValue(feet, quietly);
      heightInches.setValue(inches, quietly);
    }
    heightCm.disable(quietly);
    heightFeet.enable(quietly);
    heightInches.enable(quietly);
  } else {
    if (heightFeet.enabled && heightFeet.value) {
      heightCm.setValue(
        feetInchesToCm({ feet: heightFeet.value, inches: heightInches.value ?? 0 }),
        quietly,
      );
    }
    heightCm.enable(quietly);
    heightFeet.disable(quietly);
    heightInches.disable(quietly);
  }
}

/** The height the user entered, in the cm the server stores. */
export function heightCmFrom(units: DisplayUnits, controls: HeightControls): number {
  const { heightCm, heightFeet, heightInches } = controls;
  return units === 'imperial'
    ? feetInchesToCm({ feet: heightFeet.value!, inches: heightInches.value ?? 0 })
    : heightCm.value!;
}
