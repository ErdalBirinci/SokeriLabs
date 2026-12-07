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
  "version": "1.0",
  "generator": { "tool": "sokerireport", "version": "1.4.0" },
  "exportedAt": "2026-12-07T09:30:00Z",
  "units": { "glucose": "mmol/L", "insulin": "U", "carbohydrate": "g", "ketones": "mmol/L" },
  "subject": { "type": "self", "timeZone": "Europe/Helsinki" },
  "readings": [ { "at": "2026-12-07T07:12:00Z", "mmol": 6.4, "source": "cgm", "trend": "flat" } ],
  "meals": [ { "at": "2026-12-06T17:40:00Z", "carbsG": 62, "bolusU": 5.5, "note": "pizza" } ],
  "doses": [ { "at": "2026-12-06T22:00:00Z", "units": 12, "kind": "basal" } ],
  "cycles": [ { "date": "2026-12-06", "phase": "luteal", "day": 21 } ],
  "notes": []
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

## Adoption

The format ships with a validator (`npm run check:format`) and an example
(`docs/format/example.sokeri.json`). A tool adopts it in three steps: read it, write it, keep the fields
it does not use. SokeriReport is the natural first exporter because it already imports every source;
SokeriCycle already emits a FHIR R4 bundle and can map to this envelope beside it.

## What this is not

Not a medical record format, not a FHIR replacement, and not a sync protocol. There is no merge
semantics beyond "concatenate and de-duplicate on `at` + value", no identifiers and no authorship.
