/**
 * @file visibility.client.ts
 * @description Internal HTTP client for the User Service Visibility API.
 * Used by Insights Service to resolve workspace visibility.
 * Communicates using service-to-service machine JWT authentication.
 */

import {
  MachineTokenClient,
  ServiceClient,
  VisibilityContext,
} from '@discover-cloud/shared';

/**
 * Response shape from User Service Visibility API.
 */
interface VisibilityResponse {
  success: boolean;
  data: VisibilityContext;
  meta: {
    requestId: string;
    timestamp: string;
  };
}

/**
 * Internal client for User Service communication.
 */
export class VisibilityClient {
  constructor(
    private readonly client: ServiceClient,
    private readonly tokenClient: MachineTokenClient,
  ) { }

  /**
   * Resolves the visibility boundary for a workspace.
   *
   * Calls:
   * GET /internal/v1/workspaces/:workspaceId/visibility
   *
   * @param workspaceId Workspace identifier.
   * @returns VisibilityContext
   */
  public async getVisibility(workspaceId: string): Promise<VisibilityContext> {
    const token = await this.tokenClient.getToken();

    const response = await this.client.get<VisibilityResponse>(
      `/internal/v1/workspaces/${workspaceId}/visibility`,
      {
        Authorization: `Bearer ${token}`,
      },
    );

    return response.data.data;
  }
}