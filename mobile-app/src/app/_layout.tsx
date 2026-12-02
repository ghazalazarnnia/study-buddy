import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home' }}
      />
      <Tabs.Screen
        name="add-task"
        options={{ title: 'Add Task' }}
      />
      <Tabs.Screen
        name="study-partners"
        options={{ title: 'Study Partners' }}
      />
    </Tabs>
  );
}