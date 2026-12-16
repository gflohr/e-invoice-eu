---

title: Extensions
name: country-specific-extensions
section: e-invoice-formats
description: Member states may define their own extensions to the standard in the form of Core Invoice Usage Specifications (CIUS)
---

<!--qgoda-no-xgettext-->

[% USE q = Qgoda %]

<!--/qgoda-no-xgettext-->

You may expect from an e-invoice standard like EN16931 that it
standardizes e-invoices. Not quite! Each member state can define their own
extentions to the standard called Core Invoice Usage Specifications
(CIUS). Notable examples are the standard "XRechnung" in Germany or "OIUBL" in
Denmark, see the EU document [eInvoicing Country Factsheets for each Member State & other
countries](https://ec.europa.eu/digital-building-blocks/sites/display/DIGITAL/eInvoicing+Country+Factsheets+for+each+Member+State+and+other+countries)
for an overview.

## Which Extensions are Allowed?

Fortunately, countries cannot arbitrarily change the standard.

First of all, the allowed syntaxes are still only
[% q.lanchor(name='ubl') %] and [% q.lanchor(name='cii') %].

Changes to the semantics are also restricted. Countries can, for example, make
optional elements mandatory, restrict the number of occurrences of a
certain element, or disallow usage of certain codes. See
[CIUS and Extension - What is allowed](https://ec.europa.eu/digital-building-blocks/sites/display/DIGITAL/CIUS+and+Extension+-+What+is+allowed) for more information.

## Practial Aspects

Both [% q.lanchor(name='ubl') %] and [% q.lanchor(name='cii') %] require the
presence of a so-called [customization ID](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-CustomizationID/). The customization ID is an opaque string like this:

<!--qgoda-no-xgettext-->

```
urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0
```

<!--/qgoda-no-xgettext-->

It identifies a particular flavour of the e-invoice.

E-Invoice-EU facilitates this by defining aliases for certain formats. For
example the alias "XRechnung" for the German extension automatically sets
the customization id of the document to this:

<!--qgoda-no-xgettext-->

```
urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0
```

<!--/qgoda-no-xgettext-->

If you want to produce a flavour that is not directly supported by
E-Invoice-EU, you can simply select the base format (UBL or CII) and
also specify the customization ID yourself like any other field. Explicitly specified customization
IDs always override the built-in defaults.

Either way, it is your responsability to fulfill the semantic requirements of
every country-specific flavour. E-Invoice-EU only checks that the structure
of the invoice data adheres to the stipulations of the standard.

## Romania

In Romania, businesses established in Romania have to submit their invoices
to RO e-Factura, the national e-invoicing system of the tax authority ANAF,
with a few exceptions. This applies to invoices under public procurement
contracts and, when the place of supply is in Romania, to invoices to
businesses established or registered for VAT in Romania, to public
institutions, and, since 2025, to consumers. These invoices have to follow
the Romanian CIUS (RO_CIUS). Use the format `CIUS-RO-UBL` for them. It sets
the customization ID that ANAF expects, but only if the invoice data has no
`cbc:CustomizationID` of its own.

As with every CIUS, E-Invoice-EU does not check the Romanian business rules.
The most important ones are:

- The county of every Romanian address goes into `cbc:CountrySubentity` as an
  ISO 3166-2:RO code, for example `RO-CJ` for Cluj or `RO-B` for Bucharest
  (BR-RO-110, BR-RO-111, BR-RO-170, BR-RO-212).
- For addresses in Bucharest (`RO-B`), the city name (`cbc:CityName`) must be
  the sector, one of `SECTOR1` to `SECTOR6` (BR-RO-100, BR-RO-101, BR-RO-160,
  BR-RO-202).
- Seller and buyer need a street (`cbc:StreetName`) and a city (BR-RO-081,
  BR-RO-082, BR-RO-091, BR-RO-092). A delivery address needs a street, a city,
  and the county (BR-RO-180, BR-RO-201, BR-RO-211).
- The seller needs a VAT identifier, a tax registration identifier, or the
  VAT identifier of its tax representative (BR-RO-065), the buyer a VAT
  identifier or a legal registration identifier (BR-RO-120). For consumers,
  the legal registration identifier is the personal numeric code (CNP), or
  `0000000000000` if the consumer did not give it. ANAF also checks the check
  digit of Romanian tax identification numbers (CUI/CIF).
- If the invoice currency is not RON, the VAT accounting currency
  (`cbc:TaxCurrencyCode`) must be RON (BR-RO-030), and the total VAT amount
  must also be given in RON (BT-111).
- The invoice number must contain at least one digit (BR-RO-010), and only
  the invoice type codes 380, 381, 384, 389, and 751 are allowed (BR-RO-020).
- An invoice may have at most 20 notes, and many text fields are limited in
  length, for example item names to 100 characters and notes to 300
  characters.

The complete rules and the Schematron files are published on the
[technical information page of RO e-Factura](https://mfinante.gov.ro/ro/web/efactura/informatii-tehnice)
(in Romanian). ANAF also offers a free online validator, see
[% q.lanchor(name='validation') %].
