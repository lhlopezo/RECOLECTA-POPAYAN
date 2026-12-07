export interface SectorGeometry {
  id: number;
  sectorId: number;
  geometryType: 'Polygon' | 'Point' | string;
  geojson: {
    type: 'Polygon' | 'Point';
    coordinates: number[] | number[][][];
  };
  centroidLat: number;
  centroidLng: number;
  sourceNote: string;
  isDemo: boolean;
  updatedAt: string;
}

export interface NeighborhoodSummary {
  id: number;
  name: string;
  sectorId: number | null;
  communeId: number;
  communeName: string;
  isDemo: boolean;
}

export interface PublicSectorOverview {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isDemo: boolean;
  coverageStatus: 'completa' | 'parcial' | 'sin_cartografia' | string;
  neighborhoods: NeighborhoodSummary[];
  geometry: SectorGeometry | null;
  verifiedScheduleCount: number;
  hasUnverifiedPending: boolean;
}

export interface PublicVerifiedSchedule {
  id: number;
  daysOfWeek: string[];
  daysDisplay: string;
  timeStart: string;
  timeEnd: string;
  recommendations: string;
  updatedAt: string;
  isDemo: boolean;
  routeCode: string;
  routeName: string;
  wasteType: string;
  sourceEntityName: string;
  sourceDocumentTitle: string;
  sourceReferenceUrl: string | null;
  sourceConsultedAt: string;
  sourceUpdatedAt: string;
  sourceNotes: string | null;
  sourceIsDemo: boolean;
  verificationStatus: string;
  verifiedAt: string | null;
  verifiedByName: string | null;
  verificationObservations: string | null;
}

export interface PublicSectorDetail {
  sector: {
    id: number;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
    isDemo: boolean;
    coverageStatus: string;
  };
  neighborhoods: NeighborhoodSummary[];
  geometry: SectorGeometry | null;
  schedules: PublicVerifiedSchedule[];
  hasUnverifiedPending: boolean;
  unverifiedCount: number;
}

export interface SearchResult {
  neighborhoods: Array<{
    type: 'neighborhood';
    neighborhoodId: number;
    neighborhoodName: string;
    communeName: string;
    sectorId: number;
    sectorName: string;
    isDemo: boolean;
  }>;
  sectors: Array<{
    type: 'sector';
    sectorId: number;
    sectorName: string;
    sectorCode: string;
    isDemo: boolean;
  }>;
}

export interface AuthUserProfile {
  id: number;
  uid?: string;
  email: string;
  fullName: string;
  roleName: string;
}

export interface UsabilityEvaluationRecord {
  id: number;
  participantCode: string;
  sectorTested: string | null;
  task1FindSector: boolean;
  task2CheckSchedule: boolean;
  task3IdentifySource: boolean;
  task4InterpretMap: boolean;
  task5UnderstandMissingInfo: boolean;
  errorsCount: number;
  durationSeconds: number;
  easeScore: number;
  comments: string | null;
  createdAt: string;
}
