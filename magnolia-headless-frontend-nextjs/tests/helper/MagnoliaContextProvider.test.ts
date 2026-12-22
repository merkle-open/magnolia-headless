import { testContainer as originalTestContainer } from '../TestDependencies.ts';
import { describe, expect, test } from 'vitest';
import { MagnoliaContextProvider } from '../../src/helper/MagnoliaContextProvider.ts';
import { HEADLESS_CONFIG_PROVIDER_TOKEN, Config, HeadlessConfigProviderI } from '../../src/config/ConfigProvider.ts';

function testContainer(multiTree: boolean) {
	const configProvider = originalTestContainer().resolve<HeadlessConfigProviderI>(HEADLESS_CONFIG_PROVIDER_TOKEN);
	const container = originalTestContainer().createChildContainer();
	container.register(HEADLESS_CONFIG_PROVIDER_TOKEN, {
		useValue: new (class implements HeadlessConfigProviderI {
			get(): Config {
				return {
					...configProvider.get(),
					multiTree: multiTree,
				};
			}
		})(),
	});
	return container;
}

describe('MagnoliaContextProvider', () => {
	test('getContext_singleTree', () => {
		const provider = testContainer(false).resolve<MagnoliaContextProvider>(MagnoliaContextProvider);
		const url = new URL('https://frontend-mock.com/de/somePage/someSubPage?someQuery=42&someOtherQuery=test');
		expect(provider.getMagnoliaContext(url)).toEqual({
			isMagnoliaEdit: false,
			isMagnolia: false,
			isMagnoliaPreview: false,
			domain: 'frontend-mock.com',
			currentLanguage: 'de',
			nodePath: '/somePage/someSubPage',
			search: '?someQuery=42&someOtherQuery=test&lang=de',
			searchParams: {
				someQuery: '42',
				someOtherQuery: 'test',
				lang: 'de',
			},
			url: url.toString(),
		});
	});

	test('getContext_multiTree', () => {
		const provider = testContainer(true).resolve<MagnoliaContextProvider>(MagnoliaContextProvider);
		const url = new URL('https://frontend-mock.com/de/somePage/someSubPage?someQuery=42&someOtherQuery=test');
		expect(provider.getMagnoliaContext(url)).toEqual({
			isMagnoliaEdit: false,
			isMagnolia: false,
			isMagnoliaPreview: false,
			domain: 'frontend-mock.com',
			currentLanguage: 'de',
			nodePath: '/de/somePage/someSubPage',
			search: '?someQuery=42&someOtherQuery=test&lang=de',
			searchParams: {
				someQuery: '42',
				someOtherQuery: 'test',
				lang: 'de',
			},
			url: url.toString(),
		});
	});

	test('getContext_magnoliaParams', () => {
		const provider = testContainer(false).resolve<MagnoliaContextProvider>(MagnoliaContextProvider);
		const url = new URL('https://frontend-mock.com/de/somePage?mgnlPreview=false&mgnlChannel=desktop&mgnlVersion=42');
		expect(provider.getMagnoliaContext(url)).toEqual({
			isMagnoliaEdit: true,
			isMagnolia: true,
			isMagnoliaPreview: false,
			domain: 'frontend-mock.com',
			currentLanguage: 'de',
			nodePath: '/somePage',
			search: '?mgnlPreview=false&mgnlChannel=desktop&mgnlVersion=42&variants=all&version=42&lang=de',
			searchParams: {
				version: '42',
				mgnlPreview: 'false',
				mgnlChannel: 'desktop',
				mgnlVersion: '42',
				variants: 'all',
				lang: 'de',
			},
			url: url.toString(),
			version: '42',
		});
	});

	test.each(['/sdf/somePage', '/dee', '/d', '/ek', '/ek/somePage'])('getContext_validLanguage(%s)', (path) => {
		const provider = testContainer(false).resolve<MagnoliaContextProvider>(MagnoliaContextProvider);
		expect(() => provider.getMagnoliaContext(new URL(`https://frontend-mock.com${path}`))).toThrow(new Error(`Failed to get language from url ${path}`));
	});

	test.each([
		{ path: '/de', expected: 'de' },
		{ path: '/fr', expected: 'fr' },
		{ path: '/it', expected: 'it' },
		{ path: '/en', expected: 'en' },
		{ path: '/de/somePage', expected: 'de' },
		{ path: '/de/somePage/someSubPage', expected: 'de' },
	])('getContext_validLanguage($path)', ({ path, expected }) => {
		const provider = testContainer(false).resolve<MagnoliaContextProvider>(MagnoliaContextProvider);
		expect(provider.getMagnoliaContext(new URL(`https://frontend-mock.com${path}`)).currentLanguage).toEqual(expected);
	});
});
