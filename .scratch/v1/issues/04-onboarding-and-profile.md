# 04: Onboarding and profile

**What to build:** A first-time user completes one onboarding screen (units, current weight, height, calorie goal, optional protein target; time zone detected automatically) and lands in the app. Their onboarding weight becomes their first weigh-in. The Profile tab lets them edit these later. Changing the calorie goal never changes the goal shown for past days. See spec: Profile module, Time and dates, Units; user stories 4–11. ADR-0008, ADR-0009, ADR-0010.

**Blocked by:** 03 (Sign in with Google)

**Status:** resolved

- [x] New users are routed to onboarding; returning users skip it
- [x] Time zone is detected from the device as an IANA zone and is editable
- [x] Display units (metric or imperial) are chosen at onboarding and editable
- [ ] Weights are stored in kg with three decimal places and shown in the user's units (storage and conversion done here; no screen shows a weight until tickets 06–08)
- [x] Onboarding weight is saved as a weigh-in on today's local date
- [x] Calorie goals are stored as a history; the goal for any local date is the one effective on that date
- [x] Changing the goal today leaves earlier days' goals unchanged (integration test)
- [x] Optional protein target can be set and cleared
- [x] Domain unit tests cover kg↔lb round trips (225 lb stays 225 lb)
