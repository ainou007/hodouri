import {
  Archive,
  Calendar,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import {
  type AcademicYearStatus,
  type AcademicYearSummary,
  createAcademicYearRepository,
  getDatabase,
} from '@/database';
import {
  type AcademicYearFormValues,
  type AcademicYearValidationErrors,
  validateAcademicYearForm,
} from '@/lib/validation/academic-year';
import { ICON_COLORS } from '@/theme';

const EMPTY_FORM: AcademicYearFormValues = {
  name: '',
  startDate: '',
  endDate: '',
  status: 'planned',
  isCurrent: false,
};

function getStatusLabel(status: AcademicYearStatus): string {
  switch (status) {
    case 'planned':
      return 'Planifiée';
    case 'active':
      return 'Active';
    case 'archived':
      return 'Archivée';
  }
}

function getStatusBadgeVariant(status: AcademicYearStatus) {
  switch (status) {
    case 'planned':
      return 'warning' as const;
    case 'active':
      return 'success' as const;
    case 'archived':
      return 'outline' as const;
  }
}

async function fetchAcademicYearsSnapshot(): Promise<{
  years: AcademicYearSummary[];
  error: string | null;
}> {
  try {
    const db = await getDatabase();
    const repo = createAcademicYearRepository(db);
    const years = await repo.listAllWithCounts();
    return { years, error: null };
  } catch (error) {
    return {
      years: [],
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de charger les années scolaires.',
    };
  }
}

export default function AcademicYearsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;

  const [years, setYears] = React.useState<AcademicYearSummary[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingYear, setEditingYear] = React.useState<AcademicYearSummary | null>(null);
  const [consultingYear, setConsultingYear] = React.useState<AcademicYearSummary | null>(null);
  const [form, setForm] = React.useState<AcademicYearFormValues>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<AcademicYearValidationErrors>({});
  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const reloadYears = React.useCallback(async () => {
    setLoadError(null);
    const snapshot = await fetchAcademicYearsSnapshot();
    setYears(snapshot.years);
    setLoadError(snapshot.error);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    void fetchAcademicYearsSnapshot().then((snapshot) => {
      if (!active) {
        return;
      }
      setYears(snapshot.years);
      setLoadError(snapshot.error);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const openCreateForm = () => {
    setEditingYear(null);
    setConsultingYear(null);
    setForm({
      ...EMPTY_FORM,
      isCurrent: years.length === 0,
      status: years.length === 0 ? 'active' : 'planned',
    });
    setErrors({});
    setFeedback(null);
    setIsFormOpen(true);
  };

  const openEditForm = (year: AcademicYearSummary) => {
    setConsultingYear(null);
    setEditingYear(year);
    setForm({
      name: year.name,
      startDate: year.start_date,
      endDate: year.end_date,
      status: year.status,
      isCurrent: year.is_current === 1,
    });
    setErrors({});
    setFeedback(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingYear(null);
    setErrors({});
  };

  const updateField = <K extends keyof AcademicYearFormValues>(
    field: K,
    value: AcademicYearFormValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    const validationErrors = validateAcademicYearForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createAcademicYearRepository(db);
      if (editingYear) {
        await repo.update(editingYear.id, {
          name: form.name.trim(),
          start_date: form.startDate.trim(),
          end_date: form.endDate.trim(),
          status: form.status,
        });
        setFeedback({
          type: 'success',
          message: `Année scolaire ${form.name.trim()} mise à jour.`,
        });
      } else {
        await repo.create({
          name: form.name.trim(),
          start_date: form.startDate.trim(),
          end_date: form.endDate.trim(),
          status: form.isCurrent ? 'active' : form.status,
          is_current: form.isCurrent,
        });
        setFeedback({
          type: 'success',
          message: `Année scolaire ${form.name.trim()} créée.`,
        });
      }
      closeForm();
      await reloadYears();
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : '';
      const friendly = rawMessage.includes('UNIQUE')
        ? 'Une année scolaire avec ce nom existe déjà.'
        : rawMessage || 'Erreur lors de l’enregistrement.';
      setFeedback({ type: 'error', message: friendly });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetCurrent = async (year: AcademicYearSummary) => {
    setFeedback(null);
    try {
      const db = await getDatabase();
      const repo = createAcademicYearRepository(db);
      await repo.setCurrent(year.id);
      setFeedback({
        type: 'success',
        message: `${year.name} est maintenant l’année scolaire courante. Toutes les données historiques sont conservées.`,
      });
      await reloadYears();
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Impossible de changer l’année scolaire courante.',
      });
    }
  };

  const confirmArchive = (year: AcademicYearSummary) => {
    Alert.alert(
      'Archiver l’année scolaire',
      `Archiver ${year.name} ? Elle restera consultable en lecture seule avec tout son historique.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Archiver',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createAcademicYearRepository(db).archive(year.id);
                setFeedback({
                  type: 'success',
                  message: `Année scolaire ${year.name} archivée.`,
                });
                await reloadYears();
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Impossible d’archiver cette année scolaire.',
                });
              }
            })();
          },
        },
      ]
    );
  };

  const confirmDelete = (year: AcademicYearSummary) => {
    Alert.alert(
      'Supprimer l’année scolaire',
      `Supprimer définitivement ${year.name} ? Cette action n’est autorisée que si aucune classe ni inscription n’y est liée.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createAcademicYearRepository(db).deleteIfEmpty(year.id);
                if (consultingYear?.id === year.id) {
                  setConsultingYear(null);
                }
                setFeedback({
                  type: 'success',
                  message: `Année scolaire ${year.name} supprimée.`,
                });
                await reloadYears();
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Suppression refusée.',
                });
              }
            })();
          },
        },
      ]
    );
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
            title="Années scolaires"
            subtitle="Une seule année courante · Historique préservé"
            showBack
          />

          <View className="flex-row items-center justify-between gap-3">
            <Text variant="muted" className="flex-1">
              Créez et consultez les années scolaires sans affecter les archives.
            </Text>
            {!isFormOpen ? (
              <Button size="sm" onPress={openCreateForm}>
                <Plus size={16} color={palette.onPrimary} />
                <Text>Nouvelle année</Text>
              </Button>
            ) : null}
          </View>

          {feedback ? (
            <StatusBanner variant={feedback.type} message={feedback.message} />
          ) : null}

          {isFormOpen ? (
            <Card className="border-primary/25">
              <CardHeader className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-1">
                  <CardTitle>
                    {editingYear
                      ? `Modifier ${editingYear.name}`
                      : 'Nouvelle année scolaire'}
                  </CardTitle>
                  <CardDescription>
                    Format recommandé : AAAA-AAAA (ex. 2026-2027).
                  </CardDescription>
                </View>
                <Button variant="ghost" size="icon" onPress={closeForm}>
                  <X size={18} color={palette.foreground} />
                </Button>
              </CardHeader>

              <CardContent className="gap-4">
                <View className="gap-1.5">
                  <Label nativeID="ay-name">Nom *</Label>
                  <Input
                    aria-labelledby="ay-name"
                    placeholder="2026-2027"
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
                  <Label nativeID="ay-start">Date de début (AAAA-MM-JJ) *</Label>
                  <Input
                    aria-labelledby="ay-start"
                    placeholder="2026-09-01"
                    value={form.startDate}
                    onChangeText={(text) => updateField('startDate', text)}
                  />
                  {errors.startDate ? (
                    <Text variant="small" className="text-destructive">
                      {errors.startDate}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="ay-end">Date de fin (AAAA-MM-JJ) *</Label>
                  <Input
                    aria-labelledby="ay-end"
                    placeholder="2027-06-30"
                    value={form.endDate}
                    onChangeText={(text) => updateField('endDate', text)}
                  />
                  {errors.endDate ? (
                    <Text variant="small" className="text-destructive">
                      {errors.endDate}
                    </Text>
                  ) : null}
                </View>

                {!editingYear ? (
                  <View className="gap-2">
                    <Label>Année courante</Label>
                    <Button
                      variant={form.isCurrent ? 'default' : 'outline'}
                      size="sm"
                      onPress={() => updateField('isCurrent', !form.isCurrent)}>
                      <CheckCircle2
                        size={16}
                        color={form.isCurrent ? palette.onPrimary : palette.primary}
                      />
                      <Text>
                        {form.isCurrent
                          ? 'Définie comme année courante'
                          : 'Marquer comme année courante'}
                      </Text>
                    </Button>
                  </View>
                ) : (
                  <View className="gap-2">
                    <Label>Statut</Label>
                    <View className="flex-row flex-wrap gap-2">
                      {(['planned', 'active', 'archived'] as const).map((status) => (
                        <Button
                          key={status}
                          variant={form.status === status ? 'default' : 'outline'}
                          size="sm"
                          disabled={editingYear.is_current === 1 && status === 'archived'}
                          onPress={() => updateField('status', status)}>
                          <Text>{getStatusLabel(status)}</Text>
                        </Button>
                      ))}
                    </View>
                    {errors.status ? (
                      <Text variant="small" className="text-destructive">
                        {errors.status}
                      </Text>
                    ) : null}
                  </View>
                )}
              </CardContent>

              <CardFooter className="gap-2">
                <Button variant="outline" className="flex-1" onPress={closeForm}>
                  <Text>Annuler</Text>
                </Button>
                <Button
                  className="flex-1"
                  disabled={isSaving}
                  onPress={() => void handleSave()}>
                  <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</Text>
                </Button>
              </CardFooter>
            </Card>
          ) : null}

          {consultingYear ? (
            <Card className="border-info/30 bg-info/5">
              <CardHeader className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-1.5">
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Badge variant="info">
                      <Text>Consultation lecture seule</Text>
                    </Badge>
                    <Badge variant={getStatusBadgeVariant(consultingYear.status)}>
                      <Text>{getStatusLabel(consultingYear.status)}</Text>
                    </Badge>
                  </View>
                  <CardTitle className="text-lg">{consultingYear.name}</CardTitle>
                  <CardDescription>
                    Du {consultingYear.start_date} au {consultingYear.end_date}
                  </CardDescription>
                </View>
                <Button
                  variant="ghost"
                  size="icon"
                  onPress={() => setConsultingYear(null)}>
                  <X size={18} color={palette.foreground} />
                </Button>
              </CardHeader>
              <CardContent className="gap-2.5">
                <Separator />
                <View className="flex-row flex-wrap gap-2">
                  <View className="min-w-[130px] flex-1 rounded-lg border border-border bg-card p-3">
                    <Text variant="muted" className="text-xs">
                      Classes
                    </Text>
                    <Text variant="large" className="font-bold text-primary">
                      {consultingYear.classes_count}
                    </Text>
                  </View>
                  <View className="min-w-[130px] flex-1 rounded-lg border border-border bg-card p-3">
                    <Text variant="muted" className="text-xs">
                      Inscriptions
                    </Text>
                    <Text variant="large" className="font-bold text-info">
                      {consultingYear.enrollments_count}
                    </Text>
                  </View>
                  <View className="min-w-[130px] flex-1 rounded-lg border border-border bg-card p-3">
                    <Text variant="muted" className="text-xs">
                      Séances d’appel
                    </Text>
                    <Text variant="large" className="font-bold text-warning">
                      {consultingYear.attendance_sessions_count}
                    </Text>
                  </View>
                  <View className="min-w-[130px] flex-1 rounded-lg border border-border bg-card p-3">
                    <Text variant="muted" className="text-xs">
                      Présences
                    </Text>
                    <Text variant="large" className="font-bold text-success">
                      {consultingYear.attendance_records_count}
                    </Text>
                  </View>
                </View>
              </CardContent>
            </Card>
          ) : null}

          {isLoading ? (
            <Card>
              <CardContent className="flex-row items-center gap-3 py-6">
                <ActivityIndicator size="small" color={palette.primary} />
                <Text variant="muted">Chargement des années scolaires…</Text>
              </CardContent>
            </Card>
          ) : loadError ? (
            <StatusBanner variant="error" message={loadError}>
              <Button
                variant="outline"
                size="sm"
                onPress={() => {
                  setIsLoading(true);
                  void reloadYears();
                }}>
                <Text>Réessayer</Text>
              </Button>
            </StatusBanner>
          ) : years.length === 0 ? (
            <Card className="border-dashed">
              <CardHeader className="items-center text-center">
                <View className="mb-1 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <Calendar size={24} color={palette.primary} />
                </View>
                <CardTitle>Aucune année scolaire</CardTitle>
                <CardDescription className="text-center">
                  Créez votre première année scolaire (ex. 2026-2027) pour démarrer.
                </CardDescription>
              </CardHeader>
              <CardFooter className="justify-center">
                <Button onPress={openCreateForm}>
                  <Plus size={16} color={palette.onPrimary} />
                  <Text>Créer une année scolaire</Text>
                </Button>
              </CardFooter>
            </Card>
          ) : (
            <View className="gap-3">
              {years.map((year) => {
                const isCurrent = year.is_current === 1;
                const isArchived = year.status === 'archived';
                const hasHistory =
                  year.classes_count > 0 || year.enrollments_count > 0;

                return (
                  <Card
                    key={year.id}
                    className={isCurrent ? 'border-primary/40' : undefined}>
                    <CardHeader className="gap-2">
                      <View className="flex-row flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-lg">{year.name}</CardTitle>
                        <View className="flex-row flex-wrap items-center gap-1.5">
                          {isCurrent ? (
                            <Badge variant="default">
                              <Text>Année courante</Text>
                            </Badge>
                          ) : null}
                          <Badge variant={getStatusBadgeVariant(year.status)}>
                            <Text>{getStatusLabel(year.status)}</Text>
                          </Badge>
                        </View>
                      </View>
                      <CardDescription>
                        Du {year.start_date} au {year.end_date} · {year.classes_count}{' '}
                        classe(s) · {year.enrollments_count} inscription(s) ·{' '}
                        {year.attendance_records_count} présence(s)
                      </CardDescription>
                    </CardHeader>

                    <CardFooter className="flex-row flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onPress={() => setConsultingYear(year)}>
                        <Eye size={14} color={palette.info} />
                        <Text>Consulter</Text>
                      </Button>

                      {!isCurrent ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onPress={() => void handleSetCurrent(year)}>
                          <CheckCircle2 size={14} color={palette.success} />
                          <Text>Définir courante</Text>
                        </Button>
                      ) : null}

                      {!isArchived ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => openEditForm(year)}>
                          <Pencil size={14} color={palette.primary} />
                          <Text>Modifier</Text>
                        </Button>
                      ) : null}

                      {!isCurrent && !isArchived ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => confirmArchive(year)}>
                          <Archive size={14} color={palette.warning} />
                          <Text>Archiver</Text>
                        </Button>
                      ) : null}

                      {!isCurrent && !hasHistory ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onPress={() => confirmDelete(year)}>
                          <Trash2 size={14} color={palette.destructive} />
                          <Text className="text-destructive">Supprimer</Text>
                        </Button>
                      ) : null}
                    </CardFooter>
                  </Card>
                );
              })}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
