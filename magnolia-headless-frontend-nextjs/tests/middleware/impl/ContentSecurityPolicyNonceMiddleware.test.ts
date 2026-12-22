import { testContainer } from '../../TestDependencies.ts';
import { describe, expect, test } from 'vitest';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest, NextResponse } from 'next/server';
import { MiddlewareNextResponse } from '../../../src/middleware/Middleware.ts';
import { ContentSecurityPolicyNonceMiddleware } from '../../../src/middleware/impl/ContentSecurityPolicyNonceMiddleware.ts';
import { injectable } from 'tsyringe';

@injectable()
class TestContentSecurityPolicyNonceMiddleware extends ContentSecurityPolicyNonceMiddleware {
	constructor() {
		super();
	}
	protected generateNonce(): string {
		return 'mockedNonce';
	}
}
const middleware = testContainer()
	.createChildContainer()
	.register(ContentSecurityPolicyNonceMiddleware, { useClass: TestContentSecurityPolicyNonceMiddleware })
	.resolve<ContentSecurityPolicyNonceMiddleware>(ContentSecurityPolicyNonceMiddleware);

function getRequest(url: string): NextRequest {
	return new NextRequest(url, {
		headers: {
			'accept-language': 'de-DE,de;q=0.9',
			host: new URL(url).host,
		},
	});
}

describe('ContentSecurityPolicyNonceMiddleware', () => {
	test('apply', async () => {
		const request = getRequest('https://frontend-mock.com/de/somePage');
		const response: MiddlewareNextResponse = new NextResponse();
		response.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'nonce-${nonce}' 'self' 'strict-dynamic' *.merkle.com;");
		response.requestHeaders = request.headers;

		expect(await middleware.apply(request, response)).toEqual({
			response: response,
		});

		expect(response.headers).toEqual(
			new Headers([
				['x-nonce', 'mockedNonce'],
				['Content-Security-Policy', "default-src 'self'; script-src 'nonce-mockedNonce' 'self' 'strict-dynamic' *.merkle.com;"],
			]),
		);
		expect(response.requestHeaders).toEqual(
			new Headers([
				['x-nonce', 'mockedNonce'],
				['Content-Security-Policy', "default-src 'self'; script-src 'nonce-mockedNonce' 'self' 'strict-dynamic' *.merkle.com;"],
				['accept-language', 'de-DE,de;q=0.9'],
				['host', 'frontend-mock.com'],
			]),
		);
	});
});
