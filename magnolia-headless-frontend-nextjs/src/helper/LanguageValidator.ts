import { injectable } from 'tsyringe';

@injectable()
export class LanguageValidator {
	private readonly languageNames = new Intl.DisplayNames(['en'], { type: 'language' });

	public validate(language: string): string {
		try {
			if (this.languageNames.of(language.toLowerCase()) !== language.toLowerCase()) {
				return language;
			}
		} catch {}
		throw new Error('Invalid language code ' + language);
	}
}
