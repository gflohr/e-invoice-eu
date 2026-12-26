import { beforeEach, describe, expect, it } from 'vitest';

import { invoiceSchema } from '../invoice/invoice.schema';
import type { Logger } from '../logger.interface';
import { FormatXRECHNUNGUBLService } from './format-xrechnung-ubl.service';

describe('XRECHNUNG-UBL', () => {
	let service: FormatXRECHNUNGUBLService;

	beforeEach(async () => {
		service = new FormatXRECHNUNGUBLService({} as unknown as Logger);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	it('should have a customization id', () => {
		expect(service.customizationID).toBeDefined();
	});

	it('should have a profile id', () => {
		expect(service.profileID).toBeDefined();
	});

	it('should require cbc:EndpointID for seller and buyer without duplicating entries', () => {
		const schema = structuredClone(invoiceSchema);

		service.patchSchema(schema);
		service.patchSchema(schema);

		const supplierRequired =
			schema.properties['ubl:Invoice'].properties[
				'cac:AccountingSupplierParty'
			].properties['cac:Party'].required;
		const customerRequired =
			schema.properties['ubl:Invoice'].properties[
				'cac:AccountingCustomerParty'
			].properties['cac:Party'].required;

		expect(
			supplierRequired.filter(
				(prop: string) => prop === 'cbc:EndpointID',
			),
		).toHaveLength(1);
		expect(
			customerRequired.filter(
				(prop: string) => prop === 'cbc:EndpointID',
			),
		).toHaveLength(1);
	});
});
