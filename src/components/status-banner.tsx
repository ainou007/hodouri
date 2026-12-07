import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ICON_COLORS } from '@/theme';

export type StatusBannerVariant = 'success' | 'error' | 'warning' | 'info';

interface StatusBannerProps {
  readonly variant: StatusBannerVariant;
  readonly message: string;
  readonly className?: string;
  readonly children?: React.ReactNode;
}

const VARIANT_STYLES: Record<StatusBannerVariant, { container: string; text: string }> = {
  success: {
    container: 'border-success/25 bg-success/10',
    text: 'text-success',
  },
  error: {
    container: 'border-destructive/25 bg-destructive/10',
    text: 'text-destructive',
  },
  warning: {
    container: 'border-warning/30 bg-warning/12',
    text: 'text-warning',
  },
  info: {
    container: 'border-info/25 bg-info/10',
    text: 'text-info',
  },
};

function renderVariantIcon(variant: StatusBannerVariant, isDark: boolean) {
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;
  switch (variant) {
    case 'success':
      return <CheckCircle2 size={18} color={palette.success} />;
    case 'error':
      return <AlertCircle size={18} color={palette.destructive} />;
    case 'warning':
      return <AlertTriangle size={18} color={palette.warning} />;
    case 'info':
      return <Info size={18} color={palette.info} />;
  }
}

export function StatusBanner({
  variant,
  message,
  className,
  children,
}: StatusBannerProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = VARIANT_STYLES[variant];

  return (
    <View
      className={cn(
        'gap-2.5 rounded-xl border px-3.5 py-3',
        styles.container,
        className
      )}>
      <View className="flex-row items-start gap-2.5">
        <View className="mt-0.5">{renderVariantIcon(variant, isDark)}</View>
        <Text variant="small" className={cn('flex-1 leading-5', styles.text)}>
          {message}
        </Text>
      </View>
      {children}
    </View>
  );
}
