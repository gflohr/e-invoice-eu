#! /usr/bin/env node

import type { JSONSchemaType } from 'ajv';
import * as fs from 'fs';
import * as yaml from 'js-yaml';

import type { Invoice } from '../src/invoice/invoice.interface.js';
import {
	mappingValuePattern,
	sectionReferencePattern,
} from '../src/mapping/mapping.regex.js';

if (process.argv.length !== 4) {
	console.error(`Usage: ${process.argv[1]} INVOICE_SCHEMA MAPPING_SCHEMA`);
	process.exit(1);
}

const invoiceSchemaFilename = process.argv[2];
const mappingSchemaFilename = process.argv[3];

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));

const invoiceSchemaYaml = fs.readFileSync(invoiceSchemaFilename, 'utf-8');
const invoiceSchema = yaml.load(invoiceSchemaYaml, {
	filename: invoiceSchemaFilename,
}) as JSONSchemaType<Invoice>;
transformSchema(invoiceSchema as JSONSchemaType<unknown>);

const mappingSchema = {
	$schema: 'https://json-schema.org/draft/2019-09/schema',
	$id: `https://www.cantanea.com/schemas/ubl-mapping-schema-v${pkg.version}`,
	type: 'object',
	title: 'Mapping',
	description: 'Maps invoice data to the cells in a spreadsheet.',
	properties: {
		meta: {
			type: 'object',
			additionalProperties: false,
			title: 'Mapping Meta Information',
			description: 'Auxiliary information for the mapping data.',
			properties: {
				sectionColumn: {
					type: 'object',
					additionalProperties: {
						type: 'string',
						pattern: '^[A-Z]+$',
					},
				},
				empty: {
					type: 'array',
					items: {
						type: 'string',
						minLength: 1,
					},
				},
			},
			required: ['sectionColumn'],
		},
		'ubl:Invoice': invoiceSchema.properties['ubl:Invoice'],
	},
	required: ['meta', 'ubl:Invoice'],
	$defs: {
		valueRef: {
			type: 'string',
			pattern: mappingValuePattern,
		},
		sectionRef: {
			type: 'string',
			pattern: sectionReferencePattern,
		},
	},
};

fs.writeFileSync(
	mappingSchemaFilename,
	JSON.stringify(mappingSchema, null, '\t'),
);

function transformSchema(schema: JSONSchemaType<unknown>): void {
	// Transform properties if they exist
	if (schema.properties) {
		for (let [key, value] of Object.entries(schema.properties)) {
			// Recursively transform nested schemas.
			const maybeMulti = value as Record<string, Array<{ type: string }>>;
			if (maybeMulti.anyOf?.[0].type === 'array') {
				// This is for top-level cbc:Note and x-cii:SubjectCode.  They
				// can be an array or single string, but for mappings, this
				// does not make sense, and we use only arrays.
				schema.properties[key] = value = maybeMulti.anyOf[0];
			}
			transformSchema(value as JSONSchemaType<unknown>);

			const valueObject = value as Record<string, unknown>;

			// Update type and references.
			if (valueObject.type === 'string' || valueObject.$ref) {
				const defaultValue = schema.properties[key].default;
				schema.properties[key] = { $ref: '#/$defs/valueRef' };
				if (typeof defaultValue !== 'undefined') {
					schema.properties[key].default = defaultValue;
				}
			} else if (valueObject.type === 'array') {
				// Convert array to object
				const newObject: Record<string, JSONSchemaType<object>> = {
					type: 'object',
					additionalProperties: false,
					properties: {},
				} as JSONSchemaType<object>;

				if (valueObject.items) {
					transformSchema(
						valueObject.items as JSONSchemaType<unknown>,
					);
					newObject.properties = {
						section: { $ref: '#/$defs/sectionRef' },
						...valueObject.items['properties'],
					};
					newObject.required =
						[] as unknown as JSONSchemaType<object>;
					if (valueObject.items['required']) {
						newObject.required.push(
							...valueObject.items['required'],
						);
					}
					if (valueObject.items['dependentRequired']) {
						newObject.dependentRequired =
							valueObject.items['dependentRequired'];
					}
					delete valueObject.items;
				}
				schema.properties[key] = newObject;
			}
		}
	}
}
