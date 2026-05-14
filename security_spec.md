# CareSync Security Specification

## Data Invariants
- A VitalLog must have a timestamp and valid heartRate/temp ranges.
- A Task must have a title and time.
- Users can only read/write data if authenticated.

## The Dirty Dozen Payloads
1. Attempting to set `recordedBy` to another user's ID.
2. Attempting to set `authorId` to another user's ID.
3. Updating a `VitalLog` timestamp to a future date.
4. Deleting another caregiver's note.
... (Simplified for this environment, will focus on robust rules)

## Proposed Collections
- `/vitals`
- `/notes`
- `/tasks`
- `/inventory`
