import { testContainer } from '../../TestDependencies.ts';
import { describe, expect, test, vi } from 'vitest';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest, NextResponse } from 'next/server';
import { DynamicHeaderMiddleware, Target } from '../../../src/middleware/impl/DynamicHeaderMiddleware.ts';
import { MiddlewareNextResponse } from '../../../src/middleware/Middleware.ts';

const middleware = testContainer().resolve<DynamicHeaderMiddleware>(DynamicHeaderMiddleware);

const dynamicHeaderMocks = {
	someHeaderBoth: { value: 'someValueBoth', target: Target.BOTH },
	someHeaderRequest: { value: 'someValueRequest', target: Target.REQUEST },
	someHeaderResponse: { value: 'someValueResponse', target: Target.RESPONSE },
};

vi.stubGlobal(
	'fetch',
	vi.fn((urlString: string) => {
		const url = new URL(urlString);
		if (url.searchParams.get('domain') == 'frontend-mock.com' && url.pathname == '/.rest/headless/dynamic/header') {
			return Response.json(dynamicHeaderMocks, { status: 200, headers: new Headers([['Content-Type', 'application/json']]) });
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

describe('DynamicHeaderMiddleware', () => {
	test('apply', async () => {
		const request = getRequest('https://frontend-mock.com/de/somePage');
		const response: MiddlewareNextResponse = new NextResponse();
		response.requestHeaders = request.headers;

		expect(await middleware.apply(request, response)).toEqual({
			response: response,
		});

		expect(response.headers).toEqual(
			new Headers([
				['someHeaderBoth', 'someValueBoth'],
				['someHeaderResponse', 'someValueResponse'],
			]),
		);
		expect(response.requestHeaders).toEqual(
			new Headers([
				['someHeaderBoth', 'someValueBoth'],
				['someHeaderRequest', 'someValueRequest'],
				['accept-language', 'de-DE,de;q=0.9'],
				['host', 'frontend-mock.com'],
			]),
		);
	});
});
