import { ViewLike, type ViewLikeProps } from '../view-like';
import classes from './stack-layer-view.module.css';

export function StackLayerView(props: ViewLikeProps) {
  const { class: className, ...rest } = props;
  return <ViewLike {...rest} class={[classes.stackLayerView, className]} />;
}
