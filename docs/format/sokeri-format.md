# The `.sokeri.json` envelope

Every Sokeri tool stores what it needs in the browser and exports it as its own file. That means a meal
logged in SokeriPlate cannot be read by SokeriReport, and a CGM export is parsed by five separate
implementations. This is the smallest shared format that fixes both without adding a server.

## Principles

1. **No server, no account, no identifiers.** A file is the unit of transfer. Nothing in it points at a
   person, an account or a device.
2. **Parse once.** One reader, one set of edge cases (time zones, mmol/L vs mg/dL, ambiguous CSV
   headers) shared by every tool.
3. **Versioned and open.** `format` and `version` are required. A reader must reject a version it does
   not understand rather than guessing.
4. **Lossless where it matters.** A field a tool does not use is preserved on re-export, not dropped.

## Shape

```json
{
  "format": "sokeri",
  "version": "1.1",
  "generator": { "tool": "sokerireport", "version": "1.4.0" },
  "exportedAt": "2026-12-07T09:30:00Z",
  "units": { "glucose": "mmol/L", "insulin": "U", "carbohydrate": "g", "ketones": "mmol/L" },
  "subject": { "type": "self", "timeZone": "Europe/Helsinki" },
  "readings": [ { "at": "2026-12-07T07:12:00Z", "mmol": 6.4, "source": "cgm", "trend": "flat" } ],
  "meals": [ { "at": "2026-12-06T17:40:00Z", "carbsG": 62, "bolusU": 5.5, "note": "pizza" } ],
  "doses": [ { "at": "2026-12-06T22:00:00Z", "units": 12, "kind": "basal" } ],
  "cycles": [ { "date": "2026-12-06", "phase": "luteal", "day": 21 } ],
  "notes": [],
  "sites": []
}
```

## Rules a reader must enforce

- `format` must equal `sokeri`; `version` must be a version this reader supports (`1.x`).
- Every timestamp is ISO 8601 with an offset or `Z`. Local times are converted once, at import.
- Glucose is always `mmol` in the envelope, whatever the source used. mg/dL is divided by 18.0182 on
  import and multiplied back on export, never rounded twice.
- Insulin is always units; carbohydrate is always grams; ketones are always `mmol`.
- Arrays may be empty but must be present; unknown top-level keys are preserved on re-export.
- A record without `at` is invalid. A reading without a value is invalid.

## Site records (version 1.1)

Version 1.1 adds one optional top-level array, `sites`: the places a device or an injection sat on the
body, with the dates it was there. A 1.0 reader does not know the key; because unknown top-level keys
are preserved on re-export, it must carry `sites` through unchanged rather than drop it. A file that
contains `sites` must say version `1.1` or later.

```json
"sites": [
  {
    "id": "site-001",
    "device": "sensor",
    "zone": "abd-l-upper",
    "at": "2026-12-04T08:10:00Z",
    "end": "2026-12-14T08:10:00Z",
    "endedBecause": "completed",
    "brand": "Dexcom G7",
    "adhesive": "Skin Tac",
    "sample": false
  }
]
```

- `device` is `injection`, `infusion` or `sensor`. `at` is the time the site went on; `zone` is a
  non-empty string of at most 60 characters, the zone id SokeriMap uses or the label another tool gives
  the place.
- `end` and `endedBecause` go together. A record without `end` is still in place (an injection without
  `end` is a single point at `at`). One of `end` or `endedBecause` without the other is invalid, and
  `endedBecause` must be `completed`, `fell_off`, `failed`, `skin_reaction` or `other`.
- `id` is optional: it keeps an export and its re-import matched. When it is missing, a reader makes
  its own stable id from `at` and the record position. An id is 1 to 120 letters, digits, dots,
  underscores, colons or hyphens and is unique within the file.
- Optional fields: `brand`, `adhesive`, `skinPrep` (strings up to 160 characters), `needleMm` (a number
  above 0 and at most 20), `concerns` (any of `lump`, `redness`, `bruise`, `pain`, `itching`,
  `bleeding`, `leakage`), `notes` (a string up to 1000 characters) and `sample` (true when the record
  is fictional demo data).
- `subject.timeZone` may be `UTC` when every timestamp a tool writes is already UTC, as SokeriMap does.

## Adoption

The format ships with a validator (`npm run check:format`), an example
(`docs/format/example.sokeri.json`) and one working implementation. SokeriMap writes the envelope from
its settings: **Export for other Sokeri tools** downloads `sokerimap-<date>.sokeri.json`, and the
existing **Choose a JSON file** button reads a `.sokeri.json` file back through the same preview,
merge and replace dialog as its own backup. A tool adopts the format in three steps: read it, write
it, keep the fields it does not use. SokeriReport is the natural next exporter because it already
imports every source; SokeriCycle already emits a FHIR R4 bundle and can map to this envelope beside
it.

## What this is not

Not a medical record format, not a FHIR replacement, and not a sync protocol. There is no merge
semantics beyond "concatenate and de-duplicate on `at` + value", no identifiers and no authorship.
