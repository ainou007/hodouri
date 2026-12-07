import { useRouter } from 'expo-router';
import { ArrowLeft, Moon, School, Settings, Sun } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ICON_COLORS } from '@/theme';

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
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;

  return (
    <View className="flex-row items-center justify-between gap-3 pb-1">
      <View className="flex-1 flex-row items-center gap-3">
        {showBack ? (
          <Button
            variant="outline"
            size="icon"
            className="rounded-xl bg-card"
            onPress={() => router.back()}
            accessibilityLabel="Retour">
            <ArrowLeft size={18} color={palette.foreground} />
          </Button>
        ) : (
          <View className="h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
            <School size={21} color={palette.primary} />
          </View>
        )}
        <View className="flex-1">
          <Text variant="large" className="font-bold tracking-tight" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="muted" className="text-xs" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="rounded-xl bg-card"
          onPress={toggleColorScheme}
          accessibilityLabel={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}>
          {isDark ? (
            <Sun size={18} color={palette.warning} />
          ) : (
            <Moon size={18} color={palette.primary} />
          )}
        </Button>

        {showSettings ? (
          <Button
            variant="outline"
            size="icon"
            className="rounded-xl bg-card"
            onPress={() => router.push('/settings')}
            accessibilityLabel="Paramètres et parties prenantes">
            <Settings size={18} color={palette.foreground} />
          </Button>
        ) : null}
      </View>
    </View>
  );
}
