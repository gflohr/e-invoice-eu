import { type JSONSchemaType } from 'ajv';
import { Invoice } from '../invoice/invoice.interface';
import { EInvoiceFormat } from './format.e-invoice-format.interface';
import { FormatUBLService } from './format-ubl.service';

export class FormatCIUSROUBLService
	extends FormatUBLService
	implements EInvoiceFormat
{
	get customizationID(): string {
		return 'urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1';
	}

	public patchSchema(_schema: JSONSchemaType<Invoice>) {
		// Unlike Peppol, the Romanian RO e-Factura system does not require
		// the electronic addresses of seller and buyer (BT-34 and BT-49).
	}
}
