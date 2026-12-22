import { testContainer } from '../../TestDependencies.ts';
import { describe, expect, test, vi } from 'vitest';
import { RedirectType, Vanity, VanityMiddleware } from '../../../src/middleware/impl/VanityMiddleware.ts';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest, NextResponse } from 'next/server';

const middleware = testContainer().resolve<VanityMiddleware>(VanityMiddleware);

const vanityMocks: Map<string, (string) => Vanity> = new Map();
vanityMocks.set('/someTempVanity', (lang: string) => {
	return {
		destination: `/${lang}/someTempDestination`,
		type: RedirectType.TEMPORARY,
		disableCache: false,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/somePermanentVanity', (lang: string) => {
	return {
		destination: `/${lang}/somePermanentDestination`,
		type: RedirectType.PERMANENT,
		disableCache: false,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/someForwardVanity', (lang: string) => {
	return {
		destination: `/${lang}/someForwardDestination`,
		type: RedirectType.FORWARD,
		disableCache: false,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/someVanityCarryOverQueryParams', (lang: string) => {
	return {
		destination: `/${lang}/someTempDestination?authorParam=42`,
		type: RedirectType.TEMPORARY,
		disableCache: false,
		carryOverQueryParams: true,
	};
});
vanityMocks.set('/someVanityDisableCache', (lang: string) => {
	return {
		destination: `/${lang}/somePermanentDestination`,
		type: RedirectType.PERMANENT,
		disableCache: true,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/some/multi/path/vanity', (lang: string) => {
	return {
		destination: `/${lang}/someMultiPathDestination`,
		type: RedirectType.TEMPORARY,
		disableCache: false,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/ek/fw', (lang: string) => {
	return {
		destination: `/${lang}/some2digitMultiPathDestination`,
		type: RedirectType.TEMPORARY,
		disableCache: false,
		carryOverQueryParams: false,
	};
});
vanityMocks.set('/fw', (lang: string) => {
	return {
		destination: `/${lang}/some2digitLocaleMultiPathDestination`,
		type: RedirectType.TEMPORARY,
		disableCache: false,
		carryOverQueryParams: false,
	};
});

const VANITY_ENDPOINT_REGEX = /^\/\.rest\/headless\/(\w{2})\/vanity$/;
vi.stubGlobal(
	'fetch',
	vi.fn((urlString: string) => {
		const url = new URL(urlString);
		if (url.searchParams.get('domain') == 'frontend-mock.com' && VANITY_ENDPOINT_REGEX.test(url.pathname)) {
			const vanityPath = url.searchParams.get('path');
			const vanity = vanityMocks.get(vanityPath);
			if (vanity) {
				const language = VANITY_ENDPOINT_REGEX.exec(url.pathname)[1];
				return Response.json(vanity(language), { status: 200, headers: new Headers([['Content-Type', 'application/json']]) });
			}
		}
		return Response.json({}, { status: 404 });
	}),
);

function getRequest(url: string): NextRequest {
	return new NextRequest(url, {
		headers: {
			'accept-language': 'de-DE,de;q=0.9',
			host: new URL(url).host,
		},
	});
}

describe('VanityMiddleware', () => {
	test('apply - no vanity', async () => {
		const response = new NextResponse();
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/somePage'), response)).toEqual({
			response: response,
		});
	});

	test('apply - someTempVanity', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/someTempVanity'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/someTempDestination', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});

	test('apply - somePermanentVanity', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/somePermanentVanity'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/somePermanentDestination', {
				headers: new Headers([]),
				status: 308,
			}),
			break: true,
		});
	});

	test('apply - someForwardVanity', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/someForwardVanity'), new NextResponse())).toEqual({
			response: NextResponse.rewrite('https://frontend-mock.com/de/someForwardDestination', {
				headers: new Headers([]),
				status: 303,
			}),
			break: true,
		});
	});

	test('apply - someVanityCarryOverQueryParams', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/someVanityCarryOverQueryParams?someParam=42'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/someTempDestination?authorParam=42&someParam=42', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});

	test('apply - someVanityDisableCache', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/someVanityDisableCache'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/somePermanentDestination', {
				headers: new Headers([
					['Cache-Control', 'no-cache'],
					['Pragma', 'no-cache'],
				]),
				status: 308,
			}),
			break: true,
		});
	});

	test('apply - someMultiPathVanity', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/de/some/multi/path/vanity'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/someMultiPathDestination', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});

	test('apply - no language use browser language', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/someTempVanity'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/someTempDestination', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});

	test('apply - some2digitMultiPathDestination', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/ek/fw'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/de/some2digitMultiPathDestination', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});

	test('apply - some2digitLocaleMultiPathDestination', async () => {
		expect(await middleware.apply(getRequest('https://frontend-mock.com/en/fw'), new NextResponse())).toEqual({
			response: NextResponse.redirect('https://frontend-mock.com/en/some2digitLocaleMultiPathDestination', {
				headers: new Headers([]),
				status: 307,
			}),
			break: true,
		});
	});
});
