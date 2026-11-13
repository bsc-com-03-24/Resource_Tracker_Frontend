// Compatibility wrapper for older callers. The canonical request API owns
// DTO validation, pagination, and response mapping.
import { getRequests } from './requestsApi';

export async function getBackendRequests() {
  return getRequests();
}
