import { testContainer } from '../TestDependencies.ts';
import { describe, expect, test, vi } from 'vitest';
// @ts-expect-error: Next.js missing exports prevents ESM resolution with 'nodenext'.
import { NextRequest, NextResponse, NextFetchEvent } from 'next/server';
import { AbstractMiddleware, MiddlewareComposer, MiddlewareNextResponse, MiddlewareResult } from '../../src/middleware/Middleware.ts';
import { Logger } from '../../src/helper/Logger.ts';

class TestMiddleware1 extends AbstractMiddleware {
	public getOrder(): number {
		return 100;
	}
	public getName(): string {
		return 'test1';
	}
	public async apply(req: NextRequest, res: MiddlewareNextResponse): Promise<MiddlewareResult> {
		if (req.nextUrl.searchParams.get('redirect') === 'true') {
			return Promise.resolve({
				response: NextResponse.redirect('https://merkle.com'),
				break: true,
			});
		}
		return Promise.resolve({ response: res });
	}
}
class TestMiddlewareThrow extends AbstractMiddleware {
	public getOrder(): number {
		return 200;
	}
	public getName(): string {
		return 'throw';
	}
	public async apply(): Promise<MiddlewareResult> {
		throw new Error('throwing');
	}
}
class TestMiddleware2 extends AbstractMiddleware {
	public getOrder(): number {
		return 300;
	}
	public getName(): string {
		return 'test2';
	}
	public async apply(req: NextRequest, res: MiddlewareNextResponse): Promise<MiddlewareResult> {
		res.headers.set('someHeader', 'someValue');
		return Promise.resolve({ response: res });
	}
}
const middlewares = [new TestMiddleware1(), new TestMiddlewareThrow(), new TestMiddleware2()];
const composer = new MiddlewareComposer(middlewares, testContainer().resolve<Logger>(Logger));

function getRequest(url: string): NextRequest {
	return new NextRequest(url, {
		headers: {
			'accept-language': 'de-DE,de;q=0.9',
			host: new URL(url).host,
		},
	});
}

describe('MiddlewareComposer', () => {
	test('apply', async () => {
		const request = getRequest('https://frontend-mock.com/de/somePage');
		const event = {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars
			waitUntil: vi.fn((_promise: Promise<unknown>) => {}),
		} as unknown as NextFetchEvent;

		const expectedResponse: NextResponse = NextResponse.next({
			headers: new Headers([
				['x-middleware-next', '1'],
				['x-middleware-request-accept-language', 'de-DE,de;q=0.9'],
				['x-middleware-request-host', 'frontend-mock.com'],
				['x-middleware-override-headers', 'accept-language,host'],
				['someHeader', 'someValue'],
			]),
		});
		expectedResponse.requestHeaders = request.headers;

		const actualResponse: NextResponse = await composer.composeMiddleware()(request, event);
		expect(actualResponse.headers.get('someHeader')).toEqual('someValue');
		expect(actualResponse).toEqual(expectedResponse);
	});

	test('apply - break', async () => {
		const request = getRequest('https://frontend-mock.com/de/somePage?redirect=true');
		const event = {
			// eslint-disable-next-line @typescript-eslint/no-unused-vars
			waitUntil: vi.fn((_promise: Promise<unknown>) => {}),
		} as unknown as NextFetchEvent;
		expect(await composer.composeMiddleware()(request, event)).toEqual(
			NextResponse.redirect('https://merkle.com', {
				headers: new Headers([]),
				status: 307,
			}),
		);
	});
});
