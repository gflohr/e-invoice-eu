import { readFileSync } from 'node:fs';
import { type ErrorObject, ValidationError } from 'ajv/dist/2019.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationService } from '../validation/validation.service';
import type { Invoice } from './invoice.interface';
import { InvoiceService } from './invoice.service';

describe('InvoiceService', () => {
	const logger = {
		log: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
	};
	let service: InvoiceService;

	beforeEach(async () => {
		service = new InvoiceService(logger);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	it('should validate input data and create an invoice', async () => {
		const validateSpy = vi
			.spyOn(ValidationService.prototype, 'validate')
			.mockReturnValue({ 'ubl:Invoice': {} });

		const input = {} as unknown as Invoice;
		const got = await service.generate(input, {
			lang: 'en-us',
			format: 'UBL',
			attachments: [],
		});

		expect(got).toMatchSnapshot();

		expect(validateSpy).toHaveBeenCalledTimes(1);
		expect(validateSpy).toHaveBeenCalledWith(
			'invoice data',
			expect.anything(),
			input,
		);

		validateSpy.mockRestore();
	});

	it('should fill in omitted mandatory fixed values', async () => {
		const input: Invoice = JSON.parse(
			readFileSync('../../contrib/data/default-invoice.json', 'utf8'),
		);
		const invoice = input['ubl:Invoice'];
		const line = invoice['cac:InvoiceLine'][0];
		line['cac:DocumentReference'] = {
			'cbc:ID': 'reference',
			'cbc:DocumentTypeCode': '130',
		};
		line['cac:Price']['cac:AllowanceCharge'] = {
			'cbc:Amount': '1',
			'cbc:Amount@currencyID': 'EUR',
			'cbc:ChargeIndicator': 'false',
		};
		const options = { format: 'UBL', lang: 'en-us' };
		const expected = await service.generate(input, options);

		delete invoice['cac:AccountingCustomerParty']['cac:Party'][
			'cac:PartyTaxScheme'
		]!['cac:TaxScheme'];
		delete line['cac:Item']['cac:ClassifiedTaxCategory']!['cac:TaxScheme']![
			'cbc:ID'
		];
		delete line['cac:DocumentReference']['cbc:DocumentTypeCode'];
		delete line['cac:Price']['cac:AllowanceCharge']['cbc:ChargeIndicator'];

		expect(await service.generate(input, options)).toBe(expected);
	});

	it('should reject invalid input data', async () => {
		const validateSpy = vi
			.spyOn(ValidationService.prototype, 'validate')
			.mockImplementationOnce(() => {
				// FIXME: Use more specific error here!
				throw new ValidationError([] as ErrorObject[]);
			});

		const input = {} as unknown as Invoice;

		await expect(
			service.generate(input, {
				lang: 'en-us',
				format: 'UBL',
				attachments: [],
			}),
		).rejects.toBeInstanceOf(ValidationError);

		expect(validateSpy).toHaveBeenCalledTimes(1);
		expect(validateSpy).toHaveBeenCalledWith(
			'invoice data',
			expect.anything(),
			input,
		);

		validateSpy.mockRestore();
	});

	it('should reuse the compiled validator for the same format', async () => {
		const validateSpy = vi
			.spyOn(ValidationService.prototype, 'validate')
			.mockReturnValue({ 'ubl:Invoice': {} });

		const input = {} as unknown as Invoice;
		const options = { lang: 'en-us', attachments: [] };

		await service.generate(input, { ...options, format: 'UBL' });
		await new InvoiceService(logger).generate(input, {
			...options,
			format: 'ubl',
		});
		await service.generate(input, { ...options, format: 'CII' });

		expect(validateSpy).toHaveBeenCalledTimes(3);
		const [ubl1, ubl2, cii] = validateSpy.mock.calls.map(call => call[1]);
		expect(ubl2).toBe(ubl1);
		expect(cii).not.toBe(ubl1);

		validateSpy.mockRestore();
	});

	describe('Regressions', () => {
		describe('#569 CII DueDateTypeCode (BT-8) never emitted from cac:InvoicePeriod/cbc:DescriptionCode', () => {
			const mockLogger = {
				log: vi.fn(),
				warn: vi.fn(),
				error: vi.fn(),
			};

			it('should auto-convert the date time code to UBL', async () => {
				const invoice: Invoice = {
					'ubl:Invoice': {
						'cac:InvoicePeriod': {
							'cbc:DescriptionCode': '72',
						},
					},
				} as Invoice;
				const invoiceService = new InvoiceService(mockLogger);
				vi.spyOn(
					ValidationService.prototype,
					'validate',
				).mockReturnValue(invoice);

				const xml = await invoiceService.generate(invoice, {
					format: 'UBL',
					lang: 'en',
				});
				expect(xml).toContain(
					'<cbc:DescriptionCode>432</cbc:DescriptionCode>',
				);
				expect(xml).toMatchSnapshot();
			});

			it('should auto-convert the date time code to CII', async () => {
				const invoice: Invoice = {
					'ubl:Invoice': {
						'cac:InvoicePeriod': {
							'cbc:DescriptionCode': '432',
						},
						'cac:TaxTotal': [
							{
								'cac:TaxSubtotal': [
									{
										'cac:TaxCategory': {
											'cbc:ID': 'S',
											'cbc:Percent': '20',
											'cac:TaxScheme': {
												'cbc:ID': 'VAT',
											},
										},
									},
								],
							},
						],
					},
				} as Invoice;
				const invoiceService = new InvoiceService(mockLogger);
				vi.spyOn(
					ValidationService.prototype,
					'validate',
				).mockReturnValue(invoice);

				const xml = await invoiceService.generate(invoice, {
					format: 'CII',
					lang: 'en',
				});
				expect(xml).toContain(
					'<ram:DueDateTypeCode>72</ram:DueDateTypeCode>',
				);
				expect(xml).toMatchSnapshot();
			});
		});
	});
});
