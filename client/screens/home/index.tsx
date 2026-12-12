import { useAppState } from '#/data/app-state';

import InitialHome from '#/screens/home/home-start-state';
import HomeView from '#/screens/home/home-view';
import { If } from 'retend';

export default function Home() {
  const { hasDailyGoals } = useAppState();
  return If(hasDailyGoals, {
    true: () => <HomeView />,
    false: () => <InitialHome />,
  });
}
