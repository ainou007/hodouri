import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Calendar,
  CheckSquare,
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
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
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
import type { OperatorModuleId } from '@/types';

function renderModuleIcon(id: OperatorModuleId, color: string) {
  switch (id) {
    case 'attendance':
      return <CheckSquare size={18} color={color} />;
    case 'students':
      return <GraduationCap size={18} color={color} />;
    case 'parents':
      return <Users size={18} color={color} />;
    case 'classes':
      return <Layers size={18} color={color} />;
    case 'academic_years':
      return <Calendar size={18} color={color} />;
    case 'justifications':
      return <FileText size={18} color={color} />;
    case 'reports':
      return <ShieldCheck size={18} color={color} />;
    case 'backups':
      return <HardDrive size={18} color={color} />;
  }
}

export default function HomeScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#fafafa' : '#171717';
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
          subtitle="Responsable des absences"
          showSettings
        />

        <Card>
          <CardHeader className="gap-2">
            <View className="flex-row flex-wrap items-center gap-2">
              <Badge variant="secondary">
                <Text>Opérateur unique</Text>
              </Badge>
              <Badge variant="outline">
                <Text>Hors ligne · SQLite</Text>
              </Badge>
            </View>
            <View className="flex-row items-center gap-3">
              {logoUri ? (
                <View className="h-12 w-12 overflow-hidden rounded-lg border border-border bg-muted">
                  <Image
                    source={{ uri: logoUri }}
                    style={{ width: 48, height: 48 }}
                    contentFit="cover"
                  />
                </View>
              ) : null}
              <View className="flex-1 gap-1">
                <CardTitle>{schoolName}</CardTitle>
                <CardDescription>
                  Année scolaire courante : {yearLabel}
                </CardDescription>
              </View>
            </View>
          </CardHeader>

          <CardContent className="gap-3">
            <Separator />

            {workspace.status === 'loading' ? (
              <View className="flex-row items-center gap-3 py-2">
                <ActivityIndicator size="small" />
                <Text variant="muted">Initialisation de la base locale…</Text>
              </View>
            ) : null}

            {workspace.status === 'error' ? (
              <View className="gap-3 rounded-lg bg-destructive/10 p-3">
                <Text variant="small" className="text-destructive">
                  {workspace.errorMessage ?? 'Erreur SQLite.'}
                </Text>
                <Button variant="outline" size="sm" onPress={() => void workspace.refresh()}>
                  <Text>Réessayer</Text>
                </Button>
              </View>
            ) : null}

            {workspace.status === 'ready' ? (
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Database size={16} color={iconColor} />
                  <Text variant="small">Base locale prête</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <Button
                    variant="default"
                    size="sm"
                    onPress={() => router.push('/school-profile')}>
                    <Text>
                      {workspace.schoolProfile
                        ? 'Modifier l’établissement'
                        : 'Configurer l’établissement'}
                    </Text>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => router.push('/settings')}>
                    <Text>Rôles & Support</Text>
                  </Button>
                </View>
              </View>
            ) : null}
          </CardContent>
        </Card>

        <View className="gap-3">
          <Text variant="h4">Espace du responsable des absences</Text>
          <View className="gap-3">
            {OPERATOR_MODULES.map((item) => (
              <Card key={item.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 flex-row items-start gap-3">
                    <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-md bg-muted">
                      {renderModuleIcon(item.id, iconColor)}
                    </View>
                    <View className="flex-1 gap-1">
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <CardDescription>{item.description}</CardDescription>
                    </View>
                  </View>
                  <Badge variant="outline">
                    <Text>{item.statusLabel}</Text>
                  </Badge>
                </CardHeader>
              </Card>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
