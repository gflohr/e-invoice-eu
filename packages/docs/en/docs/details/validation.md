---

title: Validation
name: validation
section: details
description: Validating an e-invoice ensures that it adheres to the European standard EN16931. A number of options exist for this task.
---

<!--qgoda-no-xgettext-->
[% USE q = Qgoda %]
[% USE Highlight %]
[% USE CodeGroup %]
<!--/qgoda-no-xgettext-->

When implementing an e-invoicing solution, it is almost guaranteed that the
first invoices that you produce are invalid. It is strongly recommended that
you use a validator to ensure that your invoices meet all requirements!
Even once that your solution is up an running it is a good idea to validate
all outgoing and also incoming invoices.

<qgoda-toc/>

## Syntax and Semantics

Electronic invoices must have a certain structure that is determined by the
syntax chosen, either [% q.lanchor(name='ubl') %] or
[% q.lanchor(name='cii') %]. The syntax specifies which elements must exist
and where they live inside the syntax tree.

[% title = 'Order of Invoice Fields' %]

<!--qgoda-no-xgettext-->
[% WRAPPER components/infobox.html type='info' title=title %]
<!--/qgoda-no-xgettext-->
The XML standards also specify the exact order of elements. Fortunately,
E-Invoice-EU automatically sorts its output so that you don't have to bother
about the order of your input data, no matter whether it comes from a
spreadsheet via a <a href="[% q.llink(name='mapping') %]">Mapping</a> or
directly from JSON in the <a
href="[% q.llink(name='internal-format') %]">internal invoice format</a>.
<!--qgoda-no-xgettext-->
[% END %]
<!--/qgoda-no-xgettext-->

The correct syntax is ensured by E-Invoice-EU. It validates the input data
against the respective [schema]([% q.llink(name='other-endpoints') %]#schemas)
which ensures that the input is syntactically correct.

The schema also contain the code lists so that you can be sure that wherever
applicable only allowed values are used. Likewise, number and date
formats are checked.

## Business Rules

But there are also semantic requirements called _business rules_. An example
for such a rule is that if the payable amount of the invoice is positive,
it must either include a due date or payment terms, see
[BR-CO-25](https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-25/).

In general, E-Invoice-EU does _not_ check these semantic requirements.

A lot of these rules come from the standard itself. Others rules are set up
by the member states in the form of _Core Invoice Usage Specifications (CIUS)_,
see the chapter [% q.lanchor(name='country-specific-extensions') %].

### Business Terms

When reading these rules, you will often see the abbreviation _BT_. BT stands
for _business term_ and is simply the identifier for a certain invoice field.
For example, the issue date of an invoice is business term number 2 or short
BT-2, see the documentation for
(`cbc:IssueDate`)[https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cbc-IssueDate/].

This documentation contains an almost complete list of business terms, see
[% q.lanchor(name='business-terms') %] with links to the [Peppol UBL invoice
documentation](https://docs.peppol.eu/poacc/billing/3.0/).

[% title = 'Why Reading Business Rules?' %]
<!--qgoda-no-xgettext-->
[% WRAPPER components/infobox.html type='info' title=title %]
<!--/qgoda-no-xgettext-->
Well, you will have no choice. E-invoice validation software quotes these
rules in their error messages. It is very hard to understand the error
messages without knowing what exactly the business terms mentioned in the
rule stand for.
<!--qgoda-no-xgettext-->
[% END %]
<!--/qgoda-no-xgettext-->

### Business Groups

The standard also uses the term business group or BG in short. Business groups
are simply groups of related business terms. BG-4 for example contains
information about the seller like electronic and postal addresses, tax
schemes, legal information and so on, see
[`cac:AccountingSupplierParty`](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-AccountingSupplierParty/).

This documentation contains an almost complete list of business groups, see
[% q.lanchor(name='business-groups') %] with links to the [Peppol UBL invoice
documentation](https://docs.peppol.eu/poacc/billing/3.0/).

## Why is No Validation Built In E-Invoice-EU?

Offering the option of automatic validation is a feature planned
for the future, see [GitHub issue #78](https://github.com/gflohr/e-invoice-eu/issues/78)
and [GitHub issue #681](https://github.com/gflohr/e-invoice-eu/issues/681).

## Validators

You can either upload e-invoices to an online validator or use self-hosted
software for validation purposes.

[% title = 'Missing Entry>' %]
<!--qgoda-no-xgettext-->
[% WRAPPER components/infobox.html type='info' title=title %]
<!--/qgoda-no-xgettext-->
The list of software and websites following is incomplete. If you want to
add an entry, please file an [issue](https://github.com/gflohr/e-invoice-eu/issues)!
<!--qgoda-no-xgettext-->
[% END %]
<!--/qgoda-no-xgettext-->

### Online Validators

Online validators are easy to use but you have to keep in mind that invoices
contain personal data and may also contain business or trade secrets. Please
check all legal requirements before you use them.

The following list is in alphabetical order.

| Name                                                                                      | Factur-X/ZUGFeRD     | UBL/CII | API                  | Remarks                                                                           |
| ----------------------------------------------------------------------------------------- | -------------------- | ------- | -------------------- | --------------------------------------------------------------------------------- |
| [Beleq](https://beleq.jianlanzhiwei.com/validator/?lang=en) | ✅ | ✅ | ✅ | based on [KoSIT](#kosit-validator) v1.6.3; extracts embedded XML from hybrid ZUGFeRD/Factur-X PDFs in RAM on Frankfurt servers, zero retention, no registration, bilingual per-rule error guides |
| [Ecosio](https://ecosio.com/en/peppol-and-xml-document-validator/)                        | ✅&nbsp;<sup>1</sup> | ✅      | ❌                   | based on [Practical Peppol](https://peppol.helger.com/public/locale-en_US/menuitem-validation-ws2)                          |
| [FNFE Service Validator](https://services.fnfe-mpe.org/)                                  | ✅                   | ✅      | ❌                   | Registration required                                                             |
| [Invowerk](https://invowerk.dev/en/tools/e-rechnung-pruefen)                              | ✅ | ✅ | ✅ | XRechnung checked with the KoSIT validator; web tool without an account, invoice not stored; API key from a free account (10 checks a day) |
| [LightningPDF Factur-X/ZUGFeRD](https://lightningpdf.dev/tools/zugferd-validator) | ✅ | ❌ | ❌ | Max 5 MB, files are validated in memory and not stored. |
| [LightningPDF PEPPOL](https://lightningpdf.dev/tools/peppol-validator) | ❌ | ✅ | ✅ | Max 5 MB, files are validated in memory and not stored. |
| [Liebreich Software](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) | ✅ | ✅ | ✅ | based on [KoSIT](#kosit-validator) v1.6.3 (XRechnung 3.0.2 & ZUGFeRD 2.3); German web UI without registration; processed in RAM in Germany, no file storage; also offline pre-check CLI and GitHub Action |
| [NormAPI](https://normapi.com/en/validator)                                               | ✅                   | ✅      | ✅                   | based on [KoSIT](#kosit-validator) validator                                      |
| [Peppol Validator](https://peppolvalidator.com/)                                          | ✅&nbsp;<sup>1</sup> | ✅      | ✅                   |                                                                                   |
| [portinvoice](https://www.portinvoice.com/)                                               | ✅                   | ✅      | ❌                   |                                                                                   |
| [Practical Peppol](https://peppol.helger.com/public/locale-en_US/menuitem-validation-ws2) | ✅&nbsp;<sup>1</sup> | ✅      | ✅&nbsp;<sup>2</sup> |                                                                                   |
| [RechnungCheck](https://checkxrechnung.com/en/) | ✅ | ✅ | ✅ | XRechnung checked with the KoSIT validator; web tool without an account, files not stored; keyless API, 50 checks a day per IP |
| [Valinvo](https://valinvo.bmk-hub.com/) | ✅ | ✅ | ✅ | official XSD and Schematron rules; no registration for the web validator; invoices processed in memory, not stored; also an MCP endpoint |
| [W System](https://wsystem.dev/)                                                          | ✅                   | ✅      | ✅                   | Paid service with free tier, API key required after 20 validations per day        |
| [xmloom](https://huckcity.github.io/xmloom/) | ✅ | ✅ | ✅ | runs in the browser via WebAssembly (invoice not uploaded); also offline CLI |
| [xmlvalid](https://xmlvalid.com/validate)                                                 | ✅                   | ✅      | ✅                   | runs in the browser, invoice not uploaded<sup>3</sup>; also CLI and GitHub Action |
| [XSDHub](https://xsdhub.com/)                                                             | ✅                   | ✅      | ✅                   | XML extracted from the PDF in the browser; per-rule explanation pages             |
| [UseAITools EU XRechnung 3.0 Checker](https://useaitools.me/tools/eu-xrechnung-einvoice-checker/) | ✅&nbsp;<sup>1</sup> | ✅      | ❌                   | runs in the browser, invoice XML not uploaded; partial validation (pre-check of XRechnung 3.0 / EN 16931 BT-24, ISO 7064 Mod 97-10 Leitweg-ID checksums, and DATEV CSV export — does not replace full EN 16931 or XRechnung KoSIT validation; free up to 3 XML files) |
| [ZUGFeRD Community](https://www.zugferd-community.net/en/login)                           | ✅                   | ✅      | ❌                   | Registration required                                                             |

<sup>1</sup> Invoice XML must be extracted for upload<br />
<sup>2</sup> SOAP (not REST)
<sup>3</sup> The optional PDF/A check, CLI, and GitHub Action send the PDF to xmlvalid’s server API.

### Offline Validators

By far the easiest way to validate e-invoices locally, without third-party
services is to use the [E-Invoice-EU command line
tool]([% q.llink(name='installation') %]) which has a command
[`validate`]([% q.llink(name='command-validate') %]). It can validate an
arbitrary number of invoice documents simultaneously. If you opt for that
solution, you can skip the rest of this page.

Other solutions are:

| Name | Language | Factur-X/ZUGFeRD | UBL/CII | Speed&nbsp;<sup>1</sup> | Remarks |
| ---- | -------- | ---------------- | ------- | ----- | ------- |
| [Conformo](https://github.com/arsalmurad/conformo) | JavaScript | ✅&nbsp;<sup>2</sup> | ✅ | 🚀 | Runs the EN 16931, XRechnung, and Peppol Schematron rules in plain JavaScript, in Node 20+ or in the browser, without Java. XSD validation runs in Node 20+ only. It reads the syntax (CII or UBL) and the profile from the document and lists which rule sets it ran, with their versions. For a Factur-X/ZUGFeRD PDF it validates the embedded XML. |
| [xmloom](https://github.com/Huckcity/xmloom) | Rust | ✅ |✅ | 🚀 | Available as a standalone CLI binary, Python wheel, and Node/WASM package.
| <span id="mustang-project"></span>[Mustang project](https://github.com/ZUGFeRD/mustangproject) | Java | ✅ |✅ | 🐌 | |
| [E-Invoice-EU-Validator](https://github.com/gflohr/e-invoice-eu-validator) | Java | ✅ |✅ | 🚲 | API wrapper around [MustangProject](#mustang-project) |
| [Practical Peppol validator](https://peppol.helger.com/public/locale-en_US/menuitem-validation-ws2) | Java | ✅&nbsp;<sup>3</sup> |✅ | 🚲 | Ask the author for setting the service up locally. |
| <span id="kosit-validator"></span>[KoSIT validator](https://github.com/itplr-kosit/validator)&nbsp;<sup>4</sup> | Java | ✅&nbsp;<sup>3</sup> |✅ | 🚲 | [KoSIT](https://www.xoev.de) is the German "Koordinierungsstelle für IT-Standards". |
| [xrechnung-cli](https://github.com/Liebreich-Software/xrechnung-cli) | JavaScript | ✅ | ✅ | 🚀 | Zero-dependency MIT offline pre-check CLI (partial validator for selected XRechnung 3.0.2 / ZUGFeRD 2.3 structural, math, and Leitweg-ID rules with SARIF 2.1.0 and JUnit XML output; use a full [KoSIT](#kosit-validator) or [MustangProject](#mustang-project) validator for full EN 16931 conformance). |

<sup>1</sup> The speed refers to the performance for batch validation of multiple invoices. Software that offers an API server can do that significantly faster.<br />
<sup>2</sup> For Minimum, Basic WL and Extended it checks the XSD only, not the Factur-X Schematron.<br />
<sup>3</sup> XML must be extracted from PDF.<br />
<sup>4</sup> Also requires the [validator configuration for e-invoices](https://github.com/itplr-kosit/validator-configuration-xrechnung).<br />
