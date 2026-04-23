import { counter } from '../../utils';
import * as svg from './svgUtils';
import { extendStart, getPathString } from '../../geometry';
import StrokeRendererBase from '../StrokeRendererBase';
import Stroke from '../../models/Stroke';
import SVGRenderTarget from './RenderTarget';
import { ColorObject, OutlineRenderStyle } from '../../typings/types';

const STROKE_WIDTH = 200;
const SKELETON_STROKE_WIDTH = 8;

type StrokeRenderProps = {
  strokeColor: ColorObject;
  radicalColor: ColorObject | null;
  displayPortion: number;
  opacity: number;
  renderStyle?: OutlineRenderStyle;
};

/** This is a stroke composed of several stroke parts **/
export default class StrokeRenderer extends StrokeRendererBase {
  _oldProps: StrokeRenderProps | undefined = undefined;

  _animationPath: SVGPathElement | undefined;
  _clip: SVGClipPathElement | undefined;
  _strokePath: SVGPathElement | undefined;
  _skeletonPath: SVGPathElement | undefined;

  constructor(stroke: Stroke) {
    super(stroke);
  }

  mount(target: SVGRenderTarget) {
    this._animationPath = svg.createElm('path') as SVGPathElement;
    this._clip = svg.createElm('clipPath') as SVGClipPathElement;
    this._strokePath = svg.createElm('path') as SVGPathElement;
    this._skeletonPath = svg.createElm('path') as SVGPathElement;
    const maskId = `mask-${counter()}`;
    svg.attr(this._clip, 'id', maskId);

    svg.attr(this._strokePath, 'd', this.stroke.path);
    svg.attr(this._skeletonPath, 'd', this.stroke.path);
    this._animationPath.style.opacity = '0';
    this._skeletonPath.style.opacity = '0';
    svg.attr(this._animationPath, 'clip-path', svg.urlIdRef(maskId));

    const extendedMaskPoints = extendStart(this.stroke.points, STROKE_WIDTH / 2);
    svg.attr(this._animationPath, 'd', getPathString(extendedMaskPoints));
    svg.attrs(this._animationPath, {
      stroke: '#FFFFFF',
      'stroke-width': STROKE_WIDTH.toString(),
      fill: 'none',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'miter',
      'stroke-dasharray': `${this._pathLength},${this._pathLength}`,
    });

    svg.attrs(this._skeletonPath, {
      stroke: '#FFFFFF',
      'stroke-width': SKELETON_STROKE_WIDTH.toString(),
      fill: 'none',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });

    this._clip.appendChild(this._strokePath);
    target.defs.appendChild(this._clip);
    target.svg.appendChild(this._animationPath);
    target.svg.appendChild(this._skeletonPath);
    return this;
  }

  render(props: StrokeRenderProps) {
    if (props === this._oldProps || !this._animationPath || !this._skeletonPath) {
      return;
    }

    const { renderStyle = 'solid' } = props;
    const isSkeleton = renderStyle === 'skeleton';

    if (props.displayPortion !== this._oldProps?.displayPortion && !isSkeleton) {
      this._animationPath.style.strokeDashoffset = this._getStrokeDashoffset(
        props.displayPortion,
      ).toString();
    }

    const color = this._getColor(props);
    const colorStr = `rgba(${color.r},${color.g},${color.b},${color.a})`;

    const renderStyleChanged = !this._oldProps || renderStyle !== this._oldProps.renderStyle;

    if (renderStyleChanged || !this._oldProps || color !== this._getColor(this._oldProps)) {
      if (isSkeleton) {
        svg.attrs(this._skeletonPath, { stroke: colorStr });
      } else {
        svg.attrs(this._animationPath, { stroke: colorStr });
      }
    }

    if (renderStyleChanged || props.opacity !== this._oldProps?.opacity) {
      if (isSkeleton) {
        this._skeletonPath.style.opacity = props.opacity.toString();
        this._animationPath.style.opacity = '0';
      } else {
        this._animationPath.style.opacity = props.opacity.toString();
        this._skeletonPath.style.opacity = '0';
      }
    }

    this._oldProps = props;
  }
}
