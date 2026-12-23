import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppConfigService } from './app-config.service';

vi.mock('@e-invoice-eu/core', () => ({
	guessLibreOfficePath: () => '/guessed/soffice',
}));

describe('AppConfigService', () => {
	let service: AppConfigService;

	beforeEach(async () => {
		// Mock environment variables
		const mockEnv = {
			PORT: '4000',
			LIBRE_OFFICE: '/usr/bin/libreoffice',
			MAX_ATTACHMENTS: '10',
			MAX_SIZE_MB: '20',
		};

		// Load configuration
		const config = AppConfigService.loadConfig(mockEnv);

		// Create the testing module
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				{
					provide: AppConfigService,
					useValue: new AppConfigService(config), // Inject mock config
				},
			],
		}).compile();

		service = module.get<AppConfigService>(AppConfigService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	it('should return the correct server port', () => {
		const port = service.get('server').port;
		expect(port).toBe(4000);
	});

	it('should return the correct programs configuration', () => {
		const programs = service.get('programs');
		expect(programs).toEqual({
			libreOffice: '/usr/bin/libreoffice',
		});
	});

	it('should guess the LibreOffice path when it is not configured', () => {
		expect(AppConfigService.loadConfig({}).programs.libreOffice).toBe(
			'/guessed/soffice',
		);
	});

	it('should honour both LibreOffice environment variables in order', () => {
		expect(
			AppConfigService.loadConfig({ LIBREOFFICE: '/alias/soffice' })
				.programs.libreOffice,
		).toBe('/alias/soffice');
		expect(
			AppConfigService.loadConfig({
				LIBRE_OFFICE: '/configured/soffice',
				LIBREOFFICE: '/alias/soffice',
			}).programs.libreOffice,
		).toBe('/configured/soffice');
	});

	it('should return the correct uploads configuration', () => {
		const uploads = service.get('uploads');
		expect(uploads).toEqual({
			maxAttachments: 10,
			maxSizeMb: 20 * 1024 * 1024, // Converted to bytes
		});
	});
});
