import { CaretRightIcon } from '#/components/icons/caret-right';
import { vibrate } from '#/library/utils';
import type { JSX } from 'retend/jsx-runtime';
import { useRouter } from 'retend/router';
import classes from './back-button.module.css';

export function BackButton(props: JSX.IntrinsicElements['button']) {
  const { class: className, ...rest } = props;
  const router = useRouter();

  const goBack = () => {
    vibrate();
    router.back();
  };

  return (
    <button
      type="button"
      title="Go back"
      onClick={goBack}
      {...rest}
      class={[classes.backButton, className]}
    >
      <CaretRightIcon class={classes.backButtonIcon} />
    </button>
  );
}
