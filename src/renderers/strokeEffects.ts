import { Point } from '../typings/types';
import { distance, subtract, magnitude } from '../geometry';

export type StrokePointData = {
  point: Point;
  width: number;
  angle: number;
};

export type EnhancedStrokeData = {
  outlinePoints: Point[];
  centerPoints: Point[];
};

const DEFAULT_MIN_WIDTH_RATIO = 0.6;
const DEFAULT_MAX_WIDTH_RATIO = 2.5;
const DEFAULT_SPEED_SENSITIVITY = 0.3;
const DEFAULT_DIRECTION_SENSITIVITY = 0.4;
const DEFAULT_TAPER_LENGTH = 0.1;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const normalizeAngle = (angle: number) => {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle < -Math.PI) angle += 2 * Math.PI;
  return angle;
};

const getPerpendicularVector = (angle: number, length: number): Point => ({
  x: Math.cos(angle + Math.PI / 2) * length,
  y: Math.sin(angle + Math.PI / 2) * length,
});

const smoothPoints = (points: Point[], windowSize: number = 3): Point[] => {
  if (points.length < 3) return points;
  
  const smoothed: Point[] = [];
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < points.length; i++) {
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    
    for (let j = Math.max(0, i - halfWindow); j <= Math.min(points.length - 1, i + halfWindow); j++) {
      sumX += points[j].x;
      sumY += points[j].y;
      count++;
    }
    
    smoothed.push({
      x: sumX / count,
      y: sumY / count,
    });
  }
  
  return smoothed;
};

export const calculateStrokePointData = (
  points: Point[],
  baseWidth: number,
  options: {
    minWidthRatio?: number;
    maxWidthRatio?: number;
    speedSensitivity?: number;
    directionSensitivity?: number;
    taperLength?: number;
  } = {},
): StrokePointData[] => {
  if (points.length < 2) {
    return points.map(point => ({
      point,
      width: baseWidth,
      angle: 0,
    }));
  }
  
  const {
    minWidthRatio = DEFAULT_MIN_WIDTH_RATIO,
    maxWidthRatio = DEFAULT_MAX_WIDTH_RATIO,
    speedSensitivity = DEFAULT_SPEED_SENSITIVITY,
    directionSensitivity = DEFAULT_DIRECTION_SENSITIVITY,
    taperLength = DEFAULT_TAPER_LENGTH,
  } = options;
  
  const minWidth = baseWidth * minWidthRatio;
  const maxWidth = baseWidth * maxWidthRatio;
  
  const smoothedPoints = smoothPoints(points);
  const totalLength = calculateStrokeLength(smoothedPoints);
  const taperStartLength = totalLength * (1 - taperLength);
  
  const strokeData: StrokePointData[] = [];
  let accumulatedLength = 0;
  
  for (let i = 0; i < smoothedPoints.length; i++) {
    const currentPoint = smoothedPoints[i];
    let angle = 0;
    let speedFactor = 1;
    let directionFactor = 1;
    
    if (i === 0) {
      const nextPoint = smoothedPoints[1];
      const direction = subtract(nextPoint, currentPoint);
      angle = Math.atan2(direction.y, direction.x);
      
      const dist = distance(currentPoint, nextPoint);
      speedFactor = calculateSpeedFactor(dist, baseWidth, speedSensitivity, minWidth, maxWidth);
    } else if (i === smoothedPoints.length - 1) {
      const prevPoint = smoothedPoints[i - 1];
      const direction = subtract(currentPoint, prevPoint);
      angle = Math.atan2(direction.y, direction.x);
      
      const dist = distance(prevPoint, currentPoint);
      speedFactor = calculateSpeedFactor(dist, baseWidth, speedSensitivity, minWidth, maxWidth);
    } else {
      const prevPoint = smoothedPoints[i - 1];
      const nextPoint = smoothedPoints[i + 1];
      
      const prevDirection = subtract(currentPoint, prevPoint);
      const nextDirection = subtract(nextPoint, currentPoint);
      
      const prevAngle = Math.atan2(prevDirection.y, prevDirection.x);
      const nextAngle = Math.atan2(nextDirection.y, nextDirection.x);
      
      const avgSin = (Math.sin(prevAngle) + Math.sin(nextAngle)) / 2;
      const avgCos = (Math.cos(prevAngle) + Math.cos(nextAngle)) / 2;
      
      if (Math.abs(avgSin) < 0.001 && Math.abs(avgCos) < 0.001) {
        angle = prevAngle;
      } else {
        angle = Math.atan2(avgSin, avgCos);
      }
      
      const distToPrev = distance(currentPoint, prevPoint);
      const distToNext = distance(currentPoint, nextPoint);
      const avgDist = (distToPrev + distToNext) / 2;
      
      speedFactor = calculateSpeedFactor(avgDist, baseWidth, speedSensitivity, minWidth, maxWidth);
      directionFactor = calculateDirectionFactor(
        prevAngle,
        nextAngle,
        directionSensitivity,
        minWidth,
        maxWidth,
      );
    }
    
    let width = baseWidth * speedFactor * directionFactor;
    width = clamp(width, minWidth, maxWidth);
    
    if (i < 2) {
      const taperRatio = i / 2;
      width = lerp(minWidth * 0.8, width, taperRatio);
    }
    
    if (accumulatedLength > taperStartLength) {
      const taperProgress = (accumulatedLength - taperStartLength) / (totalLength - taperStartLength + 0.001);
      const taperRatio = 1 - taperProgress;
      width = lerp(minWidth * 0.7, width, taperRatio);
    }
    
    strokeData.push({
      point: currentPoint,
      width,
      angle,
    });
    
    if (i < smoothedPoints.length - 1) {
      accumulatedLength += distance(currentPoint, smoothedPoints[i + 1]);
    }
  }
  
  return strokeData;
};

const calculateStrokeLength = (points: Point[]): number => {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += distance(points[i - 1], points[i]);
  }
  return length;
};

const calculateSpeedFactor = (
  distance: number,
  baseWidth: number,
  sensitivity: number,
  minWidth: number,
  maxWidth: number,
): number => {
  const normalizedDist = distance / (baseWidth * 3);
  const clampedDist = Math.min(normalizedDist, 1);
  const factor = 1 + sensitivity * (1 - clampedDist);
  return clamp(factor, minWidth / baseWidth, maxWidth / baseWidth);
};

const calculateDirectionFactor = (
  prevAngle: number,
  nextAngle: number,
  sensitivity: number,
  minWidth: number,
  maxWidth: number,
): number => {
  let angleDiff = Math.abs(normalizeAngle(prevAngle - nextAngle));
  const normalizedDiff = angleDiff / Math.PI;
  const factor = 1 + sensitivity * normalizedDiff;
  return clamp(factor, minWidth / maxWidth, maxWidth / minWidth);
};

export const generateEnhancedStrokeOutline = (
  strokeData: StrokePointData[],
): EnhancedStrokeData => {
  if (strokeData.length < 2) {
    return {
      outlinePoints: [],
      centerPoints: strokeData.map(d => d.point),
    };
  }
  
  const leftPoints: Point[] = [];
  const rightPoints: Point[] = [];
  const centerPoints: Point[] = [];
  
  for (let i = 0; i < strokeData.length; i++) {
    const { point, width, angle } = strokeData[i];
    const halfWidth = width / 2;
    
    const perp = getPerpendicularVector(angle, halfWidth);
    
    leftPoints.push({
      x: point.x - perp.x,
      y: point.y - perp.y,
    });
    
    rightPoints.push({
      x: point.x + perp.x,
      y: point.y + perp.y,
    });
    
    centerPoints.push(point);
  }
  
  const reversedRightPoints = [...rightPoints].reverse();
  
  const outlinePoints = [...leftPoints, ...reversedRightPoints];
  
  if (leftPoints.length > 0) {
    outlinePoints.push(leftPoints[0]);
  }
  
  return {
    outlinePoints,
    centerPoints,
  };
};

export const getEnhancedStrokePathString = (
  points: Point[],
  baseWidth: number,
  options: {
    minWidthRatio?: number;
    maxWidthRatio?: number;
    speedSensitivity?: number;
    directionSensitivity?: number;
    taperLength?: number;
  } = {},
): string => {
  if (points.length < 2) {
    return '';
  }
  
  const strokeData = calculateStrokePointData(points, baseWidth, options);
  const { outlinePoints } = generateEnhancedStrokeOutline(strokeData);
  
  if (outlinePoints.length < 3) {
    return '';
  }
  
  let pathString = `M ${outlinePoints[0].x.toFixed(2)} ${outlinePoints[0].y.toFixed(2)}`;
  
  for (let i = 1; i < outlinePoints.length; i++) {
    pathString += ` L ${outlinePoints[i].x.toFixed(2)} ${outlinePoints[i].y.toFixed(2)}`;
  }
  
  pathString += ' Z';
  
  return pathString;
};
