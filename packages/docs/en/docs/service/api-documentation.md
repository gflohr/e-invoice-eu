---

title: API Documentation
name: api-documentation
section: service
description: The OpenAPI (Swagger) documentation is built into the server.
styles:

- /site/css/modal-image-popup.css
  scripts:
- /site/js/modal-image-popup.js

---

<!--qgoda-no-xgettext-->

[% USE q = Qgoda %]
[% USE Srcset %]

<!--/qgoda-no-xgettext-->

The service uses the [OpenAPI](https://www.openapis.org/) specification to
document its API.

After [starting the service]([% q.llink(name='deployment') %]), the API
documentation is available at http://localhost:8080/api. Hostname, scheme,
and port have to be changed accordingly, depending where you have deployed
the service.

It is also possible to try out the individual endpoints in the browser.

[% FILTER $Srcset alt="API documentation for /api/format/list" %]/images/service/api-documentation/openapi-format-docs.webp[% END %]

## Using the API with Postman

You can also send requests to the service with [Postman](https://www.postman.com/).
The following examples assume that the service is running on
`http://localhost:3000` and that you have downloaded the sample files from
the repository.

### List the Supported Formats

1. Create a new HTTP request in Postman.
2. Select the `GET` method and enter `http://localhost:3000/api/format/list`.
3. Click **Send**. The response should have status `200 OK` and contain a
   JSON list of supported invoice formats.

### Create an Invoice from a Spreadsheet

1. Create a new HTTP request and select the `POST` method.
2. Enter `http://localhost:3000/api/invoice/create/UBL` as the request URL.
3. In the **Body** tab, select **form-data**.
4. Add the following keys, changing the type from **Text** to **File** for
   each key. Select the corresponding file from the repository as its value.

   | Key           | File                                      |
   | ------------- | ----------------------------------------- |
   | `spreadsheet` | `contrib/templates/default-invoice.ods`   |
   | `mapping`     | `contrib/mappings/default-invoice.yaml`   |

5. Leave the Content-Type header to Postman so that it generates the
   `multipart/form-data` header with the correct boundary.
6. Click **Send**. The response should have status `201 Created` and contain
   the UBL invoice as XML. You can save the response body as an XML file.

To create an invoice directly from JSON, use the same URL and body type but
replace both form-data keys with a single key named `invoice`, of type
**File**, and select `contrib/data/default-invoice.json`.

See [% q.lanchor(name='creating-invoices') %] for the other request parameters
and how to generate Factur-X/ZUGFeRD invoices.
