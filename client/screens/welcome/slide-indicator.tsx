/** The three dots under the slides. Decorative: the slides are the content. */
export function SlideIndicator() {
  return (
    <div aria-hidden="true" class="start-screen__slide-indicator">
      <span
        data-index="1"
        class="start-screen__slide-count"
        style="--grid-column: 1"
      ></span>
      <span
        data-index="2"
        class="start-screen__slide-count"
        style="--grid-column: 2"
      ></span>
      <span
        data-index="3"
        class="start-screen__slide-count"
        style="--grid-column: 3"
      ></span>
    </div>
  );
}
