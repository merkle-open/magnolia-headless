import { testContainer } from '../../TestDependencies.ts';
import { describe, expect, test } from 'vitest';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest, NextResponse } from 'next/server';
import { I18nRedirectMiddleware } from '../../../src/middleware/impl/I18nRedirectMiddleware.ts';

const middleware = testContainer().resolve<I18nRedirectMiddleware>(I18nRedirectMiddleware);

describe('I18nRedirectMiddleware', () => {
	test.each([
		{ path: '', expected: '/de' },
		{ path: '/', expected: '/de' },
	])('apply - redirect ($path)', async ({ path, expected }) => {
		const request = new NextRequest(`https://frontend-mock.com${path}`, {
			headers: {
				'accept-language': 'de-DE,de;q=0.9',
			},
		});
		expect(await middleware.apply(request, new NextResponse())).toEqual({
			response: NextResponse.redirect(`https://frontend-mock.com${expected}`),
			break: true,
		});
	});

	test.each(['/de', '/de/somePage', '/de/somePage/someSubPage'])('apply - skip (%s)', async (path) => {
		const response = new NextResponse();
		expect(await middleware.apply(new NextRequest(`https://frontend-mock.com${path}`), response)).toEqual({
			response: response,
		});
	});
});
