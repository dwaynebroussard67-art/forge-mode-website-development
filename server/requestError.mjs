/* Shared request-error factory.
 *
 * An Error with an HTTP-ish `statusCode` attached, so the router can map a
 * failure to a response without leaking stack traces. Lives in its own module
 * because server modules (urlSafety.mjs, and future extractions) need the same
 * shape without importing the router. */
const requestError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

export default requestError;
export { requestError };
