import { ViewLike, type ViewLikeProps } from '../view-like';
import classes from './immersive-view.module.css';

export function ImmersiveView(props: ViewLikeProps) {
  const { class: className, ...rest } = props;
  return <ViewLike {...rest} class={[classes.immersiveView, className]} />;
}
