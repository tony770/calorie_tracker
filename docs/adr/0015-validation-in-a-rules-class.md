# ADR-0015: Request validation in a plain rules class, not Bean Validation

Status: accepted (2026-12-10; recorded after ticket 04 built it this way); amended 2026-12-11

## Context
Onboarding and profile edits accept the same fields (display units, time zone, height, calorie goal, protein target) and must reject the same bad values with a 400 before anything is written. One rule needs custom logic: the time zone must be a real IANA name. Spring's usual tool is Bean Validation (`@Valid` with `@NotNull`, `@Min`, `@Max` on the request's fields).

## Decision
- Each package that accepts input keeps its field rules in one package-private class of static methods, such as `ProfileRules`. A failing rule throws `ResponseStatusException(BAD_REQUEST)` with a message naming the field and its bounds.
- Each request record has a `validate()` method listing the rules it needs, and the controller calls it first, before any read or write in its transaction.
- A rule that only one form has (onboarding's `weightKg`) is written inline in that form's `validate()` with `require`.
- Each endpoint's integration test checks that every kind of invalid field gets a 400 and changes nothing.

## Alternatives considered
- Bean Validation annotations on the request records. That's the Spring convention, it reports every invalid field in one response, it can't be forgotten once `@Valid` is on the parameter, and springdoc shows the bounds in the OpenAPI schema. Rejected for now because sharing rules across two forms needs composed annotations such as `@CalorieGoal`, the time zone check needs a custom annotation plus a `ConstraintValidator`, and it adds a dependency.

## Consequences
- Each field rule lives in exactly one place, as plain code that can be read and debugged.
- Errors come one at a time: a form with three bad fields takes three requests to find all of them. Our own frontend validates before sending, so this mostly affects other API clients.
- Swagger shows field types but not their bounds.
- A new endpoint that forgets to call `validate()` accepts anything; the 400 tests in each endpoint's IT are what catch it.
- Switching later is contained: the existing 400 tests check behaviour, not the mechanism, so they stay as the safety net.

## Amendment (2026-12-11, ticket 07)
A rules class is package-private unless a form in **another package** accepts the same field. Then the rules class of the package that owns the data becomes `public`, and only the rules others need are public. Example: `WeighInRules` in `weight` is public because onboarding (`profile`) records the first weigh-in and checks `weightKg` with `WeighInRules.weightKg`. This replaces the inline onboarding rule this ADR first described. The other package calls the owner's rule rather than copying its bounds, so each field rule still lives in one place.

