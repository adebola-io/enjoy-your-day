const ANIMATION_OPTIONS: KeyframeAnimationOptions = {
  duration: 100,
  easing: 'cubic-bezier(.42, 0, .58, 1)',
};

/**
 * Drives the welcome illustration from the horizontal scroll position of the
 * slides. Every animation is paused and scrubbed by setting `currentTime`.
 *
 * @param screen The `#start-screen` element.
 * @param slides The scrolling container of the three slides.
 * @param onSlideChange Called with the 1-based index of the visible slide.
 * @returns A cleanup function that removes the listener and the animations.
 */
export function createStartScreenAnimations(
  screen: HTMLElement,
  slides: HTMLElement,
  onSlideChange: (slide: number) => void
) {
  // The SSG renderer's elements cannot animate; this only runs in browsers.
  if (typeof screen.animate !== 'function') return;

  const find = (selector: string) => screen.querySelector(selector);
  const rectangle = find('.container-rectangle');
  const rectangleBackdrop = find('.rectangle-backdrop');
  const line1 = find('.illustration__line-1');
  const line2 = find('.illustration__line-2');
  const leftStar = find('.illustration__left-star');
  const rightStar = find('.illustration__right-star');
  const sun = find('.illustration__sun');
  const [slide1, slide2, slide3] = Array.from(slides.children);
  if (
    !rectangle ||
    !rectangleBackdrop ||
    !line1 ||
    !line2 ||
    !leftStar ||
    !rightStar ||
    !sun ||
    !slide1 ||
    !slide2 ||
    !slide3
  ) {
    return;
  }

  const initial = {};
  const overall = [
    slide1.animate(
      [initial, { opacity: '0', offset: 0.2 }, { opacity: '0', offset: 1 }],
      ANIMATION_OPTIONS
    ),
    slide2.animate(
      [{ opacity: '0' }, { opacity: '1' }, { opacity: '0' }],
      ANIMATION_OPTIONS
    ),
    slide3.animate(
      [{ opacity: '0' }, { opacity: '0' }, { opacity: '1' }],
      ANIMATION_OPTIONS
    ),
    rectangle.animate(
      [
        initial,
        {
          width: '77.6%',
          height: '77.6%',
          strokeWidth: '8',
          rx: '20%',
          x: '12%',
          y: '12%',
          rotate: '0deg',
        },
        {
          width: '75.2%',
          height: '74.3%',
          strokeWidth: '7.59',
          rx: '13.8%',
          x: '10%',
          y: '27%',
          rotate: '-8deg',
        },
      ],
      ANIMATION_OPTIONS
    ),
    rectangleBackdrop.animate(
      [
        initial,
        {
          width: '77.6%',
          height: '77.6%',
          x: '4%',
          y: '20%',
          rx: '20%',
          opacity: '1',
          rotate: '0deg',
        },
        {
          width: '75.2%',
          height: '74.3%',
          strokeWidth: '7.59',
          rx: '13.8%',
          x: '10%',
          y: '27%',
          rotate: '-8deg',
          opacity: '0',
        },
      ],
      ANIMATION_OPTIONS
    ),
    line1.animate(
      [
        { width: '5.65%', x: '20.5%', opacity: '0' },
        {
          width: '26.65%',
          x: '48.5%',
          y: '35.5%',
          height: '6.34%',
          rotate: '0deg',
          opacity: '1',
          rx: '4%',
        },
        {
          width: '6%',
          x: '30%',
          y: '47%',
          height: '12%',
          rotate: '-9deg',
          rx: '3%',
        },
      ],
      ANIMATION_OPTIONS
    ),
    line2.animate(
      [
        { width: '5.65%', x: '20.5%', opacity: '0' },
        {
          width: '26.65%',
          x: '48.5%',
          y: '62.5%',
          height: '6.34%',
          rotate: '0deg',
          opacity: '1',
          rx: '4%',
        },
        {
          width: '6%',
          x: '56.25%',
          height: '12%',
          y: '47%',
          rotate: '-9deg',
          rx: '3%',
        },
      ],
      ANIMATION_OPTIONS
    ),
  ];

  const firstSlide = [
    leftStar.animate([initial, { translate: '50% 50%' }], ANIMATION_OPTIONS),
    rightStar.animate([initial, { translate: '-50% -50%' }], ANIMATION_OPTIONS),
    sun.animate(
      [
        initial,
        { translate: '50%', rotate: '45deg', scale: '0.5', opacity: '0' },
      ],
      ANIMATION_OPTIONS
    ),
  ];

  const all = [...overall, ...firstSlide];
  for (const animation of all) animation.pause();

  let current = 1;
  const onScroll = () => {
    const { scrollWidth, scrollLeft } = slides;
    if (scrollWidth === 0) return;
    const overallPercent = scrollLeft / scrollWidth;
    const firstSlidePercent = scrollLeft / (scrollWidth / 3);
    for (const animation of overall) {
      animation.currentTime = overallPercent * 150;
    }
    for (const animation of firstSlide) {
      animation.currentTime = firstSlidePercent * 100;
    }

    const slide = Math.round(overallPercent * 3) + 1;
    if (slide === current) return;
    current = slide;
    onSlideChange(slide);
  };

  slides.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    slides.removeEventListener('scroll', onScroll);
    for (const animation of all) animation.cancel();
  };
}
