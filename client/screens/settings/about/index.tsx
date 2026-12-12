import { SettingsItemList } from '#/components/settings-item';
import { StackLayerView } from '#/components/stack-layer-view';
import { useQuery } from '#/library/route-query';

const paragraphStyle = { marginInline: 'var(--side-padding)' };

export default function AboutLayer() {
  const query = useQuery();
  return (
    <StackLayerView
      open={query.has('level-one', 'about')}
      content={() => (
        <SettingsItemList heading="About" subList>
          <br />
          <p style={paragraphStyle}>
            This page is a work in progress. Please check back later.
          </p>
        </SettingsItemList>
      )}
    />
  );
}
