import { MetricsContext } from '@ultrasa/dev-kit';
import { RequestHandler, Response, NextFunction, Request } from 'express';

/**
 * Flush the global metrics object after processing a request.
 *
 * Note, the metrics object may also records another concurrent request processing, and the handler
 * will also flush the other process's metric records. But this is okay.
 */
export class MetricsFlusher {
  constructor() {}

  build(): RequestHandler {
    return (req: Request, res: Response, next: NextFunction) => {
      res.on('finish', async () => {
        await MetricsContext.getMetrics().flush();
      });
      next();
    };
  }
}
