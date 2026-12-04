---
"@e-invoice-eu/core": patch
---

Cache the compiled invoice validators per format instead of compiling the
invoice JSON schema on every call of `InvoiceService.generate()`.
