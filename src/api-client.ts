export interface PaginationInfo {
  page: number;
  pageSize: number;
  pageCount: number;
  resultCount: number;
}

export interface FikenResponse<T> {
  data: T;
  pagination?: PaginationInfo;
  location?: string;
}

export class FikenApiClient {
  private baseUrl = "https://api.fiken.no/api/v2";
  private token: string;
  private lastRequestTime = 0;
  private requestQueue: Promise<unknown> = Promise.resolve();

  constructor(token: string) {
    this.token = token;
  }

  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastRequestTime;
    if (elapsed < 250) {
      await new Promise((resolve) => setTimeout(resolve, 250 - elapsed));
    }
    this.lastRequestTime = Date.now();
  }

  private buildUrl(
    path: string,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): string {
    const url = new URL(`${this.baseUrl}${path}`);
    if (queryParams) {
      for (const [key, value] of Object.entries(queryParams)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private parsePagination(headers: Headers): PaginationInfo | undefined {
    const page = headers.get("Fiken-Api-Page");
    if (page === null) return undefined;
    return {
      page: parseInt(page, 10),
      pageSize: parseInt(headers.get("Fiken-Api-Page-Size") || "25", 10),
      pageCount: parseInt(headers.get("Fiken-Api-Page-Count") || "0", 10),
      resultCount: parseInt(headers.get("Fiken-Api-Result-Count") || "0", 10),
    };
  }

  private async request<T>(
    method: string,
    path: string,
    queryParams?: Record<string, string | number | boolean | undefined>,
    body?: unknown
  ): Promise<FikenResponse<T>> {
    // Chain through the queue to ensure serial execution
    const result = (this.requestQueue = this.requestQueue.then(async () => {
      await this.rateLimit();

      const url = this.buildUrl(path, queryParams);
      const headers: Record<string, string> = {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/json",
      };
      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
      }

      const fetchOptions: RequestInit = { method, headers };
      if (body !== undefined) {
        fetchOptions.body = JSON.stringify(body);
      }

      let response = await fetch(url, fetchOptions);

      // Retry once on 429
      if (response.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        this.lastRequestTime = Date.now();
        response = await fetch(url, fetchOptions);
      }

      if (!response.ok) {
        let errorBody = "";
        try {
          errorBody = await response.text();
        } catch {
          // ignore
        }
        throw new FikenApiError(response.status, response.statusText, errorBody);
      }

      const pagination = this.parsePagination(response.headers);
      const location = response.headers.get("Location") || undefined;

      let data: T;
      if (response.status === 204) {
        data = undefined as T;
      } else {
        data = (await response.json()) as T;
      }

      return { data, pagination, location } as FikenResponse<T>;
    }));

    return result as Promise<FikenResponse<T>>;
  }

  async get<T>(
    path: string,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): Promise<FikenResponse<T>> {
    return this.request<T>("GET", path, queryParams);
  }

  async post<T>(
    path: string,
    body?: unknown,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): Promise<FikenResponse<T>> {
    return this.request<T>("POST", path, queryParams, body);
  }

  async put<T>(
    path: string,
    body: unknown,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): Promise<FikenResponse<T>> {
    return this.request<T>("PUT", path, queryParams, body);
  }

  async patch<T>(
    path: string,
    body?: unknown,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): Promise<FikenResponse<T>> {
    return this.request<T>("PATCH", path, queryParams, body);
  }

  async delete(
    path: string,
    queryParams?: Record<string, string | number | boolean | undefined>
  ): Promise<FikenResponse<void>> {
    return this.request<void>("DELETE", path, queryParams);
  }
}

export class FikenApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public body: string
  ) {
    let msg = `Fiken API error ${status}: ${statusText}`;
    if (status === 401) msg = "Authentication failed. Check your API token.";
    else if (status === 403)
      msg = "Access denied. Your token may not have access to this resource.";
    else if (status === 404) msg = "Resource not found.";
    else if (body) msg += `\n${body}`;
    super(msg);
    this.name = "FikenApiError";
  }
}
