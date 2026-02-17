
export interface TreatmentPart {
  id: string;
  name: string;
  category: string;
  description: string;
  detailedSpecs: string[];
  stats: {
    cost: number; // in thousands
    efficacy: number; // 0-100
    installTime: number; // in months
    durability: number; // 0-100
    maintenanceFreq: number; // 0-100 (lower is better)
  };
  technicalSummary?: string;
  recommendation?: string;
  /** Optional path to GLB/GLTF model (e.g. /models/clarifier-1.glb). When set, map uses this instead of placeholder geometry. */
  modelPath?: string;
}
