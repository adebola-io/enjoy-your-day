import { BottomDrawer } from '#/components/bottom-drawer';
import { Button } from '#/components/button';
import type { IconProps } from '#/components/icons/props';
import { getInstallInstructions } from '#/data/install-instructions';
import { useQuery } from '#/library/route-query';
import { Cell, For, If } from 'retend';
import type { JSX } from 'retend/jsx-runtime';
import classes from './nested-drawer.module.css';

interface InstallInstructionsDrawerProps {
  shrinkTarget?: string | string[];
  children?: JSX.Children;
}

export const installInstructionsDrawerQuery = 'nested-install-prompt-drawer';

const toggleNestedDrawerAttribute = (value: boolean) => {
  document.body.toggleAttribute('data-nested-drawer-is-open', value);
};

export function InstallationInstructionsDrawer(
  props: InstallInstructionsDrawerProps
) {
  const { shrinkTarget, children } = props;
  const query = useQuery();
  const isOpen = query.has(installInstructionsDrawerQuery);
  const instructions = Cell.derivedAsync(() => getInstallInstructions());

  const closeDrawer = () => query.remove(installInstructionsDrawerQuery);

  isOpen.runAndListen(toggleNestedDrawerAttribute);

  return If(instructions, (details) => (
    <BottomDrawer
      shrinkTarget={shrinkTarget}
      open={isOpen}
      class={classes.nestedDrawer}
      onClose={closeDrawer}
      onBeforeClose={toggleNestedDrawerAttribute}
    >
      <h3 class={classes.heading}>Install with {details.name}.</h3>
      {children}
      <p class={classes.paragraph}>
        Follow these steps to install Enjoy Your Day:
      </p>
      <ol>
        {For(details.instructions, (instruction) => (
          <ListItem Icon={instruction.icon} text={instruction.title} />
        ))}
      </ol>
      <Button
        variant="secondary"
        rounded
        vibrate
        class={classes.closeButton}
        onClick={closeDrawer}
      >
        Close
      </Button>
    </BottomDrawer>
  ));
}

interface ListItemProps {
  Icon: (props: IconProps) => JSX.Template;
  text: string;
}

function ListItem(props: ListItemProps) {
  const { Icon, text } = props;
  return (
    <li class={classes.listItem}>
      <Icon class={classes.listItemIcon} />
      {text}
    </li>
  );
}
