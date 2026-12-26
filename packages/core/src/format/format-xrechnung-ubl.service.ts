import type { JSONSchemaType } from 'ajv';
import type { Invoice } from '../invoice/invoice.interface';
import type { EInvoiceFormat } from './format.e-invoice-format.interface';
import { FormatUBLService } from './format-ubl.service';

export class FormatXRECHNUNGUBLService
	extends FormatUBLService
	implements EInvoiceFormat
{
	get customizationID(): string {
		return 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0';
	}

	public patchSchema(schema: JSONSchemaType<Invoice>) {
		super.patchSchema(schema);

		/* BT-34 and BT-49 are mandatory in XRechnung 3.0 (PEPPOL-EN16931-R020, R010). */
		const customerRequired =
			schema.properties['ubl:Invoice'].properties[
				'cac:AccountingCustomerParty'
			].properties['cac:Party'].required;
		if (!customerRequired.includes('cbc:EndpointID')) {
			customerRequired.push('cbc:EndpointID');
		}

		const supplierRequired =
			schema.properties['ubl:Invoice'].properties[
				'cac:AccountingSupplierParty'
			].properties['cac:Party'].required;
		if (!supplierRequired.includes('cbc:EndpointID')) {
			supplierRequired.push('cbc:EndpointID');
		}
	}
}
