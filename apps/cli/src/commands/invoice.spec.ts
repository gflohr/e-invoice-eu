import { guessLibreOfficePath } from '@e-invoice-eu/core';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import yargs from 'yargs';

import { coerceOptions } from '../optspec';
import { Package } from '../package';
import { Invoice } from './invoice';

vi.mock('../optspec');
vi.mock('../package');

describe('Invoice Command', () => {
	let invoice: Invoice;

	beforeEach(() => {
		invoice = new Invoice();
		vi.clearAllMocks();
	});

	it('description() should return a valid description', () => {
		expect(invoice.description()).toBe(
			'Create an e-invoice from spreadsheet data or JSON.',
		);
	});

	it('aliases() should return an empty array', () => {
		expect(invoice.aliases()).toEqual([]);
	});

	it('build() should add expected options to yargs', () => {
		const mockArgv = yargs([]);
		const optionsSpy = vi.spyOn(mockArgv, 'options');

		invoice.build(mockArgv);

		expect(optionsSpy).toHaveBeenCalledWith({
			format: {
				group: 'Format selection',
				alias: ['f'],
				type: 'string',
				demandOption: true,
				describe:
					"invoice format (case-insensitive), try 'format --list' for a list of allowed values",
			},
			output: {
				group: 'Output file location',
				alias: ['o'],
				type: 'string',
				demandOption: false,
				describe:
					'write output to specified file instead of standard output',
			},
			invoice: {
				group: 'Input data',
				alias: ['i'],
				type: 'string',
				conflicts: ['mapping'],
				demandOption: false,
				describe:
					'JSON file with invoice data, mandatory for json data input',
			},
			spreadsheet: {
				group: 'Input data',
				alias: ['s'],
				type: 'string',
				demandOption: false,
				describe:
					'invoice spreadsheet data, mandatory for spreadsheet data input',
			},
			mapping: {
				group: 'Input data',
				alias: ['m'],
				type: 'string',
				conflicts: ['invoice'],
				demandOption: false,
				describe:
					'mapping file (YAML or JSON), mandatory for spreadsheet data input',
			},
			pdf: {
				group: 'Input data',
				alias: ['p'],
				type: 'string',
				demandOption: false,
				describe: 'PDF version of the invoice',
			},
			'pdf-id': {
				group: 'Input data',
				type: 'string',
				demandOption: false,
				describe:
					'ID of the embedded PDF, defaults to the document number',
			},
			'pdf-description': {
				group: 'Input data',
				type: 'string',
				demandOption: false,
				describe: 'optional description of the embedded PDF',
			},
			attachment: {
				group: 'Input data',
				alias: ['a'],
				type: 'string',
				multi: true,
				demandOption: false,
				describe: 'arbitrary number of attachments',
			},
			'attachment-id': {
				group: 'Input data',
				type: 'string',
				multi: true,
				demandOption: false,
				describe: 'optional ids of the attachments',
			},
			'attachment-description': {
				group: 'Input data',
				type: 'string',
				multi: true,
				demandOption: false,
				describe: 'optional descriptions of the attachments',
			},
			'attachment-mimetype': {
				group: 'Input data',
				type: 'string',
				alias: ['attachment-mime-type'],
				multi: true,
				demandOption: false,
				describe: 'optional MIME types of the attachments',
			},
			lang: {
				group: 'Invoice details',
				alias: ['l'],
				type: 'string',
				demandOption: false,
				default: 'en',
				describe: 'invoice language code',
			},
			'embed-pdf': {
				group: 'Invoice details',
				type: 'boolean',
				demandOption: false,
				describe: 'embed a PDF version of the invoice',
			},
			'libre-office': {
				group: 'External programs',
				alias: ['libreoffice'],
				type: 'string',
				demandOption: false,
				default: guessLibreOfficePath(),
				describe:
					'path to LibreOffice executable, mandatory if PDF creation is requested',
			},
		});
	});

	it('run() should return 1 if coerceOptions fails', async () => {
		(coerceOptions as Mock).mockReturnValue(false);

		const result = await invoice.run({} as yargs.Arguments);

		expect(result).toBe(1);
	});

	it('run() should call doRun and return 0 on success', async () => {
		(coerceOptions as Mock).mockReturnValue(true);
		const doRunSpy = vi
			.spyOn(
				invoice as unknown as { doRun: () => Promise<void> },
				'doRun',
			)
			.mockResolvedValue(undefined);

		const result = await invoice.run({} as yargs.Arguments);

		expect(doRunSpy).toHaveBeenCalled();
		expect(result).toBe(0);
	});

	it('run() should return 1 and log an error if doRun throws', async () => {
		(coerceOptions as Mock).mockReturnValue(true);
		const error = new Error('test error');
		vi.spyOn(invoice, 'doRun' as keyof Invoice).mockRejectedValue(error);

		const consoleErrorSpy = vi
			.spyOn(console, 'error')
			.mockImplementation(() => {});

		(Package.getName as Mock).mockReturnValue('e-invoice-eu-cli');

		const result = await invoice.run({} as yargs.Arguments);

		expect(consoleErrorSpy).toHaveBeenCalledWith(
			'e-invoice-eu-cli: Error: test error',
		);
		expect(result).toBe(1);

		consoleErrorSpy.mockRestore();
	});
});
