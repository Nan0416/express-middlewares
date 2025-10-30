import { LoggerFactory, ErrorConstructor } from '@ultrasa/dev-kit';
import { ValidateFunction } from 'ajv';
import Ajv from 'ajv/dist/2019'; // 2019 support dependentSchemas
import { ErrorObject } from 'ajv/dist/core';

const logger = LoggerFactory.getLogger('BaseRequestAssertions');

export abstract class BaseRequestAssertions {
  protected readonly ajv: Ajv;
  private readonly invalidRequestErrorConstructor: ErrorConstructor;

  constructor(invalidRequestErrorConstructor: new (message: string) => Error) {
    this.ajv = new Ajv();
    this.invalidRequestErrorConstructor = invalidRequestErrorConstructor;
  }

  assert<T>(model: string, request: T): T {
    const validate = this.getValidate<T>(model);
    if (validate(request)) {
      return request;
    } else {
      logger.warn(`Received an invalid ${model}.`);
      throw this.convertValidateErrors(model, validate.errors);
    }
  }

  private getValidate<T>(model: string): ValidateFunction<T> {
    const validate = this.ajv.getSchema<T>(model);
    if (validate) {
      return validate;
    } else {
      throw new Error(`Missing validation function for ${model}.`);
    }
  }

  private convertValidateErrors(model: string, errors?: null | ErrorObject[]) {
    const segments: string[] = [];
    if (Array.isArray(errors) && errors.length > 0) {
      for (let i = 0; i < 3 && i < errors.length; i++) {
        segments.push(`${errors[i].schemaPath}: ${errors[i].message}`);
      }

      if (errors.length > 3) {
        segments.push('...');
      }
    }

    return new this.invalidRequestErrorConstructor(`Invalid ${model}. ${segments.join('; ')}.`);
  }
}
