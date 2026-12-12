import { Button } from '#/components/button';
import { CalendarIcon } from '#/components/icons/calendar';
import MicrochipIcon from '#/components/icons/microchip';
import { SparkleIcon } from '#/components/icons/sparkle';
import classes from './home-start-state.module.css';

export default function InitialHome() {
  return (
    <div data-stagger-children class={classes.noGoalsContainer}>
      <CalendarIcon class={classes.calendarIcon} />
      <h2 class={classes.noGoalsHeading}>What should we do today?</h2>
      <p class={classes.noGoalsText}>
        Set the tone for an interesting day. Choose goals that inspire you, and
        let's make today memorable!
      </p>
      <Button
        href="/home?auto-select&cards-view"
        variant="secondary"
        vibrate
        rounded
        class={classes.button}
      >
        <SparkleIcon class={classes.sparkleIcon} />
        Select for me
      </Button>
      <Button
        href="/home?auto-select&stage=edit"
        variant="primary"
        vibrate
        rounded
        class={classes.button}
      >
        <MicrochipIcon class={classes.sparkleIcon} />
        Create a plan
      </Button>
    </div>
  );
}
