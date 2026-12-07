import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Moon, Sparkles, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-between px-6 py-6">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Sparkles size={20} color={isDark ? '#fafafa' : '#171717'} />
            <Text variant="large">Hodouri</Text>
          </View>

          <Button
            variant="outline"
            size="icon"
            onPress={toggleColorScheme}
            accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {isDark ? (
              <Sun size={18} color="#fafafa" />
            ) : (
              <Moon size={18} color="#171717" />
            )}
          </Button>
        </View>

        <Card className="w-full max-w-md self-center">
          <CardHeader>
            <CardTitle>Expo SDK 57 + NativeWind v4</CardTitle>
            <CardDescription>
              Configured with pnpm, TypeScript strict mode, Expo Router, and React Native Reusables.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-3">
            <View className="rounded-lg bg-muted p-3">
              <Text variant="small" className="text-muted-foreground">
                Active color scheme:{' '}
                <Text variant="code">{colorScheme ?? 'light'}</Text>
              </Text>
            </View>
            <Text variant="muted">
              Edit <Text variant="code">src/app/index.tsx</Text> to start building your app.
            </Text>
          </CardContent>
          <CardFooter className="gap-3">
            <Button className="flex-1" onPress={toggleColorScheme}>
              <Text>Toggle Theme</Text>
            </Button>
            <Button variant="secondary" onPress={() => {}}>
              <Text>Get Started</Text>
            </Button>
          </CardFooter>
        </Card>

        <View className="items-center">
          <Text variant="muted">React Native 0.86 · NativeWind 4.2 · RNR</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
