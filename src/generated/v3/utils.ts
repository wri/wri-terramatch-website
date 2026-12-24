import ApiSlice, {
  ApiDataStore,
  isCompletedCreationState,
  isErrorState,
  isInProgress,
  JsonApiDocument,
  Method,
  PendingError,
  ResourceType
} from "@/store/apiSlice";
import Log from "@/utils/log";
import {
  dashboardServiceUrl,
  entityServiceUrl,
  jobServiceUrl,
  researchServiceUrl,
  userServiceUrl
} from "@/constants/environment";
import { Dictionary, isObject } from "lodash";
import qs, { ParsedQs } from "qs";
import { getAccessToken, removeAccessToken } from "@/admin/apiProvider/utils/token";
import { downloadFileBlob, downloadFileUrl } from "@/utils/network";
import type { AppRouter } from "@/router/useRouter";

export type ErrorPayload = { statusCode: number; message: string };
export type ErrorWrapper<TError extends undefined | { payload: ErrorPayload }> =
  | (TError extends undefined ? undefined : NonNullable<TError>["payload"])
  | { statusCode: -1; message: string };

export type TranslatableError = ErrorPayload & { code: string; variables?: Dictionary<any> };
export const isTranslatableError = (payload: ErrorPayload): payload is TranslatableError =>
  (payload as TranslatableError).code != null;

const V3_NAMESPACES: Dictionary<string> = {
  aboutSections: entityServiceUrl,
  applications: entityServiceUrl,
  auth: userServiceUrl,
  boundingBoxes: researchServiceUrl,
  dashboard: dashboardServiceUrl,
  entities: entityServiceUrl,
  forms: entityServiceUrl,
  fundingProgrammes: entityServiceUrl,
  jobs: jobServiceUrl,
  organisations: userServiceUrl,
  polygonClipping: researchServiceUrl,
  reportingFrameworks: entityServiceUrl,
  research: researchServiceUrl,
  trees: entityServiceUrl,
  userAssociations: userServiceUrl,
  users: userServiceUrl,
  validations: researchServiceUrl
} as const;

const getBaseUrl = (url: string) => {
  // The v3 space is divided into services, and each service may host multiple namespaces. In
  // local dev, we don't use a proxy, so the FE needs to know how to connect to each service
  // individually.
  const namespace = url.substring(1).split("/")[0];
  const baseUrl = V3_NAMESPACES[namespace];
  if (baseUrl == null) throw new Error(`Namespace not defined! [${namespace}]`);

  return baseUrl;
};

export type FetchParamValue = number | string | boolean | null | undefined | FetchParamValue[];
export type FetchParams = Dictionary<FetchParamValue | FetchParams | FetchParams[]>;
export type DownloadFileOptions = {
  // A default file name may be provided, but in most cases it should not be necessary. In the case
  // of a FileDownloadDto, the file's name at its URL is used, and in the case of a blob download,
  // the file name is typically provided by the server in the Content-Disposition header.
  defaultFileName?: string;

  // If true (or not provided), the delayed job that may have been used as part of the download
  // process will be acknowledged automatically when the delayed job is complete.
  acknowledgeDelayedJob?: boolean;
};

const normalizeArrayQueryKeys = (queryParams?: FetchParams | null): FetchParams => {
  if (queryParams == null) return {};

  const normalized: FetchParams = {};
  for (const [key, value] of Object.entries(queryParams)) {
    if (key.endsWith("[]") && Array.isArray(value)) {
      normalized[key.slice(0, -2)] = value;
    } else {
      normalized[key] = value;
    }
  }
  return normalized;
};

export const getStableQuery = (queryParams?: FetchParams, replaceEmptyBrackets = true) => {
  if (queryParams == null) return "";

  // The normalized params are built in a copy: the caller's object is often a memoized connection
  // prop, and mutating it breaks deep equality checks against other copies of the same props.
  const normalized: FetchParams = {};
  for (const [key, value] of Object.entries(queryParams)) {
    // qs will gleefully stringify null and undefined values as `key=` if you leave the key in place.
    // For our implementation, we never want to send the empty key to the server in the query, so
    // skip any keys that have such a value.
    if (value == null) continue;

    normalized[key] = Array.isArray(value)
      ? ([...value].sort() as FetchParamValue[] | FetchParams[])
      : value instanceof Date
      ? value.toISOString()
      : value;
  }

  const query = qs.stringify(normalizeArrayQueryKeys(normalized), {
    arrayFormat: "indices",
    sort: (a, b) => a.localeCompare(b)
  });
  if (query.length === 0) return query;
  return `?${replaceEmptyBrackets ? query.replace(/%5B%5D/g, "") : query}`;
};

const getStablePathAndQuery = (url: string, queryParams: FetchParams = {}, pathParams: FetchParams = {}) => {
  const query = getStableQuery(queryParams, false);
  return `${url.replace(/\{\w*}/g, key => pathParams[key.slice(1, -1)] as string)}${query}`;
};

export const getStableIndexPath = (url: string, variables: RequestVariables) => {
  // Some query params get specified as a single indexed key like `page[number]`, and some get
  // specified as a complex object like `sideloads: [{ entity: "sites", pageSize: 5 }]`, and running
  // what we get through qs stringify / parse will normalize it.
  const normalizedQuery = qs.parse(qs.stringify(normalizeArrayQueryKeys(variables.queryParams as FetchParams)), {
    arrayLimit: 1000
  });
  const queryKeys = Object.keys(normalizedQuery);
  const pageNumber = Number(queryKeys.includes("page") ? (normalizedQuery.page as ParsedQs).number : 1);
  if (queryKeys.includes("page") && (normalizedQuery.page as ParsedQs).number != null) {
    delete (normalizedQuery.page as ParsedQs).number;
  }
  if (queryKeys.includes("sideloads")) {
    delete normalizedQuery.sideloads;
  }

  return { stableUrl: getStablePathAndQuery(url, normalizedQuery as FetchParams, variables.pathParams), pageNumber };
};

export const resolveUrl = <TQueryParams extends {}, TPathParams extends {}>(
  url: string,
  { queryParams, pathParams }: UrlVariables<TQueryParams, TPathParams> = {}
) => `${getBaseUrl(url)}${getStablePathAndQuery(url, queryParams, pathParams)}`;

export type UrlVariables<TQueryParams extends {}, TPathParams extends {}> = {
  queryParams?: TQueryParams;
  pathParams?: TPathParams;
};
export type RequestVariables<
  TQueryParams extends {} = {},
  TPathParams extends {} = {},
  TBody extends {} | FormData | undefined | null = {}
> = UrlVariables<TQueryParams, TPathParams> & { body?: TBody };
export type WithFormData<Attributes> = Attributes & { formData: FormData };

type RequestBody = {
  data?: { type: ResourceType; attributes?: Dictionary<unknown> };
};

// After this long, a file download falls back to the direct link instead of waiting on the blob.
const FILE_DOWNLOAD_TIMEOUT = 2 * 60 * 1000; // in ms

/**
 * Returns the file name for a download URL: the decoded last path segment, without the query string.
 * Presigned URLs carry the signature and credentials in the query, so it must not be part of the name.
 * @param url Absolute URL of the file to download
 * @returns The file name, or undefined when the URL path has no segment to use
 */
const getFileNameFromUrl = (url: string): string | undefined => {
  const lastSegment = new URL(url).pathname.split("/").pop();
  if (lastSegment == null || lastSegment === "") return undefined;
  return decodeURIComponent(lastSegment);
};

export class V3ApiEndpoint<
  TResponse = unknown,
  TError extends ErrorPayload | undefined = ErrorPayload,
  TVariables extends RequestVariables = RequestVariables,
  THeaders extends {} = {}
> {
  constructor(readonly url: string, readonly method: Method) {}

  fetch(variables: TVariables, headers?: THeaders) {
    if (isPending(this.method, resolveUrl(this.url, variables))) {
      // Ignore requests to issue an API request that is in progress or has failed without a cache
      // clear.
      return;
    }

    // The promise is ignored on purpose. Further progress of the request is tracked through redux.
    this.executeRequest(variables, headers).then(
      () => undefined,
      () => undefined
    );
  }

  async fetchAwait(variables: TVariables, headers?: THeaders): Promise<TResponse> {
    const failure = this.fetchFailedSelector(variables)(ApiSlice.currentState);

    if (failure != null) {
      this.clearPending(variables);
    }

    return await this.executeRequest(variables, headers);
  }

  /**
   * Provides a way to execute create requests in parallel. Important things to note:
   *  - This method ignores the pending store when dispatching the request. This means that the
   *    selectors provided on V3ApiEndpoint are not useful for these requests because if multiple
   *    requests are in flight at once, they will overwrite each other's state in the pending store
   *  - This method will throw an error without executing the request if it is used with an endpoint
   *    that uses a method other than POST
   *  - Most endpoints should be using the fetch() method above via the apiConnectionFactory. This
   *    approach is _only_ meant to be used for endpoints that support multiple in flight requests
   *    at the same time (like media upload) and ignore the protections built into the pending request
   *    store in Redux.
   *  - The response payload from this request will be returned from this method (and errors will be
   *    thrown). The resources returned will also be stored in the redux store as usual, and may be
   *    accessed by other connections.
   */
  async fetchParallel(variables: TVariables, headers?: THeaders): Promise<TResponse> {
    if (this.method !== "POST" && this.method !== "PUT" && !this.url.includes("delayedJobs")) {
      throw new Error("fetchParallel may only be used with create and sync endpoints or delayed jobs");
    }
    return await this.executeRequest(variables, headers);
  }

  /**
   * A utility to get a file from a backend endpoint. These endpoints are expected to generate
   * either a non-JSON content type that will be downloaded as a blob or a single FileDownloadDto in
   * eventual response. Supports delayed job handling.
   */
  async downloadFile(variables: TVariables, { defaultFileName, acknowledgeDelayedJob }: DownloadFileOptions = {}) {
    const { url, body, requestHeaders } = this.prepareRequest(variables);
    const response = await fetch(url, { method: this.method, body, headers: requestHeaders });

    if (!response.ok) {
      throw await response.json();
    }

    const type = response.headers.get("content-type");
    if (type == null) {
      throw new Error("No content type found");
    }

    if (type.includes("json")) {
      let responsePayload = await response.json();
      if (isPendingError(responsePayload)) throw responsePayload;

      if (
        !url.includes("jobs/v3/delayedJobs") &&
        responsePayload?.data?.attributes?.uuid != null &&
        responsePayload?.data?.type == "delayedJobs"
      ) {
        const delayedJobId = responsePayload.data.attributes.uuid as string;
        const isAcknowledged = responsePayload.data.attributes.isAcknowledged as boolean | null;
        try {
          responsePayload = await processDelayedJob<JsonApiDocument>(delayedJobId);
        } finally {
          if (acknowledgeDelayedJob !== false && isAcknowledged !== true) {
            const { acknowledgeJobs } = await import("@/connections/DelayedJob");
            acknowledgeJobs([delayedJobId]);
          }
        }
      }

      const { data } = responsePayload as JsonApiDocument;
      if (data == null || Array.isArray(data) || data.type !== "fileDownloads") {
        throw new Error("Unexpected response format for file download");
      }

      // avoid importing the FileDownloadDto due to circular dependency
      const downloadUrl = data.attributes.url as string;
      const fileName = getFileNameFromUrl(downloadUrl) ?? defaultFileName;
      // Fetching the file and saving it as a local blob (the same way polygon downloads work) means
      // the caller's promise only resolves once the file is in hand, and avoids Safari's "allow
      // downloads" prompt for a cross-origin link clicked outside a user gesture.
      try {
        const fileResponse = await fetch(downloadUrl, { signal: AbortSignal.timeout(FILE_DOWNLOAD_TIMEOUT) });
        if (!fileResponse.ok) throw new Error(`File download failed with status ${fileResponse.status}`);
        await downloadFileBlob(await fileResponse.blob(), fileName);
      } catch (error) {
        Log.warn("Unable to fetch file download as blob, falling back to direct link", error);
        downloadFileUrl(downloadUrl, fileName);
      }
      return;
    }

    const disposition = response.headers.get("content-disposition");
    const fileName =
      disposition == null
        ? undefined
        : decodeURIComponent(disposition.split("filename=")[1].split(";")[0].replace(/['"]/g, ""));

    await downloadFileBlob(await response.blob(), fileName ?? defaultFileName);
  }

  clearPending(variables: TVariables) {
    ApiSlice.clearPending(resolveUrl(this.url, variables), this.method);
  }

  isFetchingSelector(variables: Omit<RequestVariables, "body">) {
    const fullUrl = resolveUrl(this.url, variables);
    return (store: ApiDataStore) => isInProgress(store.meta.pending[this.method.toUpperCase() as Method][fullUrl]);
  }

  fetchFailedSelector(variables: Omit<RequestVariables, "body">) {
    const fullUrl = resolveUrl(this.url, variables);
    return (store: ApiDataStore) => {
      const pending = store.meta.pending[this.method][fullUrl];
      return isErrorState(pending) ? pending : undefined;
    };
  }

  indexMetaSelector(resource: ResourceType, variables: Omit<RequestVariables, "body">) {
    const { stableUrl, pageNumber } = getStableIndexPath(this.url, variables);
    return (store: ApiDataStore) => store.meta.indices[resource][stableUrl]?.[pageNumber];
  }

  completeSelector(variables: Omit<RequestVariables, "body">) {
    const fullUrl = resolveUrl(this.url, variables);
    return (store: ApiDataStore) => {
      const pending = store.meta.pending[this.method][fullUrl];
      return isCompletedCreationState(pending) ? pending : undefined;
    };
  }

  private prepareRequest(variables: TVariables, headers?: THeaders) {
    const url = resolveUrl(this.url, variables);

    // If the attributes of the request body includes a FormData member, stuff the rest of the attributes
    // into the FormData and replace the body with the form data instance.
    if (variables.body != null && (variables.body as RequestBody).data?.attributes?.formData instanceof FormData) {
      const { type, attributes } = (variables.body as RequestBody).data!;
      const { formData, ...otherAttributes } = attributes as { formData: FormData };
      // FormDtoInterceptor handles decoding this into an object that can be validated using the normal
      // class validation mechanic
      formData.append("dto", JSON.stringify({ data: { type, attributes: otherAttributes } }));
      variables.body = formData;
    }

    const requestHeaders: HeadersInit = { ...headers };
    // As the fetch API is being used, when multipart/form-data is specified the Content-Type header
    // must be left off so that the browser can set the correct boundary.
    // https://developer.mozilla.org/en-US/docs/Web/API/FormData/Using_FormData_Objects#sending_files_using_a_formdata_object
    if (!(variables.body instanceof FormData)) requestHeaders["Content-Type"] = "application/json";

    // Note: there's a race condition that I haven't figured out yet: the middleware in apiSlice that
    // sets the access token in localStorage is firing _after_ the action has been merged into the
    // store, which means that the next connections that kick off right away don't have access to
    // the token through the getAccessToken method. So, we grab it from the store instead, which is
    // more reliable in this case.
    const token = Object.values(ApiSlice.currentState.logins)?.[0]?.attributes?.token;
    if (!requestHeaders?.Authorization && token != null) {
      // Always include the JWT access token if we have one.
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    const body =
      variables.body == null
        ? undefined
        : variables.body instanceof FormData
        ? variables.body
        : JSON.stringify(variables.body);

    return { url, body, requestHeaders };
  }

  private async executeRequest(variables: TVariables, headers?: THeaders) {
    const { url, body, requestHeaders } = this.prepareRequest(variables, headers);
    return await dispatchRequest<TResponse>(url, { method: this.method, body, headers: requestHeaders });
  }
}

const isPending = (method: Method, fullUrl: string) => {
  const pending = ApiSlice.currentState.meta.pending[method][fullUrl];
  if (pending == null) return false;

  // Creation endpoints are no longer pending after they succeed and are simply holding the resulting resource ids.
  if (method === "POST" && isObject(pending)) {
    const keys = Object.keys(pending);
    return !(keys.length === 1 && keys[0] === "resourceIds");
  }

  return true;
};

const isPendingError = (error: any): error is PendingError => {
  if (!isObject(error) || error instanceof Error) return false;
  const pending = error as PendingError;
  return pending.statusCode != null && pending.message != null;
};

// NOTE: logout and selectFirstLogin are provided in this file instead of the Login.ts connection file
// in order to avoid importing anything from connections in this file, which can cause a circular
// dependency resolution problem.

export const logout = (router?: AppRouter) => {
  removeAccessToken();
  // When we log out, remove all cached API resources so that when we log in again, these resources
  // are freshly fetched from the BE.
  if (router == null) {
    ApiSlice.clearApiCache();
  } else {
    return router.push("/auth/login").then(() => {
      ApiSlice.clearApiCache();
    });
  }
};

async function dispatchRequest<TResponse>(url: string, requestInit: RequestInit) {
  const actionPayload = { url, method: requestInit.method as Method };
  ApiSlice.fetchStarting(actionPayload);

  try {
    const response = await fetch(url, requestInit);

    if (!response.ok) {
      if (url.endsWith("users/v3/users/me") && response.status === 401) {
        // If the users/me fetch is unauthorized, our login has timed out and we need to transition
        // to a logged out state.
        logout();
      }

      throw await response.json();
    }

    if (!response.headers.get("content-type")?.includes("json")) {
      // this API integration only supports JSON type responses at the moment.
      throw new Error(`Response type is not JSON [${response.headers.get("content-type")}]`);
    }

    const responsePayload = await response.json();
    if (isPendingError(responsePayload)) throw responsePayload;

    if (
      !url.includes("jobs/v3/delayedJobs") &&
      responsePayload?.data?.attributes?.uuid != null &&
      responsePayload?.data?.type == "delayedJobs"
    ) {
      const delayedPayload = await processDelayedJob<JsonApiDocument>(responsePayload.data.attributes.uuid);
      ApiSlice.fetchSucceeded({ ...actionPayload, document: delayedPayload });
      return delayedPayload as TResponse;
    }

    ApiSlice.fetchSucceeded({ ...actionPayload, document: responsePayload });
    return responsePayload as TResponse;
  } catch (e) {
    if (isPendingError(e)) {
      // This was an error response from the server
      ApiSlice.fetchFailed({ ...actionPayload, error: e });
      throw e;
    }

    Log.error("Unexpected API fetch failure", e);
    const error = { statusCode: -1, message: e instanceof Error ? `Network error (${e.message})` : "Network error" };
    ApiSlice.fetchFailed({ ...actionPayload, error });
    throw error;
  }
}

const JOB_POLL_TIMEOUT = 500; // in ms

// JobResponse and the async import below are here to avoid a circular import dependency
type JobResponse = {
  data: {
    id: string;
    attributes: {
      status: "pending" | "failed" | "succeeded";
      statusCode: number | null;
      payload: Record<string, any> | null;
      isAcknowledged: boolean | null;
    };
  };
};

async function loadJob(delayedJobId: string, retries = 3, signal: AbortSignal | undefined): Promise<JobResponse> {
  try {
    const { delayedJobsFind } = await import("@/generated/v3/jobService/jobServiceComponents");
    return (await delayedJobsFind.fetchParallel({ pathParams: { uuid: delayedJobId } })) as JobResponse;
  } catch (error: unknown) {
    Log.error("Delayed Job Fetch error", error);

    if (typeof error === "object" && error !== null) {
      const errorMessage = (error as { message?: string }).message ?? "";
      const statusCode = (error as { statusCode?: number }).statusCode ?? -1;

      const isNetworkError = errorMessage.includes("network changed") || errorMessage.includes("Failed to fetch");

      // When requesting the job status from the server, a 502 Bad Gateway error may occur. This error should be temporary,
      // retrying the request after a short delay might return the correct response.
      // If the server responds with a 502 status and there are remaining retries, then try to reload the job status.
      if ((isNetworkError || statusCode === -1 || statusCode === 401 || statusCode === 502) && retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 4 * JOB_POLL_TIMEOUT));
        return loadJob(delayedJobId, retries - 1, signal);
      }
    }

    throw error;
  }
}

export async function processDelayedJob<TData>(delayedJobId: string, signal?: AbortSignal) {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  const accessToken = typeof window !== "undefined" && getAccessToken();
  if (accessToken != null) headers.Authorization = `Bearer ${accessToken}`;

  let jobResult: JobResponse;
  for (
    jobResult = await loadJob(delayedJobId, 3, signal);
    jobResult.data?.attributes?.status === "pending";
    jobResult = await loadJob(delayedJobId, 3, signal)
  ) {
    if (signal?.aborted) throw new Error("Aborted");
    await new Promise(resolve => setTimeout(resolve, JOB_POLL_TIMEOUT));
  }

  const { status, statusCode, payload, isAcknowledged } = jobResult.data!.attributes!;
  if (isAcknowledged) ApiSlice.pruneCache("delayedJobs", [jobResult.data!.id!]);
  if (status === "failed") throw { statusCode, ...payload };

  return payload as TData;
}
