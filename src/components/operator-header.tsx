import { useRouter } from 'expo-router';
import { ArrowLeft, Moon, School, Settings, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

interface OperatorHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly showBack?: boolean;
  readonly showSettings?: boolean;
}

export function OperatorHeader({
  title,
  subtitle,
  showBack = false,
  showSettings = false,
}: OperatorHeaderProps) {
  const router = useRouter();
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const iconColor = isDark ? '#fafafa' : '#171717';

  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <Button
            variant="outline"
            size="icon"
            onPress={() => router.back()}
            accessibilityLabel="Retour">
            <ArrowLeft size={18} color={iconColor} />
          </Button>
        ) : (
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <School size={20} color={iconColor} />
          </View>
        )}
        <View className="flex-1">
          <Text variant="large" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onPress={toggleColorScheme}
          accessibilityLabel={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}>
          {isDark ? <Sun size={18} color={iconColor} /> : <Moon size={18} color={iconColor} />}
        </Button>

        {showSettings ? (
          <Button
            variant="outline"
            size="icon"
            onPress={() => router.push('/settings')}
            accessibilityLabel="Paramètres et parties prenantes">
            <Settings size={18} color={iconColor} />
          </Button>
        ) : null}
      </View>
    </View>
  );
}
