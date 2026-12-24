export interface FolderCycleFrame {
  color: string;
  texture: string;
  pos: string;
  rotate: number;
  scale: number;
  stroke: boolean;
}

/** Exact background colors & carton paper textures of the 7 Work folders */
export const FOLDER_CYCLE_FRAMES: FolderCycleFrame[] = [
  { color: '#EC7448', texture: '/assets/img/carton-1.jpg', pos: '0px 0px', rotate: -1.8, scale: 1.01, stroke: false },   // graphic & brand design
  { color: '#E9F072', texture: '/assets/img/carton-2.jpg', pos: '36px 24px', rotate: 1.6, scale: 1.03, stroke: true },  // welcome hero flood
  { color: '#3B82F6', texture: '/assets/img/carton-3.jpg', pos: '72px 12px', rotate: -1.1, scale: 0.99, stroke: false }, // ui/ux & digital design
  { color: '#FF8A00', texture: '/assets/img/carton-4.jpg', pos: '18px 48px', rotate: 2.0, scale: 1.02, stroke: false },  // motion & animation
  { color: '#FF4D80', texture: '/assets/img/carton-1.jpg', pos: '94px 30px', rotate: -1.6, scale: 1.01, stroke: false }, // art & illustration
  { color: '#14B8A6', texture: '/assets/img/carton-2.jpg', pos: '54px 66px', rotate: 1.2, scale: 0.99, stroke: false },  // experiments & explorations
  { color: '#EC4899', texture: '/assets/img/carton-3.jpg', pos: '12px 84px', rotate: -1.4, scale: 1.02, stroke: false }, // internship projects
];
