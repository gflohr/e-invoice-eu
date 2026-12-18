# Validators

It is strongly recommended that you validate the invoices that you issue to
make sure that your customers can process them.

This directory contains wrapper scripts for two popular offline validators,
[Mustang project](https://github.com/ZUGFeRD/mustangproject) and the validator
of the German [Koordinierungsstelle für IT-Standards -
KoSIT](https://www.xoev.de/).

## MustangProject

[Mustang project](https://github.com/ZUGFeRD/mustangproject) offers validation
of Factur-X/ZUGFeRD and XRECHNUNG documents. You need a Java Runtime
Environment for using it.

If you have Java installed, download the `Mustang-CLI-*VERSION*.jar` from their
[release page](https://github.com/ZUGFeRD/mustangproject/releases) and save
it as `Mustang-CLI.jar` in the directory `contrib/validators/factur-x`.

After that you can validate Factur-X/ZUGFeRD like this:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
node contrib/validators/factur-x/factur-x-validate.mjs INVOICE_DOCUMENT
[% END %]
<!--/qgoda-no-xgettext-->

In case of an error, you will get a detailed error report which is
unfortunately not very easy to understand.

You can pass PDF documents with embedded e-invoices and also bare XML files.
The validator also supports documents following the German XRechnung standard.
Check the [Mustang project homepage](https://www.mustangproject.org/) for
up-to-date information.

If you haven't installed the Java interpreter in your `$PATH`, you can set
the environment variable `$JAVA` to the location of the Java executable.
Likewise. you can point the environment variable `$MUSTANG_CLI_JAR` to the
location of the Mustangproject Jar file if it cannot be found at
`contrib/validators/factur-x/Mustang-CLI.jar`.

*Important:* The MustangProject validator can only validate one invoice at a
time. And because it takes a long time to start up, it is not suitable for
performant batch validation of multiple invoices. We therefore recomment to
use it with the e-invoice-eu sister project
[e-invoice-eu-validator](https://github.com/gflohr/e-invoice-eu-validator),
which provides an API wrapper around MustangProject so that the startup
penalty only occurs once.

## KoSIT Validator

The German [Koordinierungsstelle für IT-Standards -
KoSIT](https://www.xoev.de/) maintains a free and open source validator for
arbitrary e-invoice formats.

You need a Java Runtime Environment (version 11 or newer) and download at
least two pieces of software, the actual validator and a so-called
"validation scenario" with the schemas of the supported formats.

### Install Validator

Download the file `validator-*VERSION*-distribution.zip`. It contains a file
`validationtool-*VERSION*-standalone.jar`. Save it as `validationtool.jar`
in the directory `contrib/validators/kosit`.

Please try out that you can run the validator executable with this command:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
java -jar contrib/validators/kosit/validationtool.jar
[% END %]
<!--/qgoda-no-xgettext-->

It should display a help page with usage information.

### Install XRECHNUNG Scenario

A "scenario" for XRECHNUNG is available at https://github.com/itplr-kosit/validator-configuration-xrechnung/releases.

Download the file `validator-configuration-xrechnung_*VERSION*_*DATE*.zip`
and unpack it in the directory `contrib/validators/kosit/xrechnung-scenario`.
This should now work:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
ls contrib/validators/kosit/xrechnung-scenario/scenarios.xml
[% END %]
<!--/qgoda-no-xgettext-->

This scenario contains schemas for UBL, CII, and various versions of the
German XRECHNUNG format.

### Run the Validator

Now you can run the validator like this:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
node contrib/validators/kosit/validate.mjs invoice.pdf
[% END %]
<!--/qgoda-no-xgettext-->

You will see the result of the validation on the console. Additionally, a
file `*INVOICE_DOCUMENT*-report.xml` will be generated with a detailed
validation report and a visualization of the invoice. Despite the filename
extension `.xml`, the report is an HTML file and can be displayed in the
browser.

You can pass multiple files on the commandline if you want to validate
more than one document at once.

Alternatively, you can start the validator as a daemon:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
node contrib/validators/kosit/validate.mjs --daemon
[% END %]
<!--/qgoda-no-xgettext-->

The option `-D` is an alias for `--daemon`.

You can now open a web interface at http://localhost:8080/ and upload invoices
to be validated.

Alternatively, you can also use `curl` or `httpie`:

<!--qgoda-no-xgettext-->
[% FILTER $CodeGroup %]
[curl]
[% FILTER $Highlight "language-shell" %]
$ curl POST -d @./invoice.xml http://localhost:8080/
[% END %]

[httpie]
[% FILTER $Highlight "language-shell" %]
$ http POST -d @./invoice.xml http://localhost:8080/
[% END %]
[% END %]
<!--/qgoda-no-xgettext-->

For complete usage information of the validator, run this command:

<!--qgoda-no-xgettext-->
[% FILTER $Highlight "language-shell" %]
$ node contrib/validators/kosit/validate.mjs --help
[% END %]
<!--/qgoda-no-xgettext-->

Note that the wrapper script always passes the mandatory arguments `--scenarios`
and `--repository`.
