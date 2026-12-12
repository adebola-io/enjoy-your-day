import { Button } from '#/components/button';
import { PadLockIcon } from '#/components/icons/padlock';
import type { Cell } from 'retend';
import classes from './confirm-drawer.module.css';

interface SavePromptProps {
  onConfirm: () => void;
}

/** Asks for confirmation, since the plan cannot change once it is set. */
export function SavePrompt(props: SavePromptProps) {
  const { onConfirm } = props;
  return (
    <>
      <PadLockIcon class={classes.padlock} />
      <h2 class={classes.heading}>Almost There...</h2>
      <p class={classes.text}>
        Once set, these goals cannot be changed until the day is over. Are you
        ready?
      </p>
      <Button variant="secondary" rounded onClick={onConfirm}>
        Yes
      </Button>
    </>
  );
}

interface SaveErrorProps {
  message: Cell<string>;
  onRetry: () => void;
}

/** Shown when the plan could not be saved. */
export function SaveError(props: SaveErrorProps) {
  const { message, onRetry } = props;
  return (
    <>
      <h2 class={classes.heading}>An Error Occurred.</h2>
      <p class={classes.text}>{message}</p>
      <Button variant="secondary" rounded onClick={onRetry}>
        Try Again
      </Button>
    </>
  );
}
