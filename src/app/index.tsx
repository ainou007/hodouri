import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Building2,
  Calendar,
  CheckSquare,
  ChevronRight,
  Database,
  FileText,
  GraduationCap,
  HardDrive,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { StatusBanner } from '@/components/status-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { OPERATOR_MODULES } from '@/constants/stakeholders';
import { useWorkspaceDatabase } from '@/hooks/use-database';
import { ICON_COLORS } from '@/theme';
import type { OperatorModuleId } from '@/types';

function getModuleVisual(id: OperatorModuleId, isDark: boolean) {
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;
  switch (id) {
    case 'attendance':
      return {
        icon: <CheckSquare size={18} color={palette.success} />,
        container: 'bg-success/12 border-success/20',
      };
    case 'students':
      return {
        icon: <GraduationCap size={18} color={palette.primary} />,
        container: 'bg-primary/12 border-primary/20',
      };
    case 'parents':
      return {
        icon: <Users size={18} color={palette.info} />,
        container: 'bg-info/12 border-info/20',
      };
    case 'classes':
      return {
        icon: <Layers size={18} color={palette.warning} />,
        container: 'bg-warning/12 border-warning/20',
      };
    case 'academic_years':
      return {
        icon: <Calendar size={18} color={palette.primary} />,
        container: 'bg-primary/12 border-primary/20',
      };
    case 'justifications':
      return {
        icon: <FileText size={18} color={palette.warning} />,
        container: 'bg-warning/12 border-warning/20',
      };
    case 'reports':
      return {
        icon: <ShieldCheck size={18} color={palette.info} />,
        container: 'bg-info/12 border-info/20',
      };
    case 'backups':
      return {
        icon: <HardDrive size={18} color={palette.muted} />,
        container: 'bg-muted border-border',
      };
  }
}

export default function HomeScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;
  const workspace = useWorkspaceDatabase();
  const { refresh } = workspace;

  useFocusEffect(
    React.useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const schoolName = workspace.schoolProfile?.name ?? 'Établissement non configuré';
  const yearLabel = workspace.currentYear?.name ?? 'Aucune année courante';
  const logoUri = workspace.schoolProfile?.logo_uri ?? null;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-5 py-5 gap-5"
        showsVerticalScrollIndicator={false}>
        <OperatorHeader
          title="Hodouri"
          subtitle="Gestion des absences scolaires"
          showSettings
        />

        <Card className="border-primary/20">
          <CardHeader className="gap-3">
            <View className="flex-row flex-wrap items-center gap-2">
              <Badge variant="info">
                <Text>Opérateur unique</Text>
              </Badge>
              <Badge variant="success">
                <Text>Hors ligne · SQLite</Text>
              </Badge>
            </View>

            <View className="flex-row items-center gap-3.5">
              <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-primary/20 bg-primary/10">
                {logoUri ? (
                  <Image
                    source={{ uri: logoUri }}
                    style={{ width: 56, height: 56 }}
                    contentFit="cover"
                  />
                ) : (
                  <Building2 size={24} color={palette.primary} />
                )}
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-lg">{schoolName}</CardTitle>
                <CardDescription>
                  Année scolaire courante :{' '}
                  <Text variant="small" className="font-semibold text-foreground">
                    {yearLabel}
                  </Text>
                </CardDescription>
              </View>
            </View>
          </CardHeader>

          <CardContent className="gap-3">
            <Separator />

            {workspace.status === 'loading' ? (
              <View className="flex-row items-center gap-3 py-2">
                <ActivityIndicator size="small" color={palette.primary} />
                <Text variant="muted">Initialisation de la base locale…</Text>
              </View>
            ) : null}

            {workspace.status === 'error' ? (
              <StatusBanner
                variant="error"
                message={workspace.errorMessage ?? 'Erreur SQLite.'}>
                <Button variant="outline" size="sm" onPress={() => void workspace.refresh()}>
                  <Text>Réessayer</Text>
                </Button>
              </StatusBanner>
            ) : null}

            {workspace.status === 'ready' ? (
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Database size={15} color={palette.success} />
                    <Text variant="small" className="font-medium text-success">
                      Base locale prête
                    </Text>
                  </View>
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => router.push('/settings')}>
                    <Text className="text-primary">Rôles & Support</Text>
                  </Button>
                </View>

                <View className="flex-row flex-wrap gap-2">
                  <Button
                    className="flex-1"
                    size="sm"
                    onPress={() => router.push('/school-profile')}>
                    <Text>
                      {workspace.schoolProfile
                        ? 'Profil établissement'
                        : 'Configurer l’établissement'}
                    </Text>
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex-1"
                    size="sm"
                    onPress={() => router.push('/academic-years')}>
                    <Text>Années scolaires</Text>
                  </Button>
                </View>
              </View>
            ) : null}
          </CardContent>
        </Card>

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text variant="h4" className="font-bold">
              Espace du responsable
            </Text>
            <Text variant="muted" className="text-xs">
              {OPERATOR_MODULES.length} modules
            </Text>
          </View>

          <View className="gap-3">
            {OPERATOR_MODULES.map((item) => {
              const route =
                item.id === 'academic_years'
                  ? ('/academic-years' as const)
                  : item.id === 'classes'
                    ? ('/classes' as const)
                    : item.id === 'students'
                      ? ('/students' as const)
                      : item.id === 'parents'
                        ? ('/parents' as const)
                        : null;
              const visual = getModuleVisual(item.id, isDark);
              const isAvailable = Boolean(route);

              const card = (
                <Card
                  key={item.id}
                  className={isAvailable ? 'border-primary/25' : 'opacity-90'}>
                  <CardHeader className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 flex-row items-start gap-3">
                      <View
                        className={`mt-0.5 h-10 w-10 items-center justify-center rounded-xl border ${visual.container}`}>
                        {visual.icon}
                      </View>
                      <View className="flex-1 gap-1">
                        <CardTitle className="text-base">{item.title}</CardTitle>
                        <CardDescription className="leading-5">
                          {item.description}
                        </CardDescription>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Badge variant={isAvailable ? 'success' : 'outline'}>
                        <Text>{item.statusLabel}</Text>
                      </Badge>
                      {isAvailable ? (
                        <ChevronRight size={16} color={palette.primary} />
                      ) : null}
                    </View>
                  </CardHeader>
                </Card>
              );

              if (!route) {
                return card;
              }

              return (
                <Pressable key={item.id} onPress={() => router.push(route)}>
                  {card}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
