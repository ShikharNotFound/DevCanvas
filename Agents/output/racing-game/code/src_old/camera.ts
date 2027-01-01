import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { GameState, ProjectedSegment } from './types';
import { buildTrack, getSegmentAt } from './track';

const SEGMENT_LENGTH = 200;
const DRAW_DISTANCE = 300;
const CAMERA_HEIGHT = 1000;
const ROAD_WIDTH = 2000;

export function computeProjection(state: GameState): { segments: ProjectedSegment[]; horizonY: number } {
  const track = buildTrack();
  const playerPos = state.player.position;
  const startSegmentIndex = Math.floor(playerPos / SEGMENT_LENGTH);

  const playerSegment = getSegmentAt(track, playerPos);
  const playerPercent = (playerPos % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const nextPlayerSegment = getSegmentAt(track, playerPos + SEGMENT_LENGTH);
  
  const playerElevation = playerSegment.elevation + (nextPlayerSegment.elevation - playerSegment.elevation) * playerPercent;
  const cameraHeight = CAMERA_HEIGHT + playerElevation;
  const cameraZ = playerPos;
  const cameraX = state.player.offset * ROAD_WIDTH;

  const projected: ProjectedSegment[] = [];
  const points: Array<{ x: number; y: number; w: number; scale: number; curveX: number; elevationY: number }> = [];

  let x = 0;
  let dx = 0;

  for (let i = 0; i <= DRAW_DISTANCE; i++) {
    const segmentIndex = (startSegmentIndex + i) % track.length;
    const segment = track[segmentIndex];

    const segmentZ = (startSegmentIndex + i) * SEGMENT_LENGTH;
    const relativeZ = segmentZ - cameraZ;

    const curve = segment.curve;
    dx += curve * 2;
    x += dx;

    const elevation = segment.elevation;

    const scale = (CANVAS_HEIGHT / 2) / Math.max(1, relativeZ);

    const worldX = x - cameraX;
    const worldY = elevation - cameraHeight;

    const screenX = Math.round((CANVAS_WIDTH / 2) + (scale * worldX));
    const screenY = Math.round((CANVAS_HEIGHT / 2) - (scale * worldY));
    const screenW = Math.round(scale * ROAD_WIDTH);

    points.push({
      x: screenX,
      y: screenY,
      w: screenW,
      scale: scale,
      curveX: x,
      elevationY: elevation
    });
  }

  for (let i = 0; i < DRAW_DISTANCE; i++) {
    const segmentIndex = (startSegmentIndex + i) % track.length;
    const segment = track[segmentIndex];

    const p1 = points[i];
    const p2 = points[i + 1];

    projected.push({
      segment,
      p1: { x: p1.x, y: p1.y, w: p1.w },
      p2: { x: p2.x, y: p2.y, w: p2.w }
    });
  }

  const horizonY = points[points.length - 1].y;

  return {
    segments: projected,
    horizonY: horizonY
  };
}