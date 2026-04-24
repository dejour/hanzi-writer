import * as svg from './svgUtils';
import { getPathString } from '../../geometry';
import { ColorObject, Point } from '../../typings/types';
import SVGRenderTarget from './RenderTarget';
import { getEnhancedStrokePathString } from '../strokeEffects';

export type EnhancedStrokeOptions = {
  useEnhancedStroke?: boolean;
  minWidthRatio?: number;
  maxWidthRatio?: number;
  speedSensitivity?: number;
  directionSensitivity?: number;
  taperLength?: number;
};

export type UserStrokeProps = {
  strokeWidth: number;
  strokeColor: ColorObject;
  opacity: number;
  points: Point[];
  enhancedStrokeOptions?: EnhancedStrokeOptions;
};

export default class UserStrokeRenderer {
  _oldProps: UserStrokeProps | undefined = undefined;
  _path: SVGElement | undefined;

  mount(target: SVGRenderTarget) {
    this._path = svg.createElm('path');
    target.svg.appendChild(this._path);
  }

  render(props: UserStrokeProps) {
    if (!this._path || props === this._oldProps) {
      return;
    }
    
    const useEnhanced = props.enhancedStrokeOptions?.useEnhancedStroke;
    const oldUseEnhanced = this._oldProps?.enhancedStrokeOptions?.useEnhancedStroke;
    
    const strokeColorChanged = props.strokeColor !== this._oldProps?.strokeColor;
    const strokeWidthChanged = props.strokeWidth !== this._oldProps?.strokeWidth;
    const enhancedOptionsChanged = 
      JSON.stringify(props.enhancedStrokeOptions) !== JSON.stringify(this._oldProps?.enhancedStrokeOptions);
    const opacityChanged = props.opacity !== this._oldProps?.opacity;
    const pointsChanged = props.points !== this._oldProps?.points;
    const renderModeChanged = useEnhanced !== oldUseEnhanced;

    let shouldUseEnhanced = false;
    let pathString: string | undefined;
    
    if (useEnhanced && props.enhancedStrokeOptions && props.points.length >= 2) {
      pathString = getEnhancedStrokePathString(
        props.points,
        props.strokeWidth,
        props.enhancedStrokeOptions,
      );
      shouldUseEnhanced = pathString.length > 0;
    }
    
    if (!shouldUseEnhanced) {
      pathString = getPathString(props.points);
    }

    if (strokeColorChanged || strokeWidthChanged || enhancedOptionsChanged || renderModeChanged) {
      const { r, g, b, a } = props.strokeColor;
      
      if (shouldUseEnhanced) {
        svg.attrs(this._path, {
          fill: `rgba(${r},${g},${b},${a})`,
          stroke: 'none',
        });
      } else {
        svg.attrs(this._path, {
          fill: 'none',
          stroke: `rgba(${r},${g},${b},${a})`,
          'stroke-width': props.strokeWidth.toString(),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        });
      }
    }
    
    if (opacityChanged) {
      svg.attr(this._path, 'opacity', props.opacity.toString());
    }
    
    if (pointsChanged || enhancedOptionsChanged || renderModeChanged) {
      svg.attr(this._path, 'd', pathString || '');
    }
    
    this._oldProps = props;
  }

  destroy() {
    svg.removeElm(this._path);
  }
}
