import { beforeEach, describe, expect, it } from 'vitest';

import { invoiceSchema } from '../invoice/invoice.schema';
import { Logger } from '../logger.interface';
import { FormatCIUSROUBLService } from './format-cius-ro-ubl.service';

describe('CIUS-RO-UBL', () => {
	let service: FormatCIUSROUBLService;

	beforeEach(async () => {
		service = new FormatCIUSROUBLService({} as unknown as Logger);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	it('should have the customization id of CIUS-RO 1.0.1', () => {
		expect(service.customizationID).toBe(
			'urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1',
		);
	});

	it('should have a profile id', () => {
		expect(service.profileID).toBeDefined();
	});

	it('should have the syntax UBL', () => {
		expect(service.syntax).toBe('UBL');
	});

	it('should not require endpoint ids', () => {
		const schema = structuredClone(invoiceSchema);
		service.patchSchema(schema);

		const properties = schema.properties['ubl:Invoice'].properties;
		expect(
			properties['cac:AccountingSupplierParty'].properties['cac:Party']
				.required,
		).not.toContain('cbc:EndpointID');
		expect(
			properties['cac:AccountingCustomerParty'].properties['cac:Party']
				.required,
		).not.toContain('cbc:EndpointID');
	});
});
