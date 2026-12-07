import { MessageCircle, ShieldCheck, UserCheck, Users } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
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

export default function SettingsScreen() {
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#fafafa' : '#171717';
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

        <Card>
          <CardHeader>
            <View className="flex-row items-center justify-between gap-2">
              <CardTitle>État de l’installation</CardTitle>
              <Badge variant={workspace.activation ? 'default' : 'secondary'}>
                <Text>{activationLabel}</Text>
              </Badge>
            </View>
            <CardDescription>
              Une installation = un établissement = une base SQLite locale indépendante.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-2">
            <Text variant="small">
              Base SQLite :{' '}
              <Text variant="muted">
                {workspace.status === 'ready'
                  ? 'Prête'
                  : workspace.status === 'loading'
                    ? 'Initialisation…'
                    : workspace.errorMessage ?? 'Erreur'}
              </Text>
            </Text>
            <Text variant="small">
              Authentification : <Text variant="muted">Aucune (accès direct opérateur)</Text>
            </Text>
          </CardContent>
        </Card>

        <View className="gap-3">
          <Text variant="h4">Rôles et limites du système</Text>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-md bg-muted">
                <UserCheck size={18} color={iconColor} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.operator.title}
                </CardTitle>
                <CardDescription>
                  {STAKEHOLDER_BOUNDARIES.operator.summary}
                </CardDescription>
              </View>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-md bg-muted">
                <ShieldCheck size={18} color={iconColor} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.administrator.title}
                </CardTitle>
                <CardDescription>
                  {STAKEHOLDER_BOUNDARIES.administrator.summary}
                </CardDescription>
              </View>
            </CardHeader>
            <CardContent>
              <Separator />
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-2">
              <Button variant="outline" onPress={() => void handleContactAdmin()}>
                <MessageCircle size={16} color={iconColor} />
                <Text>Contacter l’administrateur (WhatsApp)</Text>
              </Button>
              {feedback ? (
                <Text variant="muted" className="text-center">
                  {feedback}
                </Text>
              ) : null}
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-md bg-muted">
                <Users size={18} color={iconColor} />
              </View>
              <View className="flex-1 gap-1">
                <CardTitle className="text-base">
                  {STAKEHOLDER_BOUNDARIES.parents.title}
                </CardTitle>
                <CardDescription>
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
