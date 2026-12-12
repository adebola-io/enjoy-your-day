import FontIcon from '#/components/icons/font';
import PaletteIcon from '#/components/icons/palette';
import { PillRadioList } from '#/components/pill-radio-list';
import { SettingsItemList } from '#/components/settings-item';
import { StackLayerView } from '#/components/stack-layer-view';
import { useAppState } from '#/data/app-state';
import type { FontFamily, ThemeColor } from '#/data/state';
import { useQuery } from '#/library/route-query';
import { FontPillItem, ThemePillItem } from './pill-items';

const themes: ThemeColor[] = ['Light', 'Dark', 'System'];
const fonts: FontFamily[] = ['Inter', 'SchibstedGrotesk', 'Cursive', 'System'];

export default function AppearanceLayer() {
  const query = useQuery();
  const isOpen = query.has('level-one', 'appearance');

  return (
    <StackLayerView open={isOpen} content={() => <AppearanceSettings />} />
  );
}

function AppearanceSettings() {
  const { selectedFont, themeColor } = useAppState();

  const selectTheme = (theme: ThemeColor) => themeColor.set(theme);
  const selectFont = (font: FontFamily) => selectedFont.set(font);

  return (
    <SettingsItemList id="appearanceSettings" heading="Appearance" subList>
      <PillRadioList
        name="theme"
        heading="Theme"
        value={themeColor}
        Icon={PaletteIcon}
        items={themes}
        Template={ThemePillItem}
        onValueChange={selectTheme}
      />
      <PillRadioList
        name="font"
        heading="Font"
        value={selectedFont}
        Icon={FontIcon}
        items={fonts}
        Template={FontPillItem}
        onValueChange={selectFont}
      />
    </SettingsItemList>
  );
}
