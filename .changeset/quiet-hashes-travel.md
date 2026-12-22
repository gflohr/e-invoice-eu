---
"@e-invoice-eu/core": patch
---

Fix creating Factur-X/ZUGFeRD PDFs when the library is imported as an ES module. The ESM bundle no longer uses `require`.
