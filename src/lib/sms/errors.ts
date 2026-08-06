/** Raised when a provider fails to deliver a message. Carries no user PII. */
export class SmsSendError extends Error {
  constructor(
    public readonly provider: string,
    message: string,
    public readonly statusCode?: number,
  ) {
    super(`[sms:${provider}] ${message}`);
    this.name = "SmsSendError";
  }
}
