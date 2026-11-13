import { createRequest } from './requestsApi';
import type { RequestPayload, ResourceRequest } from '@/types/request';

export type BackendRequestInput = RequestPayload;

export function submitBackendRequest(input: BackendRequestInput): Promise<ResourceRequest> {
  return createRequest({ payload: input });
}
