import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#016c2aff', // Menggunakan warna dari palet
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <FontAwesome
              size={28}
              name="home"
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Bulanan',
          tabBarIcon: ({ color }) => (
            <FontAwesome
              size={28}
              name="calendar"
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="weekly"
        options={{
          title: 'Mingguan',
          tabBarIcon: ({ color }) => (
            <FontAwesome
              size={28}
              name="bar-chart"
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Riwayat',
          tabBarIcon: ({ color }) => (
            <FontAwesome
              size={28}
              name="list-alt"
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Tambahan',
          tabBarIcon: ({ color }) => (
            <FontAwesome
              size={28}
              name="plus-circle"
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
