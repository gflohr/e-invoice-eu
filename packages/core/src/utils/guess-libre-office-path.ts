import { accessSync, constants, statSync } from 'fs';
import * as os from 'os';
import * as path from 'path';

function findExecutable(command: string): string | null {
	const paths = process.env.PATH?.split(path.delimiter) || [];

	for (const dir of paths) {
		const fullPath = path.join(dir, command);
		try {
			if (
				statSync(fullPath).isFile() &&
				accessSync(fullPath, constants.X_OK) === undefined
			) {
				return fullPath;
			}
		} catch {
			// Ignore errors (e.g. the file does not exist or is inaccessible).
		}
	}

	return null;
}

/** Guess the path to the LibreOffice executable for the current platform. */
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
