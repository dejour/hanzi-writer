import { ColorObject, Point, EnhancedStrokeOptions } from '../../typings/types';
import { drawPath } from './canvasUtils';
import { calculateStrokePointData, generateEnhancedStrokeOutline } from '../strokeEffects';

export default function renderUserStroke(
  ctx: CanvasRenderingContext2D,
  props: {
    opacity: number;
    strokeWidth: number;
    strokeColor: ColorObject;
    points: Point[];
    enhancedStrokeOptions?: EnhancedStrokeOptions;
  },
) {
  if (props.opacity < 0.05) {
    return;
  }
  const { opacity, strokeWidth, strokeColor, points, enhancedStrokeOptions } = props;
  const { r, g, b, a } = strokeColor;

  ctx.save();
  ctx.globalAlpha = opacity;
  
  if (enhancedStrokeOptions?.useEnhancedStroke) {
    const strokeData = calculateStrokePointData(points, strokeWidth, enhancedStrokeOptions);
    const { outlinePoints } = generateEnhancedStrokeOutline(strokeData);
    
    if (outlinePoints.length >= 3) {
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx.beginPath();
      ctx.moveTo(outlinePoints[0].x, outlinePoints[0].y);
      for (let i = 1; i < outlinePoints.length; i++) {
        ctx.lineTo(outlinePoints[i].x, outlinePoints[i].y);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawPath(ctx, points);
  }
  
  ctx.restore();
}
