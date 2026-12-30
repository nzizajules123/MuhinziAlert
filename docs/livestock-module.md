# Livestock module

The livestock screen contains an overview, groups, animals, history and reminders.
It uses the existing farmer profile, local storage, calendar and Firebase profile sync.
Labels are available in English, Kinyarwanda and French.

## Working with records

- Create a group with species, purpose, housing, location and the number of animals
  not yet identified. Older herd counts are treated as unidentified animals.
- Register a tag once. Select a group and choose **Identify an existing group
  member** to replace one unidentified animal without increasing the group count.
  Choose **Add a new animal to group** for a new arrival.
- Change an animal's group to transfer it. Archiving an animal retains its records
  and reserves its tag. Archiving a group unassigns its identified animals; its
  unidentified count is retained in the archived group, outside active totals.
- Record health observations, vaccinations, deworming, treatments, veterinary visits,
  feed, weight, mating, pregnancy, births, production and transactions in history.
  Register offspring from the mother's card to link the birth to her.
- Schedule care from the activity form or enter a next due date. Reminders are
  also added to the farm calendar. Mating estimates a birth date using the species
  gestation interval; enter a different date when a veterinarian provides one.
- Feed and water figures are estimates, adjusted for heat and dry weather.
  Record actual feed in the feeding activity and weight in kilograms. Milk is
  measured in liters, eggs by count and meat in kilograms. Financial amounts are
  RWF. Profit is total recorded sales less purchases and feed and vet expenses;
  it excludes other costs and is not an accounting statement.

## Storage and limits

Records are stored in the existing farmer profile on the device. Changes are
saved locally before a background attempt to sync the profile to Firebase.
Firebase configuration and connectivity determine remote availability. The
existing profile sync has no durable retry queue for failed profile writes.
Calendar completion and livestock reminder completion are managed separately.
Large histories share the Firestore farmer document size limit.

## Checks

Run `node --test tests/livestock.test.cjs tests/livestockScreen.test.cjs` for
service data flows and a rendered dashboard check with mocked native components.
Run `npx tsc --noEmit` and `npx expo lint` for the mobile project. Device testing
is still needed for native interaction and notification delivery.
