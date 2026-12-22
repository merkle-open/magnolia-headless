import { testContainer } from '../TestDependencies.ts';
import { describe, expect, test } from 'vitest';
import { LanguageValidator } from '../../src/helper/LanguageValidator.ts';

const validator = testContainer().resolve<LanguageValidator>(LanguageValidator);

describe('LanguageValidator', () => {
	test.each(['dee', 'd', 'ek'])('validLanguage(%s)', (lang) => {
		expect(() => validator.validate(lang)).toThrow(new Error(`Invalid language code ${lang}`));
	});

	test.each(['de', 'fr', 'it', 'en'])('validLanguage(%s)', (lang) => {
		expect(validator.validate(lang)).toEqual(lang);
	});
});
