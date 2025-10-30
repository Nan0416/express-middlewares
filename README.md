# Express middlewares

![release workflow](https://github.com/Nan0416/express-middlewares/actions/workflows/release.yml/badge.svg)

![Latest PR workflow](https://github.com/Nan0416/express-middlewares/actions/workflows/pr.yml/badge.svg)

[![semantic-release: angular](https://img.shields.io/badge/semantic--release-angular-e10079?logo=semantic-release)](https://github.com/semantic-release/semantic-release)

Reusable express middlewares.

* Error handler that serializes error objects with an ad-hoc specification, which can be deserialized with http client from `@ultrasa/dev-kit`.
* A base abstract implementation of request assertion.
* A middleware that flushes default namepsace metrics object after handling a request.