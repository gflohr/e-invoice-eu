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

		describe('#706 BT-34 and BT-49 optional in EN 16931 UBL formats', () => {
			function createMinimalInvoice(): Invoice {
				return {
					'ubl:Invoice': {
						'cbc:ID': 'INV-706',
						'cbc:IssueDate': '2026-12-26',
						'cbc:InvoiceTypeCode': '380',
						'cbc:DocumentCurrencyCode': 'EUR',
						'cac:AccountingSupplierParty': {
							'cac:Party': {
								'cac:PostalAddress': {
									'cac:Country': {
										'cbc:IdentificationCode': 'DE',
									},
								},
								'cac:PartyLegalEntity': {
									'cbc:RegistrationName': 'Seller GmbH',
								},
							},
						},
						'cac:AccountingCustomerParty': {
							'cac:Party': {
								'cac:PostalAddress': {
									'cac:Country': {
										'cbc:IdentificationCode': 'RO',
									},
								},
								'cac:PartyLegalEntity': {
									'cbc:RegistrationName': 'Buyer SRL',
								},
							},
						},
						'cac:TaxTotal': [
							{
								'cbc:TaxAmount': '19.00',
								'cbc:TaxAmount@currencyID': 'EUR',
								'cac:TaxSubtotal': [
									{
										'cbc:TaxableAmount': '100.00',
										'cbc:TaxableAmount@currencyID': 'EUR',
										'cbc:TaxAmount': '19.00',
										'cbc:TaxAmount@currencyID': 'EUR',
										'cac:TaxCategory': {
											'cbc:ID': 'S',
											'cbc:Percent': '19',
											'cac:TaxScheme': {
												'cbc:ID': 'VAT',
											},
										},
									},
								],
							},
						],
						'cac:LegalMonetaryTotal': {
							'cbc:LineExtensionAmount': '100.00',
							'cbc:LineExtensionAmount@currencyID': 'EUR',
							'cbc:TaxExclusiveAmount': '100.00',
							'cbc:TaxExclusiveAmount@currencyID': 'EUR',
							'cbc:TaxInclusiveAmount': '119.00',
							'cbc:TaxInclusiveAmount@currencyID': 'EUR',
							'cbc:PayableAmount': '119.00',
							'cbc:PayableAmount@currencyID': 'EUR',
						},
						'cac:InvoiceLine': [
							{
								'cbc:ID': '1',
								'cbc:InvoicedQuantity': '1',
								'cbc:InvoicedQuantity@unitCode': 'C62',
								'cbc:LineExtensionAmount': '100.00',
								'cbc:LineExtensionAmount@currencyID': 'EUR',
								'cac:Item': {
									'cbc:Name': 'Consulting',
									'cac:ClassifiedTaxCategory': {
										'cbc:ID': 'S',
										'cbc:Percent': '19',
										'cac:TaxScheme': {
											'cbc:ID': 'VAT',
										},
									},
								},
								'cac:Price': {
									'cbc:PriceAmount': '100.00',
									'cbc:PriceAmount@currencyID': 'EUR',
								},
							},
						],
					},
				};
			}

			it('should accept UBL invoices without seller or buyer cbc:EndpointID', async () => {
				const xml = await service.generate(createMinimalInvoice(), {
					format: 'UBL',
					lang: 'en',
				});
				expect(xml).toContain(
					'<cbc:CustomizationID>urn:cen.eu:en16931:2017</cbc:CustomizationID>',
				);
				expect(xml).not.toContain('cbc:EndpointID');
			});

			it('should accept CIUS-RO-UBL invoices without seller or buyer cbc:EndpointID', async () => {
				const xml = await service.generate(createMinimalInvoice(), {
					format: 'CIUS-RO-UBL',
					lang: 'en',
				});
				expect(xml).toContain(
					'<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1</cbc:CustomizationID>',
				);
				expect(xml).not.toContain('cbc:EndpointID');
			});

			it('should accept UBL invoices with only one party providing cbc:EndpointID', async () => {
				const sellerOnly = createMinimalInvoice();
				sellerOnly['ubl:Invoice']['cac:AccountingSupplierParty'][
					'cac:Party'
				]['cbc:EndpointID'] = 'seller@example.com';
				sellerOnly['ubl:Invoice']['cac:AccountingSupplierParty'][
					'cac:Party'
				]['cbc:EndpointID@schemeID'] = 'EM';

				const sellerXml = await service.generate(sellerOnly, {
					format: 'UBL',
					lang: 'en',
				});
				expect(sellerXml).toContain(
					'<cbc:EndpointID schemeID="EM">seller@example.com</cbc:EndpointID>',
				);

				const buyerOnly = createMinimalInvoice();
				buyerOnly['ubl:Invoice']['cac:AccountingCustomerParty'][
					'cac:Party'
				]['cbc:EndpointID'] = 'buyer@example.com';
				buyerOnly['ubl:Invoice']['cac:AccountingCustomerParty'][
					'cac:Party'
				]['cbc:EndpointID@schemeID'] = 'EM';

				const buyerXml = await service.generate(buyerOnly, {
					format: 'UBL',
					lang: 'en',
				});
				expect(buyerXml).toContain(
					'<cbc:EndpointID schemeID="EM">buyer@example.com</cbc:EndpointID>',
				);
			});

			it('should still require cbc:EndpointID@schemeID when cbc:EndpointID is provided in UBL', async () => {
				const invoice = createMinimalInvoice();
				invoice['ubl:Invoice']['cac:AccountingSupplierParty'][
					'cac:Party'
				]['cbc:EndpointID'] = 'seller@example.com';

				await expect(
					service.generate(invoice, { format: 'UBL', lang: 'en' }),
				).rejects.toBeInstanceOf(ValidationError);
			});

			it('should still require both BT-34 and BT-49 for XRECHNUNG-UBL', async () => {
				await expect(
					service.generate(createMinimalInvoice(), {
						format: 'XRECHNUNG-UBL',
						lang: 'en',
					}),
				).rejects.toBeInstanceOf(ValidationError);

				const sellerOnly = createMinimalInvoice();
				sellerOnly['ubl:Invoice']['cac:AccountingSupplierParty'][
					'cac:Party'
				]['cbc:EndpointID'] = 'seller@example.com';
				sellerOnly['ubl:Invoice']['cac:AccountingSupplierParty'][
					'cac:Party'
				]['cbc:EndpointID@schemeID'] = 'EM';

				await expect(
					service.generate(sellerOnly, {
						format: 'XRECHNUNG-UBL',
						lang: 'en',
					}),
				).rejects.toBeInstanceOf(ValidationError);

				const withBoth = sellerOnly;
				withBoth['ubl:Invoice']['cac:AccountingCustomerParty'][
					'cac:Party'
				]['cbc:EndpointID'] = 'buyer@example.com';
				withBoth['ubl:Invoice']['cac:AccountingCustomerParty'][
					'cac:Party'
				]['cbc:EndpointID@schemeID'] = 'EM';

				const xml = await service.generate(withBoth, {
					format: 'XRECHNUNG-UBL',
					lang: 'en',
				});
				expect(xml).toContain(
					'<cbc:EndpointID schemeID="EM">seller@example.com</cbc:EndpointID>',
				);
				expect(xml).toContain(
					'<cbc:EndpointID schemeID="EM">buyer@example.com</cbc:EndpointID>',
				);
			});

			it('should continue to accept CII invoices without cbc:EndpointID', async () => {
				const xml = await service.generate(createMinimalInvoice(), {
					format: 'CII',
					lang: 'en',
				});
				expect(xml).toContain('<rsm:CrossIndustryInvoice');
			});
		});
	});
});
