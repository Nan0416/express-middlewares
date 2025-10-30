import { Metrics } from '@ultrasa/dev-kit';
import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    metrics?: Metrics;
  }
}
