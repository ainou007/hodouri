import { useRouter } from 'expo-router';
import {
  Eye,
  GraduationCap,
  Layers,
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
  type AcademicYear,
  type LevelWithCounts,
  type SchoolClassSummary,
  createAcademicYearRepository,
  createClassRepository,
  getDatabase,
} from '@/database';
import {
  type ClassFormValues,
  type ClassValidationErrors,
  type LevelFormValues,
  type LevelValidationErrors,
  validateClassForm,
  validateLevelForm,
} from '@/lib/validation/class-and-level';
import { ICON_COLORS } from '@/theme';

type ActiveSection = 'classes' | 'levels';

const EMPTY_LEVEL_FORM: LevelFormValues = {
  name: '',
  code: '',
  sortOrder: '0',
};

const EMPTY_CLASS_FORM: ClassFormValues = {
  academicYearId: null,
  levelId: null,
  name: '',
  section: '',
  capacity: '',
};

async function fetchClassesWorkspaceSnapshot(
  requestedYearId?: number | null,
  requestedLevelFilter?: number | null
): Promise<{
  years: AcademicYear[];
  selectedYearId: number | null;
  levels: LevelWithCounts[];
  classes: SchoolClassSummary[];
  error: string | null;
}> {
  try {
    const db = await getDatabase();
    const yearRepo = createAcademicYearRepository(db);
    const classRepo = createClassRepository(db);

    const [years, levels] = await Promise.all([
      yearRepo.listAll(),
      classRepo.listLevelsWithCounts(),
    ]);

    const resolvedYearId =
      requestedYearId && years.some((y) => y.id === requestedYearId)
        ? requestedYearId
        : (years.find((y) => y.is_current === 1)?.id ?? years[0]?.id ?? null);

    const classes = resolvedYearId
      ? await classRepo.listSummariesByAcademicYear(resolvedYearId, requestedLevelFilter)
      : [];

    return {
      years,
      selectedYearId: resolvedYearId,
      levels,
      classes,
      error: null,
    };
  } catch (error) {
    return {
      years: [],
      selectedYearId: null,
      levels: [],
      classes: [],
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de charger les niveaux et les classes.',
    };
  }
}

export default function ClassesScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;

  const [section, setSection] = React.useState<ActiveSection>('classes');
  const [years, setYears] = React.useState<AcademicYear[]>([]);
  const [selectedYearId, setSelectedYearId] = React.useState<number | null>(null);
  const [levelFilterId, setLevelFilterId] = React.useState<number | null>(null);
  const [levels, setLevels] = React.useState<LevelWithCounts[]>([]);
  const [classes, setClasses] = React.useState<SchoolClassSummary[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [isLevelFormOpen, setIsLevelFormOpen] = React.useState(false);
  const [editingLevel, setEditingLevel] = React.useState<LevelWithCounts | null>(null);
  const [levelForm, setLevelForm] = React.useState<LevelFormValues>(EMPTY_LEVEL_FORM);
  const [levelErrors, setLevelErrors] = React.useState<LevelValidationErrors>({});

  const [isClassFormOpen, setIsClassFormOpen] = React.useState(false);
  const [editingClass, setEditingClass] = React.useState<SchoolClassSummary | null>(null);
  const [classForm, setClassForm] = React.useState<ClassFormValues>(EMPTY_CLASS_FORM);
  const [classErrors, setClassErrors] = React.useState<ClassValidationErrors>({});
  const [detailClass, setDetailClass] = React.useState<SchoolClassSummary | null>(null);

  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const reload = React.useCallback(
    async (nextYearId?: number | null, nextLevelFilter?: number | null) => {
      setLoadError(null);
      const snapshot = await fetchClassesWorkspaceSnapshot(
        nextYearId === undefined ? selectedYearId : nextYearId,
        nextLevelFilter === undefined ? levelFilterId : nextLevelFilter
      );
      setYears(snapshot.years);
      setSelectedYearId(snapshot.selectedYearId);
      setLevels(snapshot.levels);
      setClasses(snapshot.classes);
      setLoadError(snapshot.error);
      setIsLoading(false);
    },
    [selectedYearId, levelFilterId]
  );

  React.useEffect(() => {
    let active = true;
    void fetchClassesWorkspaceSnapshot().then((snapshot) => {
      if (!active) {
        return;
      }
      setYears(snapshot.years);
      setSelectedYearId(snapshot.selectedYearId);
      setLevels(snapshot.levels);
      setClasses(snapshot.classes);
      setLoadError(snapshot.error);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedYear = years.find((y) => y.id === selectedYearId) ?? null;
  const isArchivedYear = selectedYear?.status === 'archived';

  const handleSelectYear = (yearId: number) => {
    setSelectedYearId(yearId);
    setDetailClass(null);
    setIsClassFormOpen(false);
    setEditingClass(null);
    void reload(yearId, levelFilterId);
  };

  const handleSelectLevelFilter = (nextLevelId: number | null) => {
    setLevelFilterId(nextLevelId);
    setDetailClass(null);
    void reload(selectedYearId, nextLevelId);
  };

  const openCreateLevel = () => {
    setEditingLevel(null);
    setLevelForm({
      ...EMPTY_LEVEL_FORM,
      sortOrder: String(levels.length + 1),
    });
    setLevelErrors({});
    setFeedback(null);
    setIsLevelFormOpen(true);
  };

  const openEditLevel = (level: LevelWithCounts) => {
    setEditingLevel(level);
    setLevelForm({
      name: level.name,
      code: level.code ?? '',
      sortOrder: String(level.sort_order),
    });
    setLevelErrors({});
    setFeedback(null);
    setIsLevelFormOpen(true);
  };

  const handleSaveLevel = async () => {
    setFeedback(null);
    const errors = validateLevelForm(levelForm);
    if (Object.keys(errors).length > 0) {
      setLevelErrors(errors);
      return;
    }

    const parsedOrder = levelForm.sortOrder.trim()
      ? Number(levelForm.sortOrder.trim())
      : 0;

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createClassRepository(db);
      if (editingLevel) {
        await repo.updateLevel(editingLevel.id, {
          name: levelForm.name.trim(),
          code: levelForm.code.trim() || null,
          sort_order: parsedOrder,
        });
        setFeedback({
          type: 'success',
          message: `Niveau « ${levelForm.name.trim()} » mis à jour.`,
        });
      } else {
        await repo.createLevel({
          name: levelForm.name.trim(),
          code: levelForm.code.trim() || null,
          sort_order: parsedOrder,
        });
        setFeedback({
          type: 'success',
          message: `Niveau « ${levelForm.name.trim()} » créé.`,
        });
      }
      setIsLevelFormOpen(false);
      setEditingLevel(null);
      await reload();
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const friendly = raw.includes('UNIQUE')
        ? 'Un niveau avec ce nom ou ce code existe déjà.'
        : raw || 'Erreur lors de l’enregistrement du niveau.';
      setFeedback({ type: 'error', message: friendly });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteLevel = (level: LevelWithCounts) => {
    Alert.alert(
      'Supprimer le niveau',
      `Supprimer le niveau « ${level.name} » ? Cette action n’est autorisée que s’il n’est utilisé par aucune classe.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createClassRepository(db).deleteLevelIfUnused(level.id);
                if (levelFilterId === level.id) {
                  setLevelFilterId(null);
                }
                setFeedback({
                  type: 'success',
                  message: `Niveau « ${level.name} » supprimé.`,
                });
                await reload(selectedYearId, levelFilterId === level.id ? null : levelFilterId);
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Impossible de supprimer ce niveau.',
                });
              }
            })();
          },
        },
      ]
    );
  };

  const openCreateClass = () => {
    setEditingClass(null);
    setDetailClass(null);
    setClassForm({
      academicYearId: selectedYearId,
      levelId: levelFilterId ?? levels[0]?.id ?? null,
      name: '',
      section: '',
      capacity: '',
    });
    setClassErrors({});
    setFeedback(null);
    setIsClassFormOpen(true);
  };

  const openEditClass = (cls: SchoolClassSummary) => {
    setDetailClass(null);
    setEditingClass(cls);
    setClassForm({
      academicYearId: cls.academic_year_id,
      levelId: cls.level_id,
      name: cls.name,
      section: cls.section ?? '',
      capacity: cls.capacity ? String(cls.capacity) : '',
    });
    setClassErrors({});
    setFeedback(null);
    setIsClassFormOpen(true);
  };

  const handleSaveClass = async () => {
    setFeedback(null);
    const errors = validateClassForm(classForm);
    if (Object.keys(errors).length > 0) {
      setClassErrors(errors);
      return;
    }

    if (!classForm.academicYearId || !classForm.levelId) {
      return;
    }

    const parsedCapacity = classForm.capacity.trim()
      ? Number(classForm.capacity.trim())
      : null;

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createClassRepository(db);
      if (editingClass) {
        await repo.updateClass(editingClass.id, {
          level_id: classForm.levelId,
          name: classForm.name.trim(),
          section: classForm.section.trim() || null,
          capacity: parsedCapacity,
        });
        setFeedback({
          type: 'success',
          message: `Classe « ${classForm.name.trim()} » mise à jour.`,
        });
      } else {
        await repo.createClass({
          academic_year_id: classForm.academicYearId,
          level_id: classForm.levelId,
          name: classForm.name.trim(),
          section: classForm.section.trim() || null,
          capacity: parsedCapacity,
        });
        setFeedback({
          type: 'success',
          message: `Classe « ${classForm.name.trim()} » créée.`,
        });
      }
      setIsClassFormOpen(false);
      setEditingClass(null);
      await reload();
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const friendly = raw.includes('UNIQUE')
        ? 'Une classe avec ce nom existe déjà pour ce niveau et cette année scolaire.'
        : raw || 'Erreur lors de l’enregistrement de la classe.';
      setFeedback({ type: 'error', message: friendly });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteClass = (cls: SchoolClassSummary) => {
    Alert.alert(
      'Supprimer la classe',
      `Supprimer la classe « ${cls.name} » ? Cette action est refusée si des inscriptions ou séances y sont rattachées.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createClassRepository(db).deleteClassIfEmpty(cls.id);
                if (detailClass?.id === cls.id) {
                  setDetailClass(null);
                }
                setFeedback({
                  type: 'success',
                  message: `Classe « ${cls.name} » supprimée.`,
                });
                await reload();
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Impossible de supprimer cette classe.',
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
            title="Niveaux & Classes"
            subtitle="Classes liées à une année scolaire et un niveau"
            showBack
          />

          <View className="flex-row gap-2 rounded-xl border border-border bg-card p-1.5">
            <Button
              variant={section === 'classes' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1"
              onPress={() => setSection('classes')}>
              <GraduationCap
                size={16}
                color={section === 'classes' ? palette.onPrimary : palette.foreground}
              />
              <Text>Classes ({classes.length})</Text>
            </Button>
            <Button
              variant={section === 'levels' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1"
              onPress={() => setSection('levels')}>
              <Layers
                size={16}
                color={section === 'levels' ? palette.onPrimary : palette.foreground}
              />
              <Text>Niveaux ({levels.length})</Text>
            </Button>
          </View>

          {feedback ? (
            <StatusBanner variant={feedback.type} message={feedback.message} />
          ) : null}

          {isLoading ? (
            <Card>
              <CardContent className="flex-row items-center gap-3 py-6">
                <ActivityIndicator size="small" color={palette.primary} />
                <Text variant="muted">Chargement des niveaux et classes…</Text>
              </CardContent>
            </Card>
          ) : loadError ? (
            <StatusBanner variant="error" message={loadError}>
              <Button
                variant="outline"
                size="sm"
                onPress={() => {
                  setIsLoading(true);
                  void reload();
                }}>
                <Text>Réessayer</Text>
              </Button>
            </StatusBanner>
          ) : section === 'levels' ? (
            <View className="gap-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text variant="muted" className="flex-1">
                  Les niveaux sont réutilisables d’une année scolaire à l’autre.
                </Text>
                {!isLevelFormOpen ? (
                  <Button size="sm" onPress={openCreateLevel}>
                    <Plus size={16} color={palette.onPrimary} />
                    <Text>Nouveau niveau</Text>
                  </Button>
                ) : null}
              </View>

              {isLevelFormOpen ? (
                <Card className="border-primary/25">
                  <CardHeader className="flex-row items-start justify-between gap-2">
                    <View className="flex-1 gap-1">
                      <CardTitle>
                        {editingLevel ? `Modifier ${editingLevel.name}` : 'Nouveau niveau'}
                      </CardTitle>
                      <CardDescription>Ex. Primaire, Collège, Lycée.</CardDescription>
                    </View>
                    <Button
                      variant="ghost"
                      size="icon"
                      onPress={() => setIsLevelFormOpen(false)}>
                      <X size={18} color={palette.foreground} />
                    </Button>
                  </CardHeader>

                  <CardContent className="gap-4">
                    <View className="gap-1.5">
                      <Label nativeID="level-name">Nom du niveau *</Label>
                      <Input
                        aria-labelledby="level-name"
                        placeholder="Ex. Primaire"
                        value={levelForm.name}
                        onChangeText={(text) => {
                          setLevelForm((prev) => ({ ...prev, name: text }));
                          setLevelErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                      />
                      {levelErrors.name ? (
                        <Text variant="small" className="text-destructive">
                          {levelErrors.name}
                        </Text>
                      ) : null}
                    </View>

                    <View className="gap-1.5">
                      <Label nativeID="level-code">Code (facultatif)</Label>
                      <Input
                        aria-labelledby="level-code"
                        placeholder="Ex. PRI"
                        value={levelForm.code}
                        onChangeText={(text) =>
                          setLevelForm((prev) => ({ ...prev, code: text }))
                        }
                      />
                    </View>

                    <View className="gap-1.5">
                      <Label nativeID="level-order">Ordre d’affichage</Label>
                      <Input
                        aria-labelledby="level-order"
                        keyboardType="number-pad"
                        placeholder="0"
                        value={levelForm.sortOrder}
                        onChangeText={(text) => {
                          setLevelForm((prev) => ({ ...prev, sortOrder: text }));
                          setLevelErrors((prev) => ({ ...prev, sortOrder: undefined }));
                        }}
                      />
                      {levelErrors.sortOrder ? (
                        <Text variant="small" className="text-destructive">
                          {levelErrors.sortOrder}
                        </Text>
                      ) : null}
                    </View>
                  </CardContent>

                  <CardFooter className="gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onPress={() => setIsLevelFormOpen(false)}>
                      <Text>Annuler</Text>
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={isSaving}
                      onPress={() => void handleSaveLevel()}>
                      <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</Text>
                    </Button>
                  </CardFooter>
                </Card>
              ) : null}

              {levels.length === 0 ? (
                <Card className="border-dashed">
                  <CardHeader className="items-center">
                    <View className="mb-1 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                      <Layers size={24} color={palette.primary} />
                    </View>
                    <CardTitle>Aucun niveau configuré</CardTitle>
                    <CardDescription className="text-center">
                      Ajoutez au moins un niveau scolaire avant de créer des classes.
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-center">
                    <Button onPress={openCreateLevel}>
                      <Plus size={16} color={palette.onPrimary} />
                      <Text>Créer un niveau</Text>
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <View className="gap-3">
                  {levels.map((level) => (
                    <Card key={level.id}>
                      <CardHeader className="gap-2">
                        <View className="flex-row items-center justify-between gap-2">
                          <CardTitle className="text-base">{level.name}</CardTitle>
                          <View className="flex-row items-center gap-1.5">
                            {level.code ? (
                              <Badge variant="info">
                                <Text>{level.code}</Text>
                              </Badge>
                            ) : null}
                            <Badge variant="secondary">
                              <Text>{level.classes_count} classe(s)</Text>
                            </Badge>
                          </View>
                        </View>
                        <CardDescription>Ordre : {level.sort_order}</CardDescription>
                      </CardHeader>
                      <CardFooter className="gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => openEditLevel(level)}>
                          <Pencil size={14} color={palette.primary} />
                          <Text>Modifier</Text>
                        </Button>
                        {level.classes_count === 0 ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onPress={() => confirmDeleteLevel(level)}>
                            <Trash2 size={14} color={palette.destructive} />
                            <Text className="text-destructive">Supprimer</Text>
                          </Button>
                        ) : null}
                      </CardFooter>
                    </Card>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View className="gap-4">
              {years.length === 0 ? (
                <Card className="border-dashed">
                  <CardHeader className="items-center">
                    <CardTitle>Aucune année scolaire</CardTitle>
                    <CardDescription className="text-center">
                      Créez d’abord une année scolaire pour pouvoir y associer des classes.
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-center">
                    <Button onPress={() => router.push('/academic-years')}>
                      <Text>Gérer les années scolaires</Text>
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <>
                  <Card>
                    <CardHeader className="gap-2 pb-3">
                      <View className="flex-row items-center justify-between gap-2">
                        <CardTitle className="text-base">Année scolaire</CardTitle>
                        {isArchivedYear ? (
                          <Badge variant="info">
                            <Text>Archivée · Lecture seule</Text>
                          </Badge>
                        ) : null}
                      </View>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerClassName="gap-2 pt-1">
                        {years.map((year) => {
                          const isSelected = year.id === selectedYearId;
                          return (
                            <Button
                              key={year.id}
                              variant={isSelected ? 'default' : 'outline'}
                              size="sm"
                              onPress={() => handleSelectYear(year.id)}>
                              <Text>
                                {year.name}
                                {year.is_current === 1 ? ' (Courante)' : ''}
                              </Text>
                            </Button>
                          );
                        })}
                      </ScrollView>
                    </CardHeader>

                    {levels.length > 0 ? (
                      <CardContent className="gap-2 pt-0">
                        <Separator />
                        <Text variant="muted" className="text-xs">
                          Filtrer par niveau
                        </Text>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerClassName="gap-2">
                          <Button
                            variant={levelFilterId === null ? 'secondary' : 'outline'}
                            size="sm"
                            onPress={() => handleSelectLevelFilter(null)}>
                            <Text>Tous</Text>
                          </Button>
                          {levels.map((level) => (
                            <Button
                              key={level.id}
                              variant={levelFilterId === level.id ? 'secondary' : 'outline'}
                              size="sm"
                              onPress={() => handleSelectLevelFilter(level.id)}>
                              <Text>{level.name}</Text>
                            </Button>
                          ))}
                        </ScrollView>
                      </CardContent>
                    ) : null}
                  </Card>

                  {isArchivedYear ? (
                    <StatusBanner
                      variant="info"
                      message="Consultation historique : les classes d’une année archivée sont en lecture seule."
                    />
                  ) : null}

                  <View className="flex-row items-center justify-between gap-3">
                    <Text variant="muted" className="flex-1">
                      {classes.length} classe(s) pour {selectedYear?.name}
                    </Text>
                    {!isArchivedYear && !isClassFormOpen && levels.length > 0 ? (
                      <Button size="sm" onPress={openCreateClass}>
                        <Plus size={16} color={palette.onPrimary} />
                        <Text>Nouvelle classe</Text>
                      </Button>
                    ) : null}
                  </View>

                  {isClassFormOpen && !isArchivedYear ? (
                    <Card className="border-primary/25">
                      <CardHeader className="flex-row items-start justify-between gap-2">
                        <View className="flex-1 gap-1">
                          <CardTitle>
                            {editingClass
                              ? `Modifier ${editingClass.name}`
                              : `Nouvelle classe (${selectedYear?.name})`}
                          </CardTitle>
                          <CardDescription>
                            Chaque classe doit être associée à un niveau scolaire.
                          </CardDescription>
                        </View>
                        <Button
                          variant="ghost"
                          size="icon"
                          onPress={() => setIsClassFormOpen(false)}>
                          <X size={18} color={palette.foreground} />
                        </Button>
                      </CardHeader>

                      <CardContent className="gap-4">
                        <View className="gap-2">
                          <Label>Niveau scolaire *</Label>
                          <View className="flex-row flex-wrap gap-2">
                            {levels.map((level) => (
                              <Button
                                key={level.id}
                                variant={classForm.levelId === level.id ? 'default' : 'outline'}
                                size="sm"
                                onPress={() => {
                                  setClassForm((prev) => ({ ...prev, levelId: level.id }));
                                  setClassErrors((prev) => ({ ...prev, levelId: undefined }));
                                }}>
                                <Text>{level.name}</Text>
                              </Button>
                            ))}
                          </View>
                          {classErrors.levelId ? (
                            <Text variant="small" className="text-destructive">
                              {classErrors.levelId}
                            </Text>
                          ) : null}
                        </View>

                        <View className="gap-1.5">
                          <Label nativeID="class-name">Nom de la classe *</Label>
                          <Input
                            aria-labelledby="class-name"
                            placeholder="Ex. 1ère Année A"
                            value={classForm.name}
                            onChangeText={(text) => {
                              setClassForm((prev) => ({ ...prev, name: text }));
                              setClassErrors((prev) => ({ ...prev, name: undefined }));
                            }}
                          />
                          {classErrors.name ? (
                            <Text variant="small" className="text-destructive">
                              {classErrors.name}
                            </Text>
                          ) : null}
                        </View>

                        <View className="gap-1.5">
                          <Label nativeID="class-section">Section / Groupe (facultatif)</Label>
                          <Input
                            aria-labelledby="class-section"
                            placeholder="Ex. Sciences / Groupe B"
                            value={classForm.section}
                            onChangeText={(text) =>
                              setClassForm((prev) => ({ ...prev, section: text }))
                            }
                          />
                        </View>

                        <View className="gap-1.5">
                          <Label nativeID="class-capacity">Capacité (facultatif)</Label>
                          <Input
                            aria-labelledby="class-capacity"
                            keyboardType="number-pad"
                            placeholder="Ex. 30"
                            value={classForm.capacity}
                            onChangeText={(text) => {
                              setClassForm((prev) => ({ ...prev, capacity: text }));
                              setClassErrors((prev) => ({ ...prev, capacity: undefined }));
                            }}
                          />
                          {classErrors.capacity ? (
                            <Text variant="small" className="text-destructive">
                              {classErrors.capacity}
                            </Text>
                          ) : null}
                        </View>
                      </CardContent>

                      <CardFooter className="gap-2">
                        <Button
                          variant="outline"
                          className="flex-1"
                          onPress={() => setIsClassFormOpen(false)}>
                          <Text>Annuler</Text>
                        </Button>
                        <Button
                          className="flex-1"
                          disabled={isSaving}
                          onPress={() => void handleSaveClass()}>
                          <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</Text>
                        </Button>
                      </CardFooter>
                    </Card>
                  ) : null}

                  {detailClass ? (
                    <Card className="border-info/30 bg-info/5">
                      <CardHeader className="flex-row items-start justify-between gap-2">
                        <View className="flex-1 gap-1.5">
                          <View className="flex-row flex-wrap items-center gap-2">
                            <Badge variant="info">
                              <Text>Détails de la classe</Text>
                            </Badge>
                            <Badge variant="secondary">
                              <Text>{detailClass.level_name}</Text>
                            </Badge>
                          </View>
                          <CardTitle className="text-lg">{detailClass.name}</CardTitle>
                          <CardDescription>
                            Année scolaire : {detailClass.academic_year_name}
                          </CardDescription>
                        </View>
                        <Button
                          variant="ghost"
                          size="icon"
                          onPress={() => setDetailClass(null)}>
                          <X size={18} color={palette.foreground} />
                        </Button>
                      </CardHeader>
                      <CardContent className="gap-2">
                        <Separator />
                        <Text variant="small">
                          Section : <Text variant="muted">{detailClass.section ?? '—'}</Text>
                        </Text>
                        <Text variant="small">
                          Capacité :{' '}
                          <Text variant="muted">
                            {detailClass.capacity ? `${detailClass.capacity} élèves` : 'Non définie'}
                          </Text>
                        </Text>
                        <Text variant="small">
                          Inscriptions :{' '}
                          <Text variant="code">{detailClass.enrollments_count}</Text>
                        </Text>
                        <Text variant="small">
                          Séances d’appel :{' '}
                          <Text variant="code">{detailClass.attendance_sessions_count}</Text>
                        </Text>
                      </CardContent>
                    </Card>
                  ) : null}

                  {levels.length === 0 ? (
                    <Card className="border-dashed">
                      <CardHeader className="items-center">
                        <CardTitle>Créez d’abord un niveau</CardTitle>
                        <CardDescription className="text-center">
                          Chaque classe doit être rattachée à un niveau scolaire (FR-008).
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="justify-center">
                        <Button onPress={() => setSection('levels')}>
                          <Text>Aller aux niveaux</Text>
                        </Button>
                      </CardFooter>
                    </Card>
                  ) : classes.length === 0 ? (
                    <Card className="border-dashed">
                      <CardHeader className="items-center">
                        <View className="mb-1 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                          <GraduationCap size={24} color={palette.primary} />
                        </View>
                        <CardTitle>Aucune classe pour cette sélection</CardTitle>
                        <CardDescription className="text-center">
                          {isArchivedYear
                            ? 'Aucune classe enregistrée pour cette année archivée.'
                            : 'Ajoutez une classe rattachée à un niveau pour cette année scolaire.'}
                        </CardDescription>
                      </CardHeader>
                      {!isArchivedYear ? (
                        <CardFooter className="justify-center">
                          <Button onPress={openCreateClass}>
                            <Plus size={16} color={palette.onPrimary} />
                            <Text>Créer une classe</Text>
                          </Button>
                        </CardFooter>
                      ) : null}
                    </Card>
                  ) : (
                    <View className="gap-3">
                      {classes.map((cls) => {
                        const hasHistory =
                          cls.enrollments_count > 0 || cls.attendance_sessions_count > 0;

                        return (
                          <Card key={cls.id}>
                            <CardHeader className="gap-2">
                              <View className="flex-row flex-wrap items-center justify-between gap-2">
                                <CardTitle className="text-base">{cls.name}</CardTitle>
                                <Badge variant="info">
                                  <Text>{cls.level_name}</Text>
                                </Badge>
                              </View>
                              <CardDescription>
                                {cls.section ? `${cls.section} · ` : ''}
                                {cls.capacity ? `Capacité ${cls.capacity} · ` : ''}
                                {cls.enrollments_count} inscription(s) ·{' '}
                                {cls.attendance_sessions_count} séance(s)
                              </CardDescription>
                            </CardHeader>
                            <CardFooter className="flex-row flex-wrap gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onPress={() => setDetailClass(cls)}>
                                <Eye size={14} color={palette.info} />
                                <Text>Détails</Text>
                              </Button>

                              {!isArchivedYear ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onPress={() => openEditClass(cls)}>
                                  <Pencil size={14} color={palette.primary} />
                                  <Text>Modifier</Text>
                                </Button>
                              ) : null}

                              {!isArchivedYear && !hasHistory ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onPress={() => confirmDeleteClass(cls)}>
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
                </>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
