import express from 'express';
import { ErrorHandlingMiddlewareProvider } from '../src';
import { Server } from 'http';
import { HttpError, ULTRASA_ERROR_TAG, toUltrasaErrorBody } from '@ultrasa/dev-kit';

class ServiceError extends HttpError {
  constructor(message: string, statusCode?: number) {
    super(message, statusCode);
    this.name = 'ServiceError';
  }
}

class InvalidRequestError extends ServiceError {
  constructor(message: string) {
    super(message, 400);
    this.name = 'InvalidRequestError';
  }
}

class InternalError extends ServiceError {
  constructor(message: string) {
    super(message);
    this.name = 'InternalError';
  }
}

class DependencyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DependencyError';
  }
}

describe('error-handling-middleware-provider', () => {
  test('ensure service error and available status code are serialized properly. ', async () => {
    expect.assertions(10);
    const port = 36945;
    const app = express();
    app.use(express.json());

    app.get('/account', (req, res, next) => {
      try {
        throw new InvalidRequestError('Missing accountId.');
      } catch (err) {
        next(err);
      }
    });

    app.get('/position', (req, res, next) => {
      try {
        throw new InternalError('Internal Error.');
      } catch (err) {
        next(err);
      }
    });

    app.get('/transaction', (req, res, next) => {
      try {
        throw new DependencyError('from a dependency.');
      } catch (err) {
        next(err);
      }
    });

    app.get('/buying-power', (req, res, next) => {
      try {
        throw 'error';
      } catch (err) {
        next(err);
      }
    });

    app.use(
      new ErrorHandlingMiddlewareProvider({
        serviceErrorClass: ServiceError,
        serviceErrorName: 'ServiceError',
      }).build(),
    );

    const server: Server = await new Promise((resolve) => {
      const server = app.listen(port, () => {
        resolve(server);
      });
    });

    const response1 = await fetch(`http://localhost:${port}/account`);
    expect(response1.status).toBe(400);
    const data1 = await response1.json();
    expect(data1).toEqual(toUltrasaErrorBody(new InvalidRequestError('Missing accountId.')));

    const response2 = await fetch(`http://localhost:${port}/position`);
    expect(response2.status).toBe(500);
    const data2 = await response2.json();
    expect(data2).toEqual(toUltrasaErrorBody(new InternalError('Internal Error.')));

    const response3 = await fetch(`http://localhost:${port}/transaction`);
    expect(response3.status).toBe(500);
    const data3 = await response3.json();
    expect(data3).toEqual({
      [ULTRASA_ERROR_TAG]: true,
      name: 'ServiceError',
      message: 'DependencyError: from a dependency.',
    });

    const response4 = await fetch(`http://localhost:${port}/buying-power`);
    expect(response4.status).toBe(500);
    const data4 = await response4.json();
    expect(data4).toEqual({
      [ULTRASA_ERROR_TAG]: true,
      name: 'ServiceError',
      message: 'Failed to process request GET /buying-power',
    });

    const response5 = await fetch(`http://localhost:${port}/not-found`);
    expect(response5.status).toBe(404);
    const data5 = await response5.text();
    expect(data5).toContain('Cannot GET /not-found');

    await new Promise((resolve) => server.close(resolve));
  });
});
