import { JSONSchemaType } from 'ajv';
import { BaseRequestAssertions } from '../src/base-request-assertions';

describe('base-request-assertions', () => {
  class InvalidRequestError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'InvalidRequestError';
    }
  }

  interface SampleRequest {
    readonly requestId: string;
    readonly username: string;
  }

  class DemoRequestAssertions extends BaseRequestAssertions {
    constructor() {
      super(InvalidRequestError);
      this.ajv.addSchema(this.provideSampleRequestSchema(), 'SampleRequest');
    }

    private provideSampleRequestSchema(): JSONSchemaType<SampleRequest> {
      return {
        type: 'object',
        properties: {
          requestId: { type: 'string', minLength: 1 },
          username: { type: 'string', minLength: 1 },
        },
        required: ['requestId', 'username'],
        additionalProperties: false,
      };
    }
  }

  let assertions: DemoRequestAssertions;

  beforeEach(() => {
    assertions = new DemoRequestAssertions();
  });

  test('assert_happyPath_shouldSucceed', () => {
    const request = assertions.assert<SampleRequest>('SampleRequest', {
      requestId: '123',
      username: 'testuser',
    });

    expect(request).toEqual({
      requestId: '123',
      username: 'testuser',
    });
  });

  test('assert_notExistedSchema_shouldSucceed', () => {
    expect(() => {
      assertions.assert<SampleRequest>('NotExistedSchema', {
        requestId: '123',
        username: 'testuser',
      });
    }).toThrow(new Error('Missing validation function for NotExistedSchema.'));
  });

  test('assert_invalidRequest_shouldCreateInvalidError', () => {
    expect(() => {
      assertions.assert<SampleRequest>('SampleRequest', {
        requestId: '',
        username: 'testuser',
      });
    }).toThrow(InvalidRequestError);
  });
});
