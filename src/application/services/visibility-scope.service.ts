import { ResourceQueryScope, VisibilityContext } from '@discover-cloud/shared';
import { VisibilityClient } from '../../infrastructure/clients/visibility.client';

export class VisibilityScopeService {
  constructor(private readonly visibilityClient: VisibilityClient) {}

  public async resolveResourceQueryScope(workspaceId: string): Promise<ResourceQueryScope> {
    const visibility: VisibilityContext = await this.visibilityClient.getVisibility(workspaceId);
    
    return {
      workspaceId: visibility.workspaceId,
      cloudAccountIds: visibility.cloudAccountIds,
      resourceFilter: visibility.resourceFilter,
    };
  }
}
