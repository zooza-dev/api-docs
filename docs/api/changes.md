---
title: API changes
description: Changes to the Zooza API that need action on your side, such as the attendance type make_up renamed to replacement on 15 December 2026.
sidebar_position: 8
---

# API changes

This page lists API changes that can break an integration that already works. Each entry says what changes,
when, and what you need to do. Additions that don't affect existing calls aren't listed.

## Attendance type `make_up` becomes `replacement` {#attendance-type-replacement}

**Announced:** 15 December 2026 · **In effect since:** 15 December 2026, 12:05 UTC.

The kind of booking on an attendance record, `type`, has a new value for a make-up session. `make_up` becomes
`replacement`, the word the API already uses for make-ups elsewhere: `replacement_for` on an attendance record, and
make-up credits. Both words mean the same make-up session; the API now uses only `replacement`.

**There was no transition period.** The API no longer returns `make_up`, and it doesn't accept it either.

| Where | Before | After |
|---|---|---|
| [`get_attendance`](/api/reference#tag/attendance/GET/attendance) query parameter `type` | `type=make_up` | `type=replacement`. `type=make_up` is refused with a [`422`](errors.md#validation). |
| `type` on each record of `get_attendance` (`AttendanceRecord`) | `"make_up"` | `"replacement"` |
| `type` on each attendee of [`get_attendance_view`](/api/reference#tag/attendance/GET/attendance/view) (`SessionAttendance`) | `"make_up"` | `"replacement"` |

Records stored before the change were converted too, so older records also come back as `replacement`.

The other values (`regular`, `free_event`, `additional_session`, `waitlist`, and `null` on older unclassified
records) don't change.

### What to do

- If you filter with `type=make_up`, send `type=replacement` instead. A pipe-separated list changes the same way,
  e.g. `type=regular|replacement`.
- If your code checks whether `type` equals `make_up`, check for `replacement` instead. If you store the value,
  convert your stored copies.
- If you only read `replacement_for` to spot make-ups, nothing changes for you.
