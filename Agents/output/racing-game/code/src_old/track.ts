import { TrackSegment } from './types';

export function buildTrack(): TrackSegment[] {
  const segments: TrackSegment[] = [];
  const totalSegments = 1000;

  for (let i = 0; i < totalSegments; i++) {
    const segment: TrackSegment = {
      index: i,
      curve: 0,
      elevation: 0,
      hasBoost: false,
      hasObstacle: false,
      obstacleSide: 1
    };

    // Curves
    if (i >= 100 && i < 200) {
      segment.curve = 0.5;
    } else if (i >= 300 && i < 400) {
      segment.curve = -0.5;
    } else if (i >= 500 && i < 600) {
      segment.curve = 0.3;
    } else if (i >= 700 && i < 800) {
      segment.curve = -0.3;
    }

    // Elevation
    if (i >= 150 && i < 250) {
      segment.elevation = 0.2;
    } else if (i >= 350 && i < 450) {
      segment.elevation = -0.2;
    } else if (i >= 550 && i < 650) {
      segment.elevation = 0.15;
    } else if (i >= 750 && i < 850) {
      segment.elevation = -0.15;
    }

    // Boost pads
    if (i >= 220 && i < 240) {
      segment.hasBoost = true;
    } else if (i >= 420 && i < 440) {
      segment.hasBoost = true;
    } else if (i >= 620 && i < 640) {
      segment.hasBoost = true;
    } else if (i >= 820 && i < 840) {
      segment.hasBoost = true;
    }

    // Obstacles
    if (i >= 180 && i < 185) {
      segment.hasObstacle = true;
      segment.obstacleSide = 1;
    } else if (i >= 380 && i < 385) {
      segment.hasObstacle = true;
      segment.obstacleSide = -1;
    } else if (i >= 580 && i < 585) {
      segment.hasObstacle = true;
      segment.obstacleSide = 1;
    } else if (i >= 780 && i < 785) {
      segment.hasObstacle = true;
      segment.obstacleSide = -1;
    }

    segments.push(segment);
  }

  return segments;
}

export function getSegmentAt(segments: TrackSegment[], position: number): TrackSegment {
  if (segments.length === 0) {
    return {
      index: 0,
      curve: 0,
      elevation: 0,
      hasBoost: false,
      hasObstacle: false,
      obstacleSide: 1
    };
  }

  const totalSegments = segments.length;
  const normalizedPosition = ((position % totalSegments) + totalSegments) % totalSegments;
  const index = Math.floor(normalizedPosition);

  return segments[index];
}