import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/ui/components/TabBar';
import { TABS } from '@/ui/navigation';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, tabBarStyle: { position: 'absolute' } }}>
      {TABS.map((t) => <Tabs.Screen key={t.key} name={t.key} options={{ title: t.label }} />)}
    </Tabs>
  );
}
