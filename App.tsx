import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './screens/HomeScreen';
import StatsScreen from './screens/StatsScreen';

export type RootStackParamList = {
  Home: undefined;
  Stats: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: '팁 기록 앱' }} />
        <Stack.Screen name="Stats" component={StatsScreen} options={{ title: '📊 통계 보기' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
