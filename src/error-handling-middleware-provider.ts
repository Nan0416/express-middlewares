import { LoggerFactory, ULTRASA_ERROR_TAG, UltrasaErrorBody, HttpError, toUltrasaErrorBody, ErrorConstructor } from '@ultrasa/dev-kit';
import { ErrorRequestHandler, Response, NextFunction, Request } from 'express';

const logger = LoggerFactory.getLogger('ErrorHandlingMiddlewareProvider');

export interface ErrorHandlingMiddlewareProviderProps {
  readonly serviceErrorClass: ErrorConstructor;
  readonly serviceErrorName: string;
}

export class ErrorHandlingMiddlewareProvider {
  private readonly serviceErrorClass: ErrorConstructor;
  private readonly serviceErrorName: string;

  constructor(props: ErrorHandlingMiddlewareProviderProps) {
    this.serviceErrorClass = props.serviceErrorClass;
    this.serviceErrorName = props.serviceErrorName;
  }

  build(): ErrorRequestHandler {
    return (err: any, req: Request, res: Response, next: NextFunction) => {
      // Check if the error is thrown by the current service. It avoid passing through upstream [first party] service errors.
      if (err instanceof this.serviceErrorClass) {
        let statusCode = 500;
        if (err instanceof HttpError) {
          statusCode = err.statusCode ?? statusCode;
        }
        if (statusCode < 500) {
          logger.warn(`Failed to process request ${req.method} ${req.path} due to ${err.name} ${statusCode}: ${err.message}`);
        } else {
          logger.error(`Failed to process request ${req.method} ${req.path} due to ${err.name} ${statusCode}: ${err.message}`, err);
        }
        res.status(statusCode).json(toUltrasaErrorBody(err));
      } else {
        // unhandled errors.
        let message: string = '';
        if (err instanceof Error) {
          logger.error(`Failed to process request ${req.method} ${req.path} due to unhandled error ${err.name}: ${err.message}`, err);
          message = `${err.name}: ${err.message}`;
        } else {
          message = `Failed to process request ${req.method} ${req.path}`;
          logger.error(message, err);
        }
        res.status(500).json({
          [ULTRASA_ERROR_TAG]: true,
          /**
           * DO NOT PASS THE ERROR OBJECT NAME TO DOWNSTREAM.
           *
           * Imagine the current service is ProxyService. And it's calling UserService to get a user profile, but the user profile not found, so the
           * UserClient lib in ProxyService throws UserAccountNotFoundError defined by the user service. And ProxyService didn't capture it, the error
           * ends up here. If we take the error.name and pass it through, the name would be "UserAccountNotFoundError".
           *
           * Now, imagine the Proxy also defined the error class with same name, and the ProxyClient lib would just deserialize the error to be
           * ProxyService's "UserAccountNotFoundError". However, since ProxyService didn't explicitly handle the error, the http response is 500,
           * and we should surface it as a generic ProxyServiceError.
           */
          name: this.serviceErrorName,
          message: message,
        } as UltrasaErrorBody);
      }
    };
  }
}
