export class ProviderError extends Error {
  constructor(code, message, { retryable = false, statusCode = 502 } = {}) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.retryable = retryable;
    this.statusCode = statusCode;
  }
}

export function classifyProviderResponse(provider, response) {
  if (response.status === 401) {
    return new ProviderError("PROVIDER_AUTH_REVOKED", `${provider} authorization is no longer valid.`, {
      statusCode: 401,
    });
  }
  if (response.status === 403 || response.status === 429) {
    return new ProviderError("PROVIDER_RATE_LIMITED", `${provider} temporarily limited this request.`, {
      retryable: true,
      statusCode: 429,
    });
  }
  return new ProviderError("PROVIDER_UNAVAILABLE", `${provider} returned an unexpected response.`, {
    retryable: response.status >= 500,
  });
}
