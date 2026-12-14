/**
 * Converts any Axios error into { message, fields }.
 *  - message: one sentence for an alert at the top of a form
 *  - fields:  { fieldName: "message" } for Django REST Framework validation errors
 */
export function parseApiError(error) {
  if (!error?.response) {
    if (error?.code === "ECONNABORTED") return { message: "The server took too long to respond. Try again.", fields: {} };
    return { message: "Cannot reach the BiteWise server. Check your connection and that the backend is running.", fields: {} };
  }
  const { status, data } = error.response;
  if (status === 429) return { message: "Too many attempts. Wait a minute, then try again.", fields: {} };
  if (status >= 500) return { message: "Something went wrong on our side. Try again in a moment.", fields: {} };

  if (data && typeof data === "object" && !Array.isArray(data)) {
    const fields = {};
    let message = typeof data.detail === "string" ? data.detail : null;
    for (const [key, value] of Object.entries(data)) {
      if (key === "detail") continue;
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      if (key === "non_field_errors") message = text;
      else fields[key] = text;
    }
    if (!message && Object.keys(fields).length) message = "Please fix the highlighted fields.";
    return { message: message ?? `The request failed (${status}).`, fields };
  }
  return { message: `The request failed (${status}).`, fields: {} };
}
