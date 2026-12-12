import { navigationBarLinks, type NavigationLink } from '#/data';
import { useQuery } from '#/library/route-query';
import { vibrate } from '#/library/utils';
import { Cell, For } from 'retend';
import { Link } from 'retend/router';
import classes from './navigation-bar.module.css';

interface NavigationBarProps {
  /** True while a full-screen view covers the bar. */
  covered?: Cell<boolean>;
}

export function NavigationBar(props: NavigationBarProps) {
  const { covered } = props;
  const autoSelectIsOpen = useQuery().has('auto-select');
  const isCovered = Cell.derived(() => {
    return autoSelectIsOpen.get() || (covered?.get() ?? false);
  });
  return (
    <nav
      id="mainNavbar"
      data-auto-select-is-open={autoSelectIsOpen}
      inert={isCovered}
      class={classes.container}
    >
      {For(navigationBarLinks, (link) => (
        <NavigationItem {...link} />
      ))}
    </nav>
  );
}

function NavigationItem(props: NavigationLink) {
  const { path, name, Icon } = props;
  const handleClick = () => vibrate();
  return (
    <Link href={path} class={classes.item} onClick={handleClick}>
      <Icon data-name={name} class={classes.icon} />
      {name}
    </Link>
  );
}
