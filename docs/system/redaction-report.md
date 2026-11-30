# Redaction report

Generated 2026-11-30 by `scripts/redact_data.js`. Counts only; this file holds no personal data.

## Institutions

| Group | Records | Treatment |
|---|---|---|
| Public premises | 1304 | Street address and full postcode kept |
| Treated cautiously | 1216 | No street address; first half of postcode only |
| Not used by any lecture | 938 | Left out |

Institution records: 3458 before, 2520 after.

## What was removed or changed

Each record appears in more than one file (a chunk file and a combined file), so these totals count each change roughly twice.

| Change | Count |
|---|---|
| email addresses replaced in text | 1384 |
| instance additional_info removed | 18572 |
| instance members_info removed | 5522 |
| instance ticket_info removed | 24106 |
| institution street addresses removed | 2430 |
| institution telephone numbers removed | 3114 |
| phone numbers replaced in text | 1226 |
| postcodes shortened or removed | 8570 |
| text scrubbed: body (fields changed) | 1400 |
| text scrubbed: keywords (fields changed) | 2 |
| text scrubbed: lastname (fields changed) | 2 |
| text scrubbed: name (fields changed) | 4 |
| text scrubbed: synopsis (fields changed) | 60 |
| text scrubbed: ticket_cost (fields changed) | 6 |
| website fields emptied (held an email address or phone number) | 52 |

## Checks

- Files whose record count changed unexpectedly: 0
- Removed fields still present anywhere: none
- Institution index entries dropped with their records: 789
- Strings that still look like an email address or phone number: 0
