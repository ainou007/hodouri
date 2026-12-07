import { MessageCircle, ShieldCheck, UserCheck, Users } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { StatusBanner } from '@/components/status-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import {
  ADMIN_SUPPORT_DEFAULT_MESSAGE,
  ADMIN_SUPPORT_WHATSAPP_PHONE,
  STAKEHOLDER_BOUNDARIES,
} from '@/constants/stakeholders';
import { useWorkspaceDatabase } from '@/hooks/use-database';
import { openWhatsAppClickToChat } from '@/lib/whatsapp';
import { ICON_COLORS } from '@/theme';

export default function SettingsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;
  const workspace = useWorkspaceDatabase();
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const handleContactAdmin = async () => {
    setFeedback(null);
    const result = await openWhatsAppClickToChat(
      ADMIN_SUPPORT_WHATSAPP_PHONE,
      ADMIN_SUPPORT_DEFAULT_MESSAGE
    );
    if (!result.ok) {
      setFeedback(result.message);
    }
  };

  const activationLabel = workspace.activation
    ? workspace.activation.activation_type
    : 'Non activé';

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-5 py-5 gap-5"
        showsVerticalScrollIndicator={false}>
        <OperatorHeader
          title="Parties prenantes & Support"
          subtitle="Modèle opérateur unique"
          showBack
        />

        <Card className="border-primary/20">
          <CardHeader>
            <View className="flex-row items-center justify-between gap-2">
              <CardTitle>État de l’installation</CardTitle>
              <Badge variant={workspace.activation ? 'success' : 'warning'}>
                <Text>{activationLabel}</Text>
              </Badge>
            </View>
            <CardDescription>
              Une installation = un établissement = une base SQLite locale indépendante.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-2.5">
            <Separator />
            <View className="flex-row items-center justify-between">
              <Text variant="small" className="font-medium">
                Base SQLite
              </Text>
              <Badge
                variant={
                  workspace.status === 'ready'
                    ? 'success'
                    : workspace.status === 'loading'
                      ? 'info'
                      : 'destructive'
                }>
                <Text>
                  {workspace.status === 'ready'
                    ? 'Prête'
                    : workspace.status === 'loading'
                      ? 'Initialisation…'
                      : 'Erreur'}
                </Text>
              </Badge>
            </View>
            <View className="flex-row items-center justify-between">
              <Text variant="small" className="font-medium">
                Authentification
              </Text>
              <Text variant="muted" className="text-xs">
                Aucune (accès direct opérateur)
              </Text>
            </View>
          </CardContent>
        </Card>

        <View className="gap-3">
          <Text variant="h4" className="font-bold">
            Rôles et limites du système
          </Text>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                <UserCheck size={18} color={palette.primary} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.operator.title}
                </CardTitle>
                <CardDescription className="leading-5">
                  {STAKEHOLDER_BOUNDARIES.operator.summary}
                </CardDescription>
              </View>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-xl border border-warning/25 bg-warning/12">
                <ShieldCheck size={18} color={palette.warning} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.administrator.title}
                </CardTitle>
                <CardDescription className="leading-5">
                  {STAKEHOLDER_BOUNDARIES.administrator.summary}
                </CardDescription>
              </View>
            </CardHeader>
            <CardContent>
              <Separator />
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-3">
              <Button variant="outline" onPress={() => void handleContactAdmin()}>
                <MessageCircle size={16} color={palette.success} />
                <Text>Contacter l’administrateur (WhatsApp)</Text>
              </Button>
              {feedback ? (
                <StatusBanner variant="info" message={feedback} />
              ) : null}
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-xl border border-success/20 bg-success/10">
                <Users size={18} color={palette.success} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.parents.title}
                </CardTitle>
                <CardDescription className="leading-5">
                  {STAKEHOLDER_BOUNDARIES.parents.summary}
                </CardDescription>
              </View>
            </CardHeader>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
