import type { EInvoiceFormat } from './format.e-invoice-format.interface';
import { FormatUBLService } from './format-ubl.service';

export class FormatCIUSROUBLService
	extends FormatUBLService
	implements EInvoiceFormat
{
	get customizationID(): string {
		return 'urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1';
	}
}
