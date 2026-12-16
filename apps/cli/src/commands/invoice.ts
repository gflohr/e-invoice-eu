import {
	type Invoice as CoreInvoice,
	InvoiceService,
	type InvoiceServiceOptions,
	type Mapping,
	MappingService,
} from '@e-invoice-eu/core';
import { Textdomain } from '@esgettext/runtime';
import type { ErrorObject } from 'ajv';
import { accessSync, statSync } from 'fs';
import * as fs from 'fs/promises';
import * as yaml from 'js-yaml';
import { lookup } from 'mime-types';
import * as os from 'os';
import * as path from 'path';
import type { Arguments, Argv, InferredOptionTypes } from 'yargs';

import type { Command } from '../command';
import { coerceOptions, type OptSpec } from '../optspec';
import { Package } from '../package';
import { safeStdoutBufferWrite, safeStdoutWrite } from '../safe-stdout-write';

const gtx = Textdomain.getInstance('e-invoice-eu-cli');

function findExecutable(command: string): string | null {
	const paths = process.env.PATH?.split(path.delimiter) || [];

	for (const dir of paths) {
		const fullPath = path.join(dir, command);
		try {
			if (
				statSync(fullPath).isFile() &&
				accessSync(fullPath, fs.constants.X_OK) === undefined
			) {
				return fullPath;
			}
		} catch {
			// Ignore errors (e.g., file doesn't exist or no access)
		}
	}

	return null;
}

export function guessLibreOfficePath(): string {
	const platform = os.platform();

	if (platform === 'win32') {
		return 'C:\\Program Files\\LibreOffice\\program\\soffice.exe';
	} else if (platform === 'darwin') {
		return '/Applications/LibreOffice.app/Contents/MacOS/soffice';
	} else {
		return (
			findExecutable('libreoffice') ??
			findExecutable('soffice') ??
			'libreoffice'
		);
	}
}

const options: {
	format: OptSpec;
	output: OptSpec;
	invoice: OptSpec;
	mapping: OptSpec;
	spreadsheet: OptSpec;
	lang: OptSpec;
	pdf: OptSpec;
	'pdf-id': OptSpec;
	'pdf-description': OptSpec;
	attachment: OptSpec;
	'attachment-id': OptSpec;
	'attachment-description': OptSpec;
	'attachment-mimetype': OptSpec;
	'embed-pdf': OptSpec;
	'libre-office': OptSpec;
} = {
	format: {
		group: gtx._('Format selection'),
		alias: ['f'],
		type: 'string',
		demandOption: true,
		describe: gtx._(
			"invoice format (case-insensitive), try 'format --list' for a list of allowed values",
		),
	},
	output: {
		group: gtx._('Output file location'),
		alias: ['o'],
		type: 'string',
		demandOption: false,
		describe: gtx._(
			'write output to specified file instead of standard output',
		),
	},
	invoice: {
		group: gtx._('Input data'),
		alias: ['i'],
		type: 'string',
		conflicts: ['mapping'],
		demandOption: false,
		describe: gtx._(
			'JSON file with invoice data, mandatory for json data input',
		),
	},
	spreadsheet: {
		group: gtx._('Input data'),
		alias: ['s'],
		type: 'string',
		demandOption: false,
		describe: gtx._(
			'invoice spreadsheet data, mandatory for spreadsheet data input',
		),
	},
	mapping: {
		group: gtx._('Input data'),
		alias: ['m'],
		type: 'string',
		conflicts: ['invoice'],
		demandOption: false,
		describe: gtx._(
			'mapping file (YAML or JSON), mandatory for spreadsheet data input',
		),
	},
	pdf: {
		group: gtx._('Input data'),
		alias: ['p'],
		type: 'string',
		demandOption: false,
		describe: gtx._('PDF version of the invoice'),
	},
	'pdf-id': {
		group: gtx._('Input data'),
		type: 'string',
		demandOption: false,
		describe: gtx._(
			'ID of the embedded PDF, defaults to the document number',
		),
	},
	'pdf-description': {
		group: gtx._('Input data'),
		type: 'string',
		demandOption: false,
		describe: gtx._('optional description of the embedded PDF'),
	},
	attachment: {
		group: gtx._('Input data'),
		alias: ['a'],
		type: 'string',
		multi: true,
		demandOption: false,
		describe: gtx._('arbitrary number of attachments'),
	},
	'attachment-id': {
		group: gtx._('Input data'),
		type: 'string',
		multi: true,
		demandOption: false,
		describe: gtx._('optional ids of the attachments'),
	},
	'attachment-description': {
		group: gtx._('Input data'),
		type: 'string',
		multi: true,
		demandOption: false,
		describe: gtx._('optional descriptions of the attachments'),
	},
	'attachment-mimetype': {
		group: gtx._('Input data'),
		alias: ['attachment-mime-type'],
		type: 'string',
		multi: true,
		demandOption: false,
		describe: gtx._('optional MIME types of the attachments'),
	},
	lang: {
		group: gtx._('Invoice details'),
		alias: ['l'],
		type: 'string',
		demandOption: false,
		default: 'en',
		describe: gtx._('invoice language code'),
	},
	'embed-pdf': {
		group: gtx._('Invoice details'),
		type: 'boolean',
		demandOption: false,
		describe: gtx._('embed a PDF version of the invoice'),
	},
	'libre-office': {
		group: gtx._('External programs'),
		alias: ['libreoffice'],
		type: 'string',
		demandOption: false,
		default: guessLibreOfficePath(),
		describe: gtx._(
			'path to LibreOffice executable, mandatory if PDF creation is requested',
		),
	},
};

export type ConfigOptions = InferredOptionTypes<typeof options>;

export class Invoice implements Command {
	description(): string {
		return gtx._('Create an e-invoice from spreadsheet data or JSON.');
	}

	aliases(): Array<string> {
		return [];
	}

	build(argv: Argv): Argv<object> {
		return argv.options(options);
	}

	private async addPdf(
		options: InvoiceServiceOptions,
		configOptions: ConfigOptions,
	) {
		if (configOptions.pdf) {
			options.pdf = {
				buffer: await fs.readFile(configOptions.pdf as string),
				filename: path.basename(configOptions.pdf as string),
				mimetype: 'application/pdf',
				id: configOptions['pdf-id'] as string,
				description: configOptions['pdf-id'] as string,
			};

			options.embedPDF = !!configOptions['embed-pdf'];
		}
	}

	private checkConfigOptions(configOptions: ConfigOptions) {
		if (
			typeof configOptions.invoice === 'undefined' &&
			typeof configOptions.mapping === 'undefined'
		) {
			throw new Error(
				gtx._(
					"One of the options '--invoice' or '--mapping' is mandatory.",
				),
			);
		} else if (
			typeof configOptions.mapping !== 'undefined' &&
			typeof configOptions.spreadsheet === 'undefined'
		) {
			throw new Error(gtx._('No invoice spreadsheet specified.'));
		}
	}

	private async addAttachments(
		options: InvoiceServiceOptions,
		configOptions: ConfigOptions,
	) {
		if (!configOptions.attachment) return;

		const attachments = configOptions.attachment as string[];
		for (let i = 0; i < attachments.length; ++i) {
			const filename = attachments[i];
			const basename = path.basename(filename);
			const mimetype =
				configOptions['attachment-mimetype']?.[i] ?? lookup(basename);

			if (!mimetype) {
				throw new Error(
					gtx._x(
						"cannot guess MIME type of attachment '{filename}'!",
						{
							filename,
						},
					),
				);
			}

			options.attachments ??= [];
			options.attachments.push({
				buffer: await fs.readFile(filename),
				filename: basename,
				mimetype,
				id: configOptions['attachment-id']?.[i],
				description: configOptions['attachment-description']?.[i],
			});
		}
	}

	private async createInvoice(
		options: InvoiceServiceOptions,
		configOptions: ConfigOptions,
	): Promise<string | Uint8Array> {
		let invoiceData: CoreInvoice;

		const format = configOptions.format as string;

		if (typeof configOptions.spreadsheet !== 'undefined') {
			options.spreadsheet = {
				filename: configOptions.spreadsheet as string,
				buffer: await fs.readFile(configOptions.spreadsheet as string),
				mimetype: lookup[configOptions.spreadsheet as string],
			};
		}

		if (typeof configOptions.invoice !== 'undefined') {
			const filename = configOptions.invoice as string;

			const json = await fs.readFile(filename, 'utf-8');
			try {
				invoiceData = JSON.parse(json) as CoreInvoice;
			} catch (e) {
				if (e instanceof Error) {
					throw new Error(`${filename}: ${e.message}`);
				} else {
					throw new Error(`${filename}: unknown error: ${e}`);
				}
			}
		} else if (typeof configOptions.mapping !== 'undefined') {
			if (typeof configOptions.spreadsheet == 'undefined') {
				throw new Error(
					gtx._(
						"The option '--spreadsheet' is mandatory if a mapping is specified!",
					),
				);
			}

			const mappingYaml = await fs.readFile(
				configOptions.mapping as string,
				'utf-8',
			);

			const mapping = yaml.load(mappingYaml) as Mapping;

			const mappingService = new MappingService(console);
			invoiceData = mappingService.transform(
				options.spreadsheet!.buffer,
				format.toLowerCase(),
				mapping,
			);
		} else {
			throw new Error(
				gtx._("You must either specify '--data' or '--invoice'!"),
			);
		}

		options.libreOfficePath = configOptions['libre-office'] as string;

		const invoiceService = new InvoiceService(console);

		return await invoiceService.generate(invoiceData, options);
	}

	private async doRun(configOptions: ConfigOptions) {
		const options: InvoiceServiceOptions = {
			format: configOptions.format as string,
			lang: configOptions.lang as string,
			attachments: [],
		};

		this.checkConfigOptions(configOptions);
		await this.addPdf(options, configOptions);
		await this.addAttachments(options, configOptions);

		const document = await this.createInvoice(options, configOptions);
		if (typeof document === 'string') {
			if (typeof configOptions.output === 'undefined') {
				safeStdoutWrite(document);
			} else {
				await fs.writeFile(
					configOptions.output as string,
					document,
					'utf-8',
				);
			}
		} else {
			if (typeof configOptions.output === 'undefined') {
				safeStdoutBufferWrite(document);
			} else {
				await fs.writeFile(configOptions.output as string, document);
			}
		}
	}

	public async run(argv: Arguments): Promise<number> {
		const configOptions = argv as unknown as ConfigOptions;

		if (!coerceOptions(argv, options)) {
			return 1;
		}

		try {
			await this.doRun(configOptions);
			return 0;
		} catch (e) {
			if (
				typeof e === 'object' &&
				e !== null &&
				'errors' in e &&
				Array.isArray((e as { errors?: unknown }).errors)
			) {
				const errors = (e as { errors: ErrorObject[] }).errors;

				console.error(
					gtx._x('{programName}: fatal error:', {
						programName: Package.getName(),
					}),
					errors,
				);
			} else if (e instanceof Error) {
				console.error(
					gtx._x('{programName}: Error: {error}', {
						programName: Package.getName(),
						error: e.message,
					}),
				);
			} else {
				console.error(
					gtx._x('{programName}: Error: {error}', {
						programName: Package.getName(),
						error: String(e),
					}),
				);
			}

			return 1;
		}
	}
}
