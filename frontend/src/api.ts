
const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export const tokenStore = {
  get: () => localStorage.getItem("token"),
  set: (token: string) => localStorage.setItem("token", token),
  clear: () => localStorage.removeItem("token"),
};

type ApiOptions = {
  method?: string;
  body?: unknown;
  form?: FormData;
};

function getErrorMessage(data: any): string {
  const detail = data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item: any) => item?.msg || "Invalid request")
      .join(". ");
  }

  return "Something went wrong. Please try again.";
}

export async function api<T>(
  path: string,
  opts: ApiOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${BASE}${path}`, {
    method:
      opts.method ??
      (opts.body !== undefined || opts.form ? "POST" : "GET"),
    headers,
    body:
      opts.form ??
      (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });

  if (response.status === 401 && token) {
    tokenStore.clear();
    window.location.href = "/login";
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(getErrorMessage(data));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// Authenticated PDF access
async function fetchDocumentFile(
  id: number,
  action: "view" | "download"
): Promise<Response> {
  const token = tokenStore.get();

  if (!token) {
    window.location.href = "/login";
    throw new Error("Please log in to access this document.");
  }

  const response = await fetch(`${BASE}/documents/${id}/${action}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    tokenStore.clear();
    window.location.href = "/login";
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(getErrorMessage(data));
  }

  return response;
}

function filenameFromHeader(
  contentDisposition: string | null,
  fallback: string
): string {
  if (!contentDisposition) return fallback;

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);

  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // Use the regular filename if decoding fails.
    }
  }

  const regularMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return regularMatch?.[1] || fallback;
}

export async function viewDocument(id: number): Promise<void> {
  // Open the tab immediately so the browser does not block the popup.
  const newTab = window.open("about:blank", "_blank");

  if (!newTab) {
    throw new Error("Please allow pop-ups in your browser to view PDFs.");
  }

  try {
    newTab.opener = null;
    newTab.document.title = "Loading brochure...";

    const response = await fetchDocumentFile(id, "view");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    newTab.location.href = url;

    // Keep the PDF URL available while the browser loads the document.
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
  } catch (error) {
    newTab.close();
    throw error;
  }
}

export async function downloadDocument(id: number): Promise<void> {
  const response = await fetchDocumentFile(id, "download");
  const blob = await response.blob();

  const filename = filenameFromHeader(
    response.headers.get("Content-Disposition"),
    `hyundai-brochure-${id}.pdf`
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface Doc {
  id: number;
  filename: string;
  status: "pending" | "processing" | "processed" | "failed";
  chunk_count: number;
  error?: string;
  created_at: string;
}

export interface Source {
  filename: string;
  page: number;
}

export interface Msg {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}
