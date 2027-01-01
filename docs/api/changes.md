---
title: API changes
description: Changes to the Zooza API that need action on your side, such as records that must belong to your company, required fields when creating a class, invoice data, and the attendance type make_up renamed to replacement.
sidebar_position: 8
---

# API changes

This page lists API changes that can break an integration that already works. Each entry says what changes,
when, and what you need to do.

The [changelog](/changelog) lists every change, additions too, and has feeds you can subscribe to. Its entries link here when
there is more to explain.

## Creating classes and changing sessions: records must be your company's {#records-of-your-company}

**Announced and in effect:** 31 December 2026.

These calls now refuse a record that doesn't belong to your company, with a `400`
[`RequestError`](errors.md#requesterror) and the code [`0065`](error-codes.md#0065):

| Call | What must belong to your company | If it doesn't |
|---|---|---|
| [`POST /v3/schedules`](/api/reference#tag/classes/POST/schedules) | The instructor, venue, room, pay rate and billing period | The error names the record, and no class is created |
| [`POST /v3/events`](/api/reference#tag/sessions/POST/events) | The programme, class, instructor, venue, room and pay rate of every session | The error names the record, and none of the sessions are created |
| [`PUT /v3/events/{ID}`](/api/reference#tag/sessions/PUT/events/{ID}) | The session | The session isn't changed |

An instructor, venue or room that your classes or sessions already use is accepted too.

[`PUT /v3/events`](/api/reference#tag/sessions/PUT/events) changes several sessions and still answers `200`. A session that
isn't your company's comes back with `updated: false`, and the others are changed as usual.

### What to do

- If you only send ids you read from the API for the same company, nothing changes for you.
- If you keep ids for several companies, check that you send each company its own.
- After `PUT /v3/events`, check `updated` on every result.

## Invoices: the contents of `invoice_data` are no longer documented {#invoice-data-free-form}

**Announced and in effect:** 31 December 2026.

`invoice_data` on an [invoice](/api/reference#tag/invoices/GET/customer_invoices/{ID}) is a record of what was sent to the
invoicing provider. Its fields depend on the provider and can change, so the reference no longer lists them. The API
still returns the same data.

### What to do

- Use the invoice's own fields, such as `invoice_no`, `currency` and the totals, instead of reading `invoice_data`.
- If you generate types from our API document, `invoice_data` is now an object without named fields.

## Bank transactions: `paired_automatically` is always a number {#paired-automatically-integer}

**Announced and in effect:** 31 December 2026.

`paired_automatically` on a [bank transaction](/api/reference#tag/bank-transactions/GET/inbound_payments) is now always
the number `1` or `0`, or `null`. It was documented as a string, and the API returned a mix of both.

### What to do

- If you compare it with `"1"` or `"0"`, compare it with `1` or `0` instead.
- If you generate types from our API document, its type changes from string to integer.

## Creating a class: a missing field is now a `422` {#create-class-required-fields}

**Announced and in effect:** 31 December 2026.

The reference now lists the fields [`POST /v3/schedules`](/api/reference#tag/classes/POST/schedules) requires: `course_id`,
`name`, `room_id`, `trainer_id`, `capacity`, `all_day` and `online_registration`. A request without one of them was
already refused, so no request that works today stops working. Only the answer changes:

| | Before | After |
|---|---|---|
| Status | `400` | [`422`](errors.md#validation) |
| Body | [`RequestError`](errors.md#requesterror), which didn't name the field | [`Error`](errors.md#error), with `required_missing` and the field's `path` |

### What to do

- If your code handles this `400`, handle the `422` too.
- If you generate types from our API document, these fields are now required in the request.

## Invoices: `key` and `email` removed from `invoice_data` {#invoice-data-key-email}

**Announced and in effect:** 31 December 2026.

`invoice_data` on an [invoice](/api/reference#tag/invoices/GET/customer_invoices/{ID}) no longer has `key` and `email`. They
were never meant to be part of an invoice. The client's own details haven't changed.

### What to do

- If you read `invoice_data.key` or `invoice_data.email`, stop. Nothing replaces them.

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
