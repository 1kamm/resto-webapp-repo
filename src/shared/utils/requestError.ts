import axios from "axios";

export function getRequestErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message ?? error.message;
    return status ? `${status} ${message}` : message;
  }
  return error instanceof Error ? error.message : "Unknown error";
}
