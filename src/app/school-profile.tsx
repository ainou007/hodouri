import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Building2, ImagePlus, Save, Trash2 } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { createSchoolProfileRepository, getDatabase } from '@/database';
import {
  type SchoolProfileFormValues,
  type SchoolProfileValidationErrors,
  toUpsertSchoolProfileInput,
  validateSchoolProfileForm,
} from '@/lib/validation/school-profile';

const EMPTY_FORM: SchoolProfileFormValues = {
  name: '',
  code: '',
  directorName: '',
  address: '',
  phone: '',
  email: '',
  additionalInfo: '',
  logoUri: null,
};

async function fetchSchoolProfileSnapshot(): Promise<{
  form: SchoolProfileFormValues | null;
  error: string | null;
}> {
  try {
    const db = await getDatabase();
    const repo = createSchoolProfileRepository(db);
    const profile = await repo.get();
    if (!profile) {
      return { form: null, error: null };
    }
    return {
      form: {
        name: profile.name,
        code: profile.code ?? '',
        directorName: profile.director_name ?? '',
        address: profile.address ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        additionalInfo: profile.additional_info ?? '',
        logoUri: profile.logo_uri ?? null,
      },
      error: null,
    };
  } catch (error) {
    return {
      form: null,
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de charger le profil de l’établissement.',
    };
  }
}

export default function SchoolProfileScreen() {
  const { colorScheme } = useColorScheme();
  const iconColor = colorScheme === 'dark' ? '#fafafa' : '#171717';

  const [form, setForm] = React.useState<SchoolProfileFormValues>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<SchoolProfileValidationErrors>({});
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadProfile = React.useCallback(async () => {
    setLoadError(null);
    const snapshot = await fetchSchoolProfileSnapshot();
    if (snapshot.form) {
      setForm(snapshot.form);
    }
    setLoadError(snapshot.error);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    void fetchSchoolProfileSnapshot().then((snapshot) => {
      if (!active) {
        return;
      }
      if (snapshot.form) {
        setForm(snapshot.form);
      }
      setLoadError(snapshot.error);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateField = <K extends keyof SchoolProfileFormValues>(
    field: K,
    value: SchoolProfileFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFeedback(null);
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handlePickLogo = async () => {
    setFeedback(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setFeedback({
          type: 'error',
          message: 'L’accès à la galerie est requis pour sélectionner un logo.',
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        updateField('logoUri', result.assets[0].uri);
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Impossible d’ouvrir la galerie d’images.',
      });
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    const validationErrors = validateSchoolProfileForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createSchoolProfileRepository(db);
      await repo.upsert(toUpsertSchoolProfileInput(form));
      setFeedback({
        type: 'success',
        message: 'Profil de l’établissement enregistré localement.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Erreur lors de l’enregistrement du profil.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="px-5 py-5 gap-5"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <OperatorHeader
            title="Profil de l’établissement"
            subtitle="Informations utilisées dans les rapports"
            showBack
          />

          {isLoading ? (
            <Card>
              <CardContent className="flex-row items-center gap-3 py-6">
                <ActivityIndicator size="small" />
                <Text variant="muted">Chargement du profil…</Text>
              </CardContent>
            </Card>
          ) : loadError ? (
            <Card>
              <CardHeader>
                <CardTitle>Erreur de chargement</CardTitle>
                <CardDescription>{loadError}</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button
                  variant="outline"
                  onPress={() => {
                    setIsLoading(true);
                    void loadProfile();
                  }}>
                  <Text>Réessayer</Text>
                </Button>
              </CardFooter>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Identité & Coordonnées</CardTitle>
                <CardDescription>
                  Ces informations sont stockées uniquement sur cet appareil.
                </CardDescription>
              </CardHeader>

              <CardContent className="gap-4">
                <View className="gap-2">
                  <Label>Logo de l’établissement</Label>
                  <View className="flex-row items-center gap-4">
                    <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
                      {form.logoUri ? (
                        <Image
                          source={{ uri: form.logoUri }}
                          style={{ width: 64, height: 64 }}
                          contentFit="cover"
                        />
                      ) : (
                        <Building2 size={24} color={iconColor} />
                      )}
                    </View>
                    <View className="flex-1 flex-row flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onPress={() => void handlePickLogo()}>
                        <ImagePlus size={16} color={iconColor} />
                        <Text>{form.logoUri ? 'Changer' : 'Choisir un logo'}</Text>
                      </Button>
                      {form.logoUri ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onPress={() => updateField('logoUri', null)}>
                          <Trash2 size={16} color={iconColor} />
                          <Text>Supprimer</Text>
                        </Button>
                      ) : null}
                    </View>
                  </View>
                  {errors.logoUri ? (
                    <Text variant="small" className="text-destructive">
                      {errors.logoUri}
                    </Text>
                  ) : null}
                </View>

                <Separator />

                <View className="gap-1.5">
                  <Label nativeID="school-name">Nom de l’établissement *</Label>
                  <Input
                    aria-labelledby="school-name"
                    placeholder="Ex. Lycée Ibn Sina"
                    value={form.name}
                    onChangeText={(text) => updateField('name', text)}
                  />
                  {errors.name ? (
                    <Text variant="small" className="text-destructive">
                      {errors.name}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-code">Code établissement (facultatif)</Label>
                  <Input
                    aria-labelledby="school-code"
                    placeholder="Ex. ETB-2026"
                    value={form.code}
                    onChangeText={(text) => updateField('code', text)}
                  />
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-director">Nom du directeur (facultatif)</Label>
                  <Input
                    aria-labelledby="school-director"
                    placeholder="Ex. M. Ahmed El Fassi"
                    value={form.directorName}
                    onChangeText={(text) => updateField('directorName', text)}
                  />
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-address">Adresse</Label>
                  <Input
                    aria-labelledby="school-address"
                    placeholder="Adresse complète de l’établissement"
                    value={form.address}
                    onChangeText={(text) => updateField('address', text)}
                  />
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-phone">Téléphone</Label>
                  <Input
                    aria-labelledby="school-phone"
                    placeholder="Ex. +212 5 22 00 00 00"
                    keyboardType="phone-pad"
                    value={form.phone}
                    onChangeText={(text) => updateField('phone', text)}
                  />
                  {errors.phone ? (
                    <Text variant="small" className="text-destructive">
                      {errors.phone}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-email">Adresse e-mail</Label>
                  <Input
                    aria-labelledby="school-email"
                    placeholder="contact@ecole.ma"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={form.email}
                    onChangeText={(text) => updateField('email', text)}
                  />
                  {errors.email ? (
                    <Text variant="small" className="text-destructive">
                      {errors.email}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="school-info">Informations complémentaires</Label>
                  <Textarea
                    aria-labelledby="school-info"
                    placeholder="Mentions pour les rapports, horaires ou remarques…"
                    value={form.additionalInfo}
                    onChangeText={(text) => updateField('additionalInfo', text)}
                  />
                </View>

                {feedback ? (
                  <View
                    className={
                      feedback.type === 'success'
                        ? 'rounded-lg bg-primary/10 p-3'
                        : 'rounded-lg bg-destructive/10 p-3'
                    }>
                    <Text
                      variant="small"
                      className={
                        feedback.type === 'success' ? 'text-primary' : 'text-destructive'
                      }>
                      {feedback.message}
                    </Text>
                  </View>
                ) : null}
              </CardContent>

              <CardFooter>
                <Button
                  className="flex-1"
                  disabled={isSaving}
                  onPress={() => void handleSave()}>
                  <Save size={16} color={colorScheme === 'dark' ? '#171717' : '#fafafa'} />
                  <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer le profil'}</Text>
                </Button>
              </CardFooter>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
