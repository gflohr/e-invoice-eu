import * as fs from 'node:fs';
import * as path from 'node:path';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import resolve from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';
import nodePolyfills from 'rollup-plugin-polyfill-node';

const ignoredCircularDeps = [
	'@oozcitak/dom',
	'xmlbuilder2',
	'culori',
	'@cantoo/pdf-lib',
];

function createOnWarn() {
	return (warning, warn) => {
		// Upstream circular dependencies in third-party packages.
		if (
			warning.code === 'CIRCULAR_DEPENDENCY' &&
			warning.ids?.some(id =>
				ignoredCircularDeps.some(pkgName => id.includes(pkgName)),
			)
		) {
			return;
		}

		// Upstream __assign helper in html-entities ESM builds.
		if (
			warning.code === 'THIS_IS_UNDEFINED' &&
			warning.id?.includes('html-entities')
		) {
			return;
		}

		warn(warning);
	};
}

const pkg = JSON.parse(
	fs.readFileSync('./package.json', { encoding: 'utf-8' }),
);

const externalPackages = [
	...Object.keys(pkg.dependencies ?? {}),
	...Object.keys(pkg.peerDependencies ?? {}),
	'ajv',
	'child_process',
	'fs',
	'path',
	'tmp-promise',
	'url',
];

function isExternal(id) {
	const normalized = id.startsWith('node:') ? id.slice(5) : id;
	return externalPackages.some(
		dep => normalized === dep || normalized.startsWith(`${dep}/`),
	);
}

const tsconfigPath = path.resolve(import.meta.dirname, 'tsconfig.build.json');

export default [
	// UMD builds for the browser.
	{
		input: 'src/index.ts',
		onwarn: createOnWarn(),
		output: {
			name: 'eInvoiceEU',
			file: './dist/e-invoice-eu.min.js',
			format: 'umd',
			sourcemap: true,
		},
		plugins: [
			// Replace the import for the PDF creation.
			replace({
				values: {
					'../utils/render-spreadsheet': JSON.stringify(
						'../utils/render-spreadsheet.browser',
					),
				},
				delimiters: ["'", "'"],
				preventAssignment: true,
			}),
			json(),
			nodePolyfills({ sourceMap: true }),
			resolve({ preferBuiltins: true, browser: true }),
			commonjs(),
			typescript({
				exclude: 'src/**/*.spec.ts',
				outputToFilesystem: true,
				tsconfig: tsconfigPath,
			}),
			terser(),
		],
	},
	{
		input: 'src/index.ts',
		onwarn: createOnWarn(),
		output: {
			name: 'eInvoiceEU',
			file: './dist/e-invoice-eu.js',
			format: 'umd',
			sourcemap: true,
		},
		plugins: [
			// Replace the import for the PDF creation.
			replace({
				values: {
					'../utils/render-spreadsheet': JSON.stringify(
						'../utils/render-spreadsheet.browser',
					),
				},
				delimiters: ["'", "'"],
				preventAssignment: true,
			}),
			json(),
			nodePolyfills({ sourceMap: true }),
			resolve({ preferBuiltins: true, browser: true }),
			commonjs(),
			typescript({
				exclude: 'src/**/*.spec.ts',
				outputToFilesystem: true,
				tsconfig: tsconfigPath,
			}),
		],
	},
	{
		input: 'src/index.ts',
		external: isExternal,
		onwarn: createOnWarn(),
		plugins: [
			json(),
			typescript({
				exclude: 'src/**/*.spec.ts',
				outputToFilesystem: true,
				tsconfig: tsconfigPath,
			}),
		],
		output: [
			{ file: pkg.main, format: 'cjs', sourcemap: true },
			{ file: pkg.module, format: 'es', sourcemap: true },
		],
	},
];
