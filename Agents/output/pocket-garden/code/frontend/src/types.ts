export type PlantType = 'sunflower' | 'cactus' | 'tulip';

export type PlantStage = 'Seed' | 'Sprout' | 'Bud' | 'Bloom';

export interface Plant {
  id: number;
  name: string;
  type: PlantType;
  stage: PlantStage;
}

export interface GardenResponse {
  plants: Plant[];
  harvest_count: number;
}