import { testContainer } from '../TestDependencies.ts';
import { describe, expect, test } from 'vitest';
import { BrowserLanguageProvider } from '../../src/helper/BrowserLanguageProvider.ts';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest } from 'next/server';

const provider = testContainer().resolve<BrowserLanguageProvider>(BrowserLanguageProvider);

describe('BrowserLanguageProvider', () => {
	test.each([
		{ header: 'de-DE,de;q=0.9', expected: 'de' },
		{ header: 'it-IT,it;q=0.9', expected: 'it' },
		{ header: 'fr-FR,fr;q=0.9', expected: 'fr' },
		{ header: 'en-US,en;q=0.9', expected: 'en' },
		{ header: 'de-CH,de;q=0.9,fr-CH,fr;q=0.8,it-CH,it;q=0.7,en;q=0.6', expected: 'de' },
		{ header: undefined, expected: 'de' },
		{ header: 'ek-EK,ek;q=0.9', expected: 'de' },
	])(`getBrowserLanguage($header)`, ({ header, expected }) => {
		const request = new NextRequest('https://frontend-mock.com/de/somePage', {
			method: 'GET',
			headers: {
				'accept-language': header,
			},
		});
		expect(provider.getBrowserLanguage(request)).toEqual(expected);
	});
});
