import 'reflect-metadata';
import { container as rootContainer, DependencyContainer } from 'tsyringe';
import { registerServer as registerOss } from '../src/Dependencies_server.ts';
import { Logger } from '../src/helper/Logger.ts';
import { Config, HEADLESS_CONFIG_PROVIDER_TOKEN, HeadlessConfigProviderI } from '../src/config/ConfigProvider.ts';
import { Level, LOGGER_TOKEN, LoggerI } from '../src/config/Logger.ts';
import { ComponentMappingsProviderI, COMPONENTS_MAPPINGS_PROVIDER_TOKEN } from '../src/config/ComponentMappingsProvider.ts';
import { STYLESHEET_PROVIDER_TOKEN, StylesheetProviderI } from '../src/config/StylesheetProvider.ts';
import { ExtendedMagnoliaContext } from '../src/helper/MagnoliaContextProvider.ts';
import { ComponentMappings } from '@magnolia/react-editor';

const container = rootContainer.createChildContainer();

export enum Themes {
	MOCK = 'mock',
}
class MockLoggerI implements LoggerI {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	log(_level: Level, _message: string): void {}
}
class MockHeadlessConfigProviderI implements HeadlessConfigProviderI {
	get(): Config {
		return {
			magnoliaCredentials: {
				username: 'magnoliaUserMock',
				password: 'magnoliaPassMock',
			},
			multiTree: false,
			magnoliaApisProvider: {
				annotationTemplates: () => 'https://magnolia-mock.com/.rest/headless/templateAnnotations',
				pageContent: (language) => `https://magnolia-mock.com/.rest/headless/${language}/page`,
				errorPageContent: (language) => `https://magnolia-mock.com/.rest/headless/${language}/error-page`,
				dynamicHeader: () => 'https://magnolia-mock.com/.rest/headless/dynamic/header',
				vanity: (language) => `https://magnolia-mock.com/.rest/headless/${language}/vanity`,
				robots: () => 'https://magnolia-mock.com/.rest/headless/robots',
				sitemap: (language) => `https://magnolia-mock.com/.rest/headless/${language}/seo/sitemap`,
			},
			frontendApisProvider: {
				errorPage: (language: string) => `/api/${language}/error`,
			},
			themesProvider: {
				getFallback: () => Themes.MOCK,
				getAll: () => Object.values(Themes),
			},
		};
	}
}
class MockComponentMappingsProvider implements ComponentMappingsProviderI {
	getComponentMappings(): ComponentMappings {
		return {};
	}
}
class MockStylesheetProvider implements StylesheetProviderI {
	get(_magnoliaContext: ExtendedMagnoliaContext, theme: string): string[] {
		return [`/css/theme/${theme}-mock.css`];
	}
}

function registerConfigs(container: DependencyContainer) {
	container.register(HEADLESS_CONFIG_PROVIDER_TOKEN, { useClass: MockHeadlessConfigProviderI });
	container.register(LOGGER_TOKEN, { useClass: MockLoggerI });
	container.register(COMPONENTS_MAPPINGS_PROVIDER_TOKEN, { useClass: MockComponentMappingsProvider });
	container.register(STYLESHEET_PROVIDER_TOKEN, { useClass: MockStylesheetProvider });
}
export function testContainer() {
	if (!container.isRegistered(Logger)) {
		registerConfigs(container); //see chapter config
		registerOss(container);
	}
	return container;
}
