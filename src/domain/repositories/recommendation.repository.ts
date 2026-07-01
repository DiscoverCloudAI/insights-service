import {
  CreateRecommendationInput,
  Recommendation,
  RecommendationFilters,
  UpdateRecommendationInput,
} from '../models/recommendation.model';

export interface IRecommendationRepository {
  create(input: CreateRecommendationInput): Promise<Recommendation>;

  bulkCreate(inputs: CreateRecommendationInput[]): Promise<number>;

  findMany(
    filters: RecommendationFilters,
    limit?: number,
    offset?: number,
  ): Promise<Recommendation[]>;
  count(filters: RecommendationFilters): Promise<number>;

  findById(id: string): Promise<Recommendation | null>;

  update(id: string, input: UpdateRecommendationInput): Promise<Recommendation>;

  // Mark all OPEN recommendations for a resource as stale
  markStaleByResource(cloudAccountId: string, resourceId: string, staleAt: Date): Promise<number>;

  deleteByCloudAccount(cloudAccountId: string): Promise<number>;
}
