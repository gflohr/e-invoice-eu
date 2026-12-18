import Ajv2019, { type ValidateFunction } from 'ajv/dist/2019.js';
import type { ExpandObject } from 'xmlbuilder2/lib/interfaces';
import type { EInvoiceFormat } from '../format/format.e-invoice-format.interface';
import { FormatFactoryService } from '../format/format.factory.service';
import type { Logger } from '../logger.interface';
import { ValidationService } from '../validation';
import type { Invoice } from './invoice.interface';
import { invoiceSchema } from './invoice.schema';

/**
 * A container for a file used for an e-invoice.
 */
export type FileInfo = {
	/**
	 * The data of the file.
	 */
	buffer: Uint8Array;

	/**
	 * The filename.
	 */
	filename: string;

	/**
	 * The MIME type of the file.
	 */
	mimetype: string;

	/**
	 * An optional ID.
	 */
	id?: string;

	/**
	 * An optional description.
	 */
	description?: string;
};

/**
 * Invoice meta data. The values passed here will override the hard-coded
 * defaults.
 */
export type CustomInvoiceMetadata = {
	author?: string;
	creator?: string;
	keywords?: string[];
	producer?: string;
	subject?: string;
	title?: string;
};

/**
 * Invoice creation options.
 */
export type InvoiceServiceOptions = {
	/**
	 * The invoice format like `XRECHNUNG-UBL` or `Factur-X-Extended`.
	 */
	format: string;

	/**
	 * The spreadsheet data.
	 */
	spreadsheet?: FileInfo;

	/**
	 * A PDF version of the invoice.  For Factur-X, either `data` or `pdf`
	 * must be present.
	 */
	pdf?: FileInfo;

	/**
	 * A language identifier like "fr-ca".
	 */
	lang: string;

	/**
	 * An array of supplementary attachments.
	 */
	attachments?: FileInfo[];

	/**
	 * Set to invoice description if invoice should be embedded.
	 */
	embedPDF?: boolean;

	/**
	 * Path to LibreOffice executable.
	 */
	libreOfficePath?: string;

	/**
	 * Shut up warnings.
	 */
	noWarnings?: boolean;

	/**
	 * Callback function invoked before the XML is rendered. This
	 * allows fine-tuning the output XML, for example by adding currently
	 * unsupported CII elements. Another use case is applying fixes for open
	 * bugs.
	 *
	 * The `data` argument is a plain JavaScript object where all nodes
	 * are either an `Array` or another object, and all leaves are
	 * strings. The type `ExpandObject` is defined in `xmlbuilder2`.
	 *
	 * UBL example:
	 *
	 * ```typescript
	 * const defaultNotes = [
	 *	'We only use organic ingredients (no GMO)!',
	 *	'We work exclusively with regional suppliers.',
	 * ];
	 *
	 * invoiceServiceOptions.postProcessor = async (data: ExpandObject) => {
	 *	const document = data['Invoice'] ?? data['CreditNote'];
	 *	const notes = document['cbc:Note'];
	 *
	 *	if (notes) {
	 *		notes.push(...defaultNotes);
	 *	} else {
	 *		document['cbc:Note'] = [...defaultNotes];
	 *	}
	 * ```
	 *
	 * CII example:
	 *
	 * ```typescript
	 * const defaultNotes = [
	 *	'We only use organic ingredients (no GMO)!',
	 *	'We work exclusively with regional suppliers.',
	 * ];
	 *
	 * const postProcessor = async (data: ExpandObject) => {
	 * 	if (
	 * 		data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument']![
	 * 			'ram:IncludedNote'
	 * 		]
	 * 	) {
	 * 		if (
	 * 			!Array.isArray(
	 * 				data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument']![
	 * 					'ram:IncludedNote'
	 * 				],
	 * 			)
	 * 		) {
	 * 			data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument']![
	 * 				'ram:IncludedNote'
	 * 			] = [
	 * 				data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument']![
	 * 					'ram:IncludedNote'
	 * 				],
	 * 			];
	 * 		}
	 * 	} else {
	 * 		data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument']![
	 * 			'ram:IncludedNote'
	 * 		] = [];
	 * 	}
	 * 	const notes =
	 * 		data['rsm:CrossIndustryInvoice']['rsm:ExchangedDocument'][
	 * 			'ram:IncludedNote'
	 * 		];
	 * 	for (const note of defaultNotes) {
	 * 		notes.push({ 'ram:Content': note });
	 * 	}
	 * };
	 * ```
	 */
	postProcessor?: (data: ExpandObject) => Promise<void>;

	/**
	 * Only Factur-X/ZUGFeRD! And likely to vanish as soon, as the new XMP
	 * metadata API is implemented.
	 *
	 * Custom invoice metadata. Data specified here will override the
	 * hardcoded defaults.
	 *
	 * @experimental
	 */
	customMetadata?: CustomInvoiceMetadata;
};

/**
 * Compiled invoice validators, keyed by the normalised format name.
 *
 * Compiling the invoice schema is expensive and dominates the time needed
 * for generating an invoice. The patched schema only depends on the
 * format, and validation is synchronous, so the compiled validators can
 * safely be shared between calls and service instances.
 */
const validators = new Map<string, ValidateFunction<Invoice>>();

/**
 * Gets the cached validator for a format, compiling it on first use.
 *
 * @param format - The normalised format name.
 * @param formatter - The format service used for patching the schema.
 *
 * @returns The compiled validator.
 *
 * @internal
 */
function getValidator(
	format: string,
	formatter: EInvoiceFormat,
): ValidateFunction<Invoice> {
	let validator = validators.get(format);
	if (!validator) {
		const ajv = new Ajv2019({
			strict: true,
			allErrors: true,
			useDefaults: true,
		});

		const schema = structuredClone(invoiceSchema);
		formatter.patchSchema(schema);
		validator = ajv.compile(schema);
		validators.set(format, validator);
	}

	return validator;
}

/**
 * Render an e-invoice from either an {@link Invoice} object or a spreadsheet
 * and a {@link Mapping}.
 */
export class InvoiceService {
	private readonly formatFactoryService: FormatFactoryService;
	private readonly validationService: ValidationService;

	/**
	 * Creates a new instance of the service.
	 *
	 * @param logger - The logger instance used for logging messages, warnings and errors.
	 */
	constructor(private readonly logger: Logger) {
		this.formatFactoryService = new FormatFactoryService();
		this.validationService = new ValidationService(this.logger);
	}

	/**
	 * Generate an e-invoice. The input gets validated against the
	 * {@link invoiceSchema} JSON schema, to make sure that it properly
	 * fulfills the {@link Invoice} interface.
	 *
	 * If the specific format is an XML format (has the MIME type
	 * `"application/xml"`), it gets returned as a `string`. In case of a
	 * PDF format (MIME type `"application/pdf"`), a `Uint8Array` is returned.
	 *
	 * @param input the input data
	 * @param options modify various aspects of the invoice.
	 * @returns the rendered invoice
	 */
	async generate(
		input: Invoice,
		options: InvoiceServiceOptions,
	): Promise<string | Uint8Array> {
		const patched = structuredClone(input);
		if (
			input['ubl:Invoice'] &&
			input['ubl:Invoice']['cbc:Note'] &&
			typeof input['ubl:Invoice']['cbc:Note'] === 'string'
		) {
			patched['ubl:Invoice']['cbc:Note'] = [
				input['ubl:Invoice']['cbc:Note'],
			];
		}

		if (
			input['ubl:Invoice'] &&
			input['ubl:Invoice']['x-cii:SubjectCode'] &&
			typeof input['ubl:Invoice']['x-cii:SubjectCode'] === 'string'
		) {
			patched['ubl:Invoice']['x-cii:SubjectCode'] = [
				input['ubl:Invoice']['x-cii:SubjectCode'],
			];
		}

		const formatter = this.formatFactoryService.createFormatService(
			options.format,
			this.logger,
		);

		options.format = this.formatFactoryService.normalizeFormat(
			options.format,
		);

		const validator = getValidator(options.format, formatter);
		const invoice = this.validationService.validate(
			'invoice data',
			validator,
			patched,
		);

		formatter.patchInvoice(invoice);
		formatter.fillInvoiceDefaults(invoice);

		return formatter.generate(invoice, options);
	}
}
