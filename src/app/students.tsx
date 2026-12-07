import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  ArrowRightLeft,
  Eye,
  GraduationCap,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Unlink,
  UserPlus,
  Users,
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
import { Textarea } from '@/components/ui/textarea';
import {
  type AcademicYear,
  type EnrollmentDetail,
  type EnrollmentStatus,
  type Level,
  type Parent,
  type ParentListItem,
  type ParentRelationship,
  type SchoolClassSummary,
  type Student,
  type StudentGender,
  type StudentListItem,
  type StudentParent,
  createAcademicYearRepository,
  createClassRepository,
  createEnrollmentRepository,
  createStudentParentRepository,
  getDatabase,
} from '@/database';
import { isValidIsoDate } from '@/lib/validation/academic-year';
import {
  type StudentFormValues,
  type StudentValidationErrors,
  validateStudentForm,
} from '@/lib/validation/student';
import { ICON_COLORS } from '@/theme';

type ScreenMode = 'list' | 'form' | 'detail';

type LinkedParent = Parent &
  Pick<StudentParent, 'relationship' | 'is_primary_contact' | 'receives_notifications'>;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getGenderLabel(gender: StudentGender | null): string {
  switch (gender) {
    case 'male':
      return 'Masculin';
    case 'female':
      return 'Féminin';
    case 'other':
      return 'Autre';
    default:
      return 'Non précisé';
  }
}

function getRelationshipLabel(rel: ParentRelationship): string {
  switch (rel) {
    case 'father':
      return 'Père';
    case 'mother':
      return 'Mère';
    case 'guardian':
      return 'Tuteur légal';
  }
}

function getEnrollmentStatusMeta(status: EnrollmentStatus): {
  label: string;
  variant: 'success' | 'info' | 'warning' | 'destructive' | 'outline';
} {
  switch (status) {
    case 'active':
      return { label: 'Active', variant: 'success' };
    case 'transferred':
      return { label: 'Transférée', variant: 'warning' };
    case 'completed':
      return { label: 'Terminée', variant: 'info' };
    case 'withdrawn':
      return { label: 'Retirée', variant: 'destructive' };
  }
}

async function fetchStudentsSnapshot(params: {
  search: string;
  academicYearId: number | null;
  levelId: number | null;
  classId: number | null;
  includeArchived: boolean;
}) {
  const db = await getDatabase();
  const yearRepo = createAcademicYearRepository(db);
  const classRepo = createClassRepository(db);
  const studentRepo = createStudentParentRepository(db);

  const [years, levels, students] = await Promise.all([
    yearRepo.listAll(),
    classRepo.listLevels(),
    studentRepo.listStudents({
      search: params.search,
      academicYearId: params.academicYearId,
      levelId: params.levelId,
      classId: params.classId,
      includeArchived: params.includeArchived,
    }),
  ]);

  const activeYearForClasses =
    params.academicYearId ?? years.find((y) => y.is_current === 1)?.id ?? years[0]?.id ?? null;

  const classes = activeYearForClasses
    ? await classRepo.listSummariesByAcademicYear(activeYearForClasses, params.levelId)
    : [];

  return { years, levels, classes, students };
}

async function loadClassesForYear(yearId: number | null): Promise<SchoolClassSummary[]> {
  if (!yearId) {
    return [];
  }
  const db = await getDatabase();
  return createClassRepository(db).listSummariesByAcademicYear(yearId);
}

export default function StudentsScreen() {
  const router = useRouter();
  const { studentId: initialStudentIdParam } = useLocalSearchParams<{ studentId?: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;

  const [mode, setMode] = React.useState<ScreenMode>('list');
  const [search, setSearch] = React.useState('');
  const [filterYearId, setFilterYearId] = React.useState<number | null>(null);
  const [filterLevelId, setFilterLevelId] = React.useState<number | null>(null);
  const [filterClassId, setFilterClassId] = React.useState<number | null>(null);
  const [includeArchived, setIncludeArchived] = React.useState(false);

  const [years, setYears] = React.useState<AcademicYear[]>([]);
  const [levels, setLevels] = React.useState<Level[]>([]);
  const [classes, setClasses] = React.useState<SchoolClassSummary[]>([]);
  const [students, setStudents] = React.useState<StudentListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [editingStudent, setEditingStudent] = React.useState<Student | null>(null);
  const [form, setForm] = React.useState<StudentFormValues>({
    lastName: '',
    firstName: '',
    studentCode: '',
    dateOfBirth: '',
    gender: null,
    photoUri: null,
    notes: '',
    isActive: true,
    initialAcademicYearId: null,
    initialClassId: null,
    enrolledAt: todayIso(),
  });
  const [formErrors, setFormErrors] = React.useState<StudentValidationErrors>({});
  const [formClasses, setFormClasses] = React.useState<SchoolClassSummary[]>([]);

  const [detailStudent, setDetailStudent] = React.useState<Student | null>(null);
  const [detailEnrollments, setDetailEnrollments] = React.useState<EnrollmentDetail[]>([]);
  const [detailParents, setDetailParents] = React.useState<LinkedParent[]>([]);
  const [allParents, setAllParents] = React.useState<ParentListItem[]>([]);
  const [selectedParentIdToLink, setSelectedParentIdToLink] = React.useState<number | null>(null);
  const [parentRelToLink, setParentRelToLink] = React.useState<ParentRelationship>('father');
  const [parentPrimaryToLink, setParentPrimaryToLink] = React.useState(false);
  const [actionYearId, setActionYearId] = React.useState<number | null>(null);
  const [actionClasses, setActionClasses] = React.useState<SchoolClassSummary[]>([]);
  const [targetClassId, setTargetClassId] = React.useState<number | null>(null);
  const [actionDate, setActionDate] = React.useState<string>(todayIso());

  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const reloadList = React.useCallback(
    async (overrides?: {
      search?: string;
      academicYearId?: number | null;
      levelId?: number | null;
      classId?: number | null;
      includeArchived?: boolean;
    }) => {
      setLoadError(null);
      try {
        const snapshot = await fetchStudentsSnapshot({
          search: overrides?.search ?? search,
          academicYearId:
            overrides && 'academicYearId' in overrides
              ? (overrides.academicYearId ?? null)
              : filterYearId,
          levelId:
            overrides && 'levelId' in overrides ? (overrides.levelId ?? null) : filterLevelId,
          classId:
            overrides && 'classId' in overrides ? (overrides.classId ?? null) : filterClassId,
          includeArchived: overrides?.includeArchived ?? includeArchived,
        });
        setYears(snapshot.years);
        setLevels(snapshot.levels);
        setClasses(snapshot.classes);
        setStudents(snapshot.students);
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : 'Impossible de charger les élèves.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [search, filterYearId, filterLevelId, filterClassId, includeArchived]
  );

  const openDetail = React.useCallback(async (studentId: number) => {
    setFeedback(null);
    try {
      const db = await getDatabase();
      const studentRepo = createStudentParentRepository(db);
      const enrollmentRepo = createEnrollmentRepository(db);
      const yearRepo = createAcademicYearRepository(db);

      const [student, enrollments, parents, availableParents, allYears] = await Promise.all([
        studentRepo.getStudentById(studentId),
        enrollmentRepo.listDetailsByStudent(studentId),
        studentRepo.listParentsForStudent(studentId),
        studentRepo.listParents(),
        yearRepo.listAll(),
      ]);
      if (!student) {
        setFeedback({ type: 'error', message: 'Élève introuvable.' });
        return;
      }

      const writableYears = allYears.filter((y) => y.status !== 'archived');
      const defaultYearId =
        writableYears.find((y) => y.is_current === 1)?.id ?? writableYears[0]?.id ?? null;
      const loadedClasses = await loadClassesForYear(defaultYearId);

      setDetailStudent(student);
      setDetailEnrollments(enrollments);
      setDetailParents(parents);
      setAllParents(availableParents);
      setSelectedParentIdToLink(null);
      setParentRelToLink('father');
      setParentPrimaryToLink(parents.length === 0);
      setActionYearId(defaultYearId);
      setActionClasses(loadedClasses);
      setTargetClassId(null);
      setActionDate(todayIso());
      setMode('detail');
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Impossible de charger la fiche élève.',
      });
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    void fetchStudentsSnapshot({
      search: '',
      academicYearId: null,
      levelId: null,
      classId: null,
      includeArchived: false,
    })
      .then(async (snapshot) => {
        if (!active) {
          return;
        }
        setYears(snapshot.years);
        setLevels(snapshot.levels);
        setClasses(snapshot.classes);
        setStudents(snapshot.students);
        setIsLoading(false);

        if (initialStudentIdParam) {
          const parsedId = Number(initialStudentIdParam);
          if (Number.isInteger(parsedId) && parsedId > 0) {
            await openDetail(parsedId);
          }
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setLoadError(
          error instanceof Error ? error.message : 'Impossible de charger les élèves.'
        );
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialStudentIdParam, openDetail]);

  const openCreateForm = async () => {
    const writableYears = years.filter((y) => y.status !== 'archived');
    const defaultYearId =
      writableYears.find((y) => y.is_current === 1)?.id ?? writableYears[0]?.id ?? null;
    const loadedClasses = await loadClassesForYear(defaultYearId);

    setEditingStudent(null);
    setFormClasses(loadedClasses);
    setForm({
      lastName: '',
      firstName: '',
      studentCode: '',
      dateOfBirth: '',
      gender: null,
      photoUri: null,
      notes: '',
      isActive: true,
      initialAcademicYearId: defaultYearId,
      initialClassId: null,
      enrolledAt: todayIso(),
    });
    setFormErrors({});
    setFeedback(null);
    setMode('form');
  };

  const openEditForm = (student: Student) => {
    setEditingStudent(student);
    setForm({
      lastName: student.last_name,
      firstName: student.first_name,
      studentCode: student.student_code ?? '',
      dateOfBirth: student.date_of_birth ?? '',
      gender: student.gender,
      photoUri: student.photo_uri,
      notes: student.notes ?? '',
      isActive: student.is_active === 1,
      initialAcademicYearId: null,
      initialClassId: null,
      enrolledAt: todayIso(),
    });
    setFormErrors({});
    setFeedback(null);
    setMode('form');
  };

  const handleLinkParentOnStudent = async () => {
    if (!detailStudent || !selectedParentIdToLink) {
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      const db = await getDatabase();
      await createStudentParentRepository(db).linkStudentParent({
        student_id: detailStudent.id,
        parent_id: selectedParentIdToLink,
        relationship: parentRelToLink,
        is_primary_contact: parentPrimaryToLink,
        receives_notifications: true,
      });
      setFeedback({ type: 'success', message: 'Parent associé à l’élève.' });
      await reloadList();
      await openDetail(detailStudent.id);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Impossible d’associer ce parent.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetPrimaryParent = async (parent: LinkedParent) => {
    if (!detailStudent) {
      return;
    }
    try {
      const db = await getDatabase();
      await createStudentParentRepository(db).updateStudentParentLink(
        detailStudent.id,
        parent.id,
        {
          relationship: parent.relationship,
          is_primary_contact: true,
          receives_notifications: parent.receives_notifications === 1,
        }
      );
      setFeedback({
        type: 'success',
        message: `${parent.full_name} est maintenant le contact principal.`,
      });
      await openDetail(detailStudent.id);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Erreur.',
      });
    }
  };

  const confirmUnlinkParent = (parent: LinkedParent) => {
    if (!detailStudent) {
      return;
    }
    Alert.alert(
      'Dissocier le parent',
      `Retirer ${parent.full_name} de la fiche de ${detailStudent.last_name} ${detailStudent.first_name} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Dissocier',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createStudentParentRepository(db).unlinkStudentParent(
                  detailStudent.id,
                  parent.id
                );
                setFeedback({ type: 'success', message: 'Parent dissocié.' });
                await reloadList();
                await openDetail(detailStudent.id);
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message: error instanceof Error ? error.message : 'Erreur.',
                });
              }
            })();
          },
        },
      ]
    );
  };

  const openDetail_UNUSED_MARKER = openDetail;
  void openDetail_UNUSED_MARKER;

  const handlePickPhoto = async () => {
    setFeedback(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setFeedback({
          type: 'error',
          message: 'L’accès à la galerie est requis pour choisir une photo.',
        });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setForm((prev) => ({ ...prev, photoUri: result.assets[0]?.uri ?? null }));
        setFormErrors((prev) => ({ ...prev, photoUri: undefined }));
      }
    } catch {
      setFeedback({ type: 'error', message: 'Impossible d’ouvrir la galerie.' });
    }
  };

  const handleSaveStudent = async () => {
    setFeedback(null);
    const errors = validateStudentForm(form, Boolean(editingStudent));
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createStudentParentRepository(db);

      if (editingStudent) {
        const updated = await repo.updateStudent(editingStudent.id, {
          last_name: form.lastName.trim(),
          first_name: form.firstName.trim(),
          student_code: form.studentCode.trim() || null,
          date_of_birth: form.dateOfBirth.trim() || null,
          gender: form.gender,
          photo_uri: form.photoUri,
          notes: form.notes.trim() || null,
          is_active: form.isActive,
        });
        setFeedback({
          type: 'success',
          message: `Fiche de ${updated.last_name} ${updated.first_name} mise à jour.`,
        });
        await reloadList();
        await openDetail(updated.id);
      } else {
        const enrollmentPayload =
          form.initialAcademicYearId && form.initialClassId
            ? {
                academic_year_id: form.initialAcademicYearId,
                class_id: form.initialClassId,
                enrolled_at: form.enrolledAt.trim(),
              }
            : null;

        const created = await repo.createStudentWithEnrollment(
          {
            last_name: form.lastName.trim(),
            first_name: form.firstName.trim(),
            student_code: form.studentCode.trim() || null,
            date_of_birth: form.dateOfBirth.trim() || null,
            gender: form.gender,
            photo_uri: form.photoUri,
            notes: form.notes.trim() || null,
            is_active: true,
          },
          enrollmentPayload
        );
        setFeedback({
          type: 'success',
          message: `Élève ${created.last_name} ${created.first_name} ajouté.`,
        });
        await reloadList();
        await openDetail(created.id);
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const friendly = raw.includes('UNIQUE')
        ? 'Ce code ou matricule élève est déjà utilisé.'
        : raw || 'Erreur lors de l’enregistrement.';
      setFeedback({ type: 'error', message: friendly });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEnrollOrTransfer = async (activeEnrollment: EnrollmentDetail | undefined) => {
    if (!detailStudent || !actionYearId || !targetClassId) {
      setFeedback({ type: 'error', message: 'Veuillez sélectionner une classe.' });
      return;
    }
    if (!isValidIsoDate(actionDate.trim())) {
      setFeedback({ type: 'error', message: 'Date invalide (format AAAA-MM-JJ).' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const db = await getDatabase();
      const enrollmentRepo = createEnrollmentRepository(db);

      if (activeEnrollment) {
        await enrollmentRepo.transferStudent({
          student_id: detailStudent.id,
          from_enrollment_id: activeEnrollment.id,
          to_class_id: targetClassId,
          academic_year_id: actionYearId,
          transferred_at: actionDate.trim(),
        });
        setFeedback({
          type: 'success',
          message: 'Élève transféré. L’inscription précédente a été conservée dans l’historique.',
        });
      } else {
        await enrollmentRepo.create({
          student_id: detailStudent.id,
          class_id: targetClassId,
          academic_year_id: actionYearId,
          enrolled_at: actionDate.trim(),
          status: 'active',
        });
        setFeedback({
          type: 'success',
          message: 'Élève inscrit dans la classe sélectionnée.',
        });
      }

      await reloadList();
      await openDetail(detailStudent.id);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Opération impossible.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmArchiveToggle = (student: Student) => {
    const nextActive = student.is_active === 0;
    Alert.alert(
      nextActive ? 'Réactiver l’élève' : 'Archiver l’élève',
      nextActive
        ? `Réactiver ${student.last_name} ${student.first_name} ?`
        : `Archiver ${student.last_name} ${student.first_name} ? Son historique d’inscriptions et de présences sera intégralement conservé.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: nextActive ? 'Réactiver' : 'Archiver',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createStudentParentRepository(db).setStudentActiveStatus(
                  student.id,
                  nextActive
                );
                setFeedback({
                  type: 'success',
                  message: nextActive ? 'Élève réactivé.' : 'Élève archivé.',
                });
                await reloadList();
                await openDetail(student.id);
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message: error instanceof Error ? error.message : 'Erreur.',
                });
              }
            })();
          },
        },
      ]
    );
  };

  const confirmDeleteStudent = (student: Student) => {
    Alert.alert(
      'Supprimer l’élève',
      `Supprimer définitivement ${student.last_name} ${student.first_name} ? Cette action est autorisée uniquement si aucun historique n’existe.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createStudentParentRepository(db).deleteStudentIfUnused(student.id);
                setDetailStudent(null);
                setMode('list');
                setFeedback({ type: 'success', message: 'Élève supprimé.' });
                await reloadList();
              } catch (error) {
                setFeedback({
                  type: 'error',
                  message:
                    error instanceof Error ? error.message : 'Suppression refusée.',
                });
              }
            })();
          },
        },
      ]
    );
  };

  const activeEnrollmentInActionYear = detailEnrollments.find(
    (e) => e.academic_year_id === actionYearId && e.status === 'active'
  );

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
            title={
              mode === 'form'
                ? editingStudent
                  ? 'Modifier l’élève'
                  : 'Nouvel élève'
                : mode === 'detail'
                  ? 'Fiche élève'
                  : 'Élèves'
            }
            subtitle={
              mode === 'list'
                ? 'Identité, inscriptions et historique'
                : 'Gestion des élèves'
            }
            showBack={mode === 'list'}
          />

          {mode !== 'list' ? (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onPress={() => {
                setFeedback(null);
                setMode('list');
              }}>
              <Text>← Retour à la liste des élèves</Text>
            </Button>
          ) : null}

          {feedback ? (
            <StatusBanner variant={feedback.type} message={feedback.message} />
          ) : null}

          {mode === 'form' ? (
            <Card className="border-primary/25">
              <CardHeader>
                <CardTitle>
                  {editingStudent ? 'Informations de l’élève' : 'Ajouter un élève'}
                </CardTitle>
                <CardDescription>
                  L’identité de l’élève reste distincte de ses inscriptions annuelles.
                </CardDescription>
              </CardHeader>

              <CardContent className="gap-4">
                <View className="gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5">
                  <Label>Photo (facultative)</Label>
                  <View className="flex-row items-center gap-4">
                    <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-primary/20 bg-primary/10">
                      {form.photoUri ? (
                        <Image
                          source={{ uri: form.photoUri }}
                          style={{ width: 64, height: 64 }}
                          contentFit="cover"
                        />
                      ) : (
                        <GraduationCap size={26} color={palette.primary} />
                      )}
                    </View>
                    <View className="flex-1 flex-row flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onPress={() => void handlePickPhoto()}>
                        <ImagePlus size={16} color={palette.primary} />
                        <Text>{form.photoUri ? 'Changer' : 'Choisir une photo'}</Text>
                      </Button>
                      {form.photoUri ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onPress={() => setForm((p) => ({ ...p, photoUri: null }))}>
                          <Trash2 size={16} color={palette.destructive} />
                          <Text className="text-destructive">Supprimer</Text>
                        </Button>
                      ) : null}
                    </View>
                  </View>
                  {formErrors.photoUri ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.photoUri}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="st-last">Nom *</Label>
                  <Input
                    aria-labelledby="st-last"
                    placeholder="Ex. Bennani"
                    value={form.lastName}
                    onChangeText={(text) => {
                      setForm((p) => ({ ...p, lastName: text }));
                      setFormErrors((p) => ({ ...p, lastName: undefined }));
                    }}
                  />
                  {formErrors.lastName ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.lastName}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="st-first">Prénom *</Label>
                  <Input
                    aria-labelledby="st-first"
                    placeholder="Ex. Amina"
                    value={form.firstName}
                    onChangeText={(text) => {
                      setForm((p) => ({ ...p, firstName: text }));
                      setFormErrors((p) => ({ ...p, firstName: undefined }));
                    }}
                  />
                  {formErrors.firstName ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.firstName}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="st-code">Code / Matricule (facultatif)</Label>
                  <Input
                    aria-labelledby="st-code"
                    placeholder="Ex. ELV-2026-001"
                    value={form.studentCode}
                    onChangeText={(text) => setForm((p) => ({ ...p, studentCode: text }))}
                  />
                </View>

                <View className="gap-1.5">
                  <Label nativeID="st-dob">Date de naissance (AAAA-MM-JJ)</Label>
                  <Input
                    aria-labelledby="st-dob"
                    placeholder="Ex. 2014-05-12"
                    value={form.dateOfBirth}
                    onChangeText={(text) => {
                      setForm((p) => ({ ...p, dateOfBirth: text }));
                      setFormErrors((p) => ({ ...p, dateOfBirth: undefined }));
                    }}
                  />
                  {formErrors.dateOfBirth ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.dateOfBirth}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-2">
                  <Label>Sexe</Label>
                  <View className="flex-row flex-wrap gap-2">
                    {(
                      [
                        { key: null, label: 'Non précisé' },
                        { key: 'male', label: 'Masculin' },
                        { key: 'female', label: 'Féminin' },
                        { key: 'other', label: 'Autre' },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={String(opt.key)}
                        variant={form.gender === opt.key ? 'default' : 'outline'}
                        size="sm"
                        onPress={() => setForm((p) => ({ ...p, gender: opt.key }))}>
                        <Text>{opt.label}</Text>
                      </Button>
                    ))}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Label nativeID="st-notes">Notes (facultatif)</Label>
                  <Textarea
                    aria-labelledby="st-notes"
                    placeholder="Remarques médicales, transport ou suivi…"
                    value={form.notes}
                    onChangeText={(text) => setForm((p) => ({ ...p, notes: text }))}
                  />
                </View>

                {!editingStudent ? (
                  <>
                    <Separator />
                    <View className="gap-3">
                      <Label>Inscription initiale (facultative)</Label>
                      {years.filter((y) => y.status !== 'archived').length === 0 ? (
                        <Text variant="muted" className="text-xs">
                          Aucune année scolaire active ou planifiée. Vous pourrez inscrire l’élève plus tard.
                        </Text>
                      ) : (
                        <>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerClassName="gap-2">
                            {years
                              .filter((y) => y.status !== 'archived')
                              .map((y) => (
                                <Button
                                  key={y.id}
                                  variant={
                                    form.initialAcademicYearId === y.id ? 'default' : 'outline'
                                  }
                                  size="sm"
                                  onPress={() => {
                                    setForm((p) => ({
                                      ...p,
                                      initialAcademicYearId: y.id,
                                      initialClassId: null,
                                    }));
                                    void loadClassesForYear(y.id).then(setFormClasses);
                                  }}>
                                  <Text>{y.name}</Text>
                                </Button>
                              ))}
                          </ScrollView>

                          {formClasses.length === 0 ? (
                            <Text variant="muted" className="text-xs">
                              Aucune classe disponible pour cette année.
                            </Text>
                          ) : (
                            <View className="flex-row flex-wrap gap-2">
                              <Button
                                variant={form.initialClassId === null ? 'secondary' : 'outline'}
                                size="sm"
                                onPress={() =>
                                  setForm((p) => ({ ...p, initialClassId: null }))
                                }>
                                <Text>Plus tard</Text>
                              </Button>
                              {formClasses.map((cls) => (
                                <Button
                                  key={cls.id}
                                  variant={
                                    form.initialClassId === cls.id ? 'default' : 'outline'
                                  }
                                  size="sm"
                                  onPress={() =>
                                    setForm((p) => ({ ...p, initialClassId: cls.id }))
                                  }>
                                  <Text>
                                    {cls.name} ({cls.level_name})
                                  </Text>
                                </Button>
                              ))}
                            </View>
                          )}

                          {form.initialClassId !== null ? (
                            <View className="gap-1.5">
                              <Label nativeID="st-enrolled">Date d’inscription (AAAA-MM-JJ)</Label>
                              <Input
                                aria-labelledby="st-enrolled"
                                placeholder="2026-09-01"
                                value={form.enrolledAt}
                                onChangeText={(text) => {
                                  setForm((p) => ({ ...p, enrolledAt: text }));
                                  setFormErrors((p) => ({ ...p, enrolledAt: undefined }));
                                }}
                              />
                              {formErrors.enrolledAt ? (
                                <Text variant="small" className="text-destructive">
                                  {formErrors.enrolledAt}
                                </Text>
                              ) : null}
                            </View>
                          ) : null}
                        </>
                      )}
                    </View>
                  </>
                ) : null}
              </CardContent>

              <CardFooter className="gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onPress={() => setMode(editingStudent ? 'detail' : 'list')}>
                  <Text>Annuler</Text>
                </Button>
                <Button
                  className="flex-1"
                  disabled={isSaving}
                  onPress={() => void handleSaveStudent()}>
                  <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</Text>
                </Button>
              </CardFooter>
            </Card>
          ) : mode === 'detail' && detailStudent ? (
            <View className="gap-4">
              <Card className="border-primary/25">
                <CardHeader className="gap-3">
                  <View className="flex-row items-center gap-3.5">
                    <View className="h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-primary/20 bg-primary/10">
                      {detailStudent.photo_uri ? (
                        <Image
                          source={{ uri: detailStudent.photo_uri }}
                          style={{ width: 64, height: 64 }}
                          contentFit="cover"
                        />
                      ) : (
                        <GraduationCap size={26} color={palette.primary} />
                      )}
                    </View>
                    <View className="flex-1 gap-1.5">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Badge variant={detailStudent.is_active === 1 ? 'success' : 'outline'}>
                          <Text>{detailStudent.is_active === 1 ? 'Actif' : 'Archivé'}</Text>
                        </Badge>
                        {detailStudent.student_code ? (
                          <Badge variant="info">
                            <Text>{detailStudent.student_code}</Text>
                          </Badge>
                        ) : null}
                      </View>
                      <CardTitle className="text-lg">
                        {detailStudent.last_name} {detailStudent.first_name}
                      </CardTitle>
                    </View>
                  </View>
                </CardHeader>

                <CardContent className="gap-2">
                  <Separator />
                  <Text variant="small">
                    Date de naissance :{' '}
                    <Text variant="muted">{detailStudent.date_of_birth ?? 'Non renseignée'}</Text>
                  </Text>
                  <Text variant="small">
                    Sexe : <Text variant="muted">{getGenderLabel(detailStudent.gender)}</Text>
                  </Text>
                  <Text variant="small">
                    Notes : <Text variant="muted">{detailStudent.notes ?? 'Aucune'}</Text>
                  </Text>
                </CardContent>

                <CardFooter className="flex-row flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => openEditForm(detailStudent)}>
                    <Pencil size={14} color={palette.primary} />
                    <Text>Modifier</Text>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => confirmArchiveToggle(detailStudent)}>
                    {detailStudent.is_active === 1 ? (
                      <Archive size={14} color={palette.warning} />
                    ) : (
                      <RotateCcw size={14} color={palette.success} />
                    )}
                    <Text>
                      {detailStudent.is_active === 1 ? 'Archiver' : 'Réactiver'}
                    </Text>
                  </Button>
                  {detailEnrollments.length === 0 && detailParents.length === 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => confirmDeleteStudent(detailStudent)}>
                      <Trash2 size={14} color={palette.destructive} />
                      <Text className="text-destructive">Supprimer</Text>
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {activeEnrollmentInActionYear
                      ? 'Transférer vers une autre classe'
                      : 'Inscrire dans une classe'}
                  </CardTitle>
                  <CardDescription>
                    {activeEnrollmentInActionYear
                      ? `Actuellement en ${activeEnrollmentInActionYear.class_name} (${activeEnrollmentInActionYear.academic_year_name}). L’ancienne inscription est conservée.`
                      : 'Associez l’élève à une classe pour une année scolaire non archivée.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="gap-3">
                  {years.filter((y) => y.status !== 'archived').length === 0 ? (
                    <Text variant="muted" className="text-xs">
                      Aucune année scolaire active ou planifiée disponible.
                    </Text>
                  ) : (
                    <>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerClassName="gap-2">
                        {years
                          .filter((y) => y.status !== 'archived')
                          .map((y) => (
                            <Button
                              key={y.id}
                              variant={actionYearId === y.id ? 'default' : 'outline'}
                              size="sm"
                              onPress={() => {
                                setActionYearId(y.id);
                                setTargetClassId(null);
                                void loadClassesForYear(y.id).then(setActionClasses);
                              }}>
                              <Text>{y.name}</Text>
                            </Button>
                          ))}
                      </ScrollView>

                      <View className="flex-row flex-wrap gap-2">
                        {actionClasses
                          .filter((c) => c.id !== activeEnrollmentInActionYear?.class_id)
                          .map((cls) => (
                            <Button
                              key={cls.id}
                              variant={targetClassId === cls.id ? 'default' : 'outline'}
                              size="sm"
                              onPress={() => setTargetClassId(cls.id)}>
                              <Text>
                                {cls.name} ({cls.level_name})
                              </Text>
                            </Button>
                          ))}
                      </View>

                      <View className="gap-1.5">
                        <Label nativeID="action-date">Date effective (AAAA-MM-JJ)</Label>
                        <Input
                          aria-labelledby="action-date"
                          value={actionDate}
                          onChangeText={setActionDate}
                          placeholder="2026-09-01"
                        />
                      </View>
                    </>
                  )}
                </CardContent>
                {years.filter((y) => y.status !== 'archived').length > 0 ? (
                  <CardFooter>
                    <Button
                      className="flex-1"
                      disabled={isSaving || !targetClassId}
                      onPress={() => void handleEnrollOrTransfer(activeEnrollmentInActionYear)}>
                      <ArrowRightLeft size={16} color={palette.onPrimary} />
                      <Text>
                        {activeEnrollmentInActionYear ? 'Confirmer le transfert' : 'Inscrire'}
                      </Text>
                    </Button>
                  </CardFooter>
                ) : null}
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2">
                    <Users size={18} color={palette.info} />
                    <CardTitle className="text-base">Parents & Contacts</CardTitle>
                  </View>
                  <Badge variant="secondary">
                    <Text>{detailParents.length}</Text>
                  </Badge>
                </CardHeader>
                <CardContent className="gap-3">
                  {detailParents.length === 0 ? (
                    <Text variant="muted" className="text-xs">
                      Aucun parent associé à cet élève.
                    </Text>
                  ) : (
                    detailParents.map((p) => (
                      <View
                        key={p.id}
                        className="gap-2 rounded-xl border border-border bg-muted/30 p-3">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <View className="gap-0.5">
                            <Text variant="small" className="font-semibold">
                              {p.full_name}
                            </Text>
                            <Text variant="muted" className="text-xs">
                              {p.phone_normalized} · {getRelationshipLabel(p.relationship)}
                            </Text>
                          </View>
                          <View className="flex-row flex-wrap gap-1.5">
                            {p.is_primary_contact === 1 ? (
                              <Badge variant="success">
                                <Text>Principal</Text>
                              </Badge>
                            ) : null}
                            {p.receives_notifications === 1 ? (
                              <Badge variant="info">
                                <Text>Notif.</Text>
                              </Badge>
                            ) : null}
                          </View>
                        </View>
                        <View className="flex-row flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onPress={() =>
                              router.push({
                                pathname: '/parents',
                                params: { parentId: String(p.id) },
                              })
                            }>
                            <Eye size={14} color={palette.info} />
                            <Text>Voir parent</Text>
                          </Button>
                          {p.is_primary_contact !== 1 ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onPress={() => void handleSetPrimaryParent(p)}>
                              <Star size={14} color={palette.warning} />
                              <Text>Définir principal</Text>
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onPress={() => confirmUnlinkParent(p)}>
                            <Unlink size={14} color={palette.destructive} />
                            <Text className="text-destructive">Dissocier</Text>
                          </Button>
                        </View>
                      </View>
                    ))
                  )}

                  <Separator />

                  {allParents.filter((ap) => !detailParents.some((dp) => dp.id === ap.id))
                    .length > 0 ? (
                    <View className="gap-2.5">
                      <Label>Associer un parent existant</Label>
                      <View className="flex-row flex-wrap gap-2">
                        {allParents
                          .filter((ap) => !detailParents.some((dp) => dp.id === ap.id))
                          .map((ap) => (
                            <Button
                              key={ap.id}
                              variant={selectedParentIdToLink === ap.id ? 'default' : 'outline'}
                              size="sm"
                              onPress={() => setSelectedParentIdToLink(ap.id)}>
                              <Text>{ap.full_name}</Text>
                            </Button>
                          ))}
                      </View>

                      <View className="flex-row flex-wrap gap-2">
                        {(['father', 'mother', 'guardian'] as const).map((rel) => (
                          <Button
                            key={rel}
                            variant={parentRelToLink === rel ? 'default' : 'outline'}
                            size="sm"
                            onPress={() => setParentRelToLink(rel)}>
                            <Text>{getRelationshipLabel(rel)}</Text>
                          </Button>
                        ))}
                        <Button
                          variant={parentPrimaryToLink ? 'secondary' : 'outline'}
                          size="sm"
                          onPress={() => setParentPrimaryToLink((v) => !v)}>
                          <Star size={14} color={palette.warning} />
                          <Text>Contact principal</Text>
                        </Button>
                      </View>

                      <Button
                        size="sm"
                        disabled={isSaving || !selectedParentIdToLink}
                        onPress={() => void handleLinkParentOnStudent()}>
                        <Link2 size={14} color={palette.onPrimary} />
                        <Text>Associer ce parent</Text>
                      </Button>
                    </View>
                  ) : null}

                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => router.push('/parents')}>
                    <UserPlus size={14} color={palette.primary} />
                    <Text>Gérer / Créer des parents</Text>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2">
                  <CardTitle className="text-base">Historique des inscriptions</CardTitle>
                  <Badge variant="secondary">
                    <Text>{detailEnrollments.length}</Text>
                  </Badge>
                </CardHeader>
                <CardContent className="gap-2.5">
                  {detailEnrollments.length === 0 ? (
                    <Text variant="muted" className="text-xs">
                      Aucune inscription enregistrée pour cet élève.
                    </Text>
                  ) : (
                    detailEnrollments.map((enr) => {
                      const meta = getEnrollmentStatusMeta(enr.status);
                      return (
                        <View
                          key={enr.id}
                          className="gap-1 rounded-xl border border-border bg-muted/30 p-3">
                          <View className="flex-row items-center justify-between gap-2">
                            <Text variant="small" className="font-semibold">
                              {enr.class_name} · {enr.level_name}
                            </Text>
                            <Badge variant={meta.variant}>
                              <Text>{meta.label}</Text>
                            </Badge>
                          </View>
                          <Text variant="muted" className="text-xs">
                            Année {enr.academic_year_name} · Du {enr.enrolled_at}
                            {enr.left_at ? ` au ${enr.left_at}` : ''} ·{' '}
                            {enr.attendance_records_count} présence(s)
                          </Text>
                        </View>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </View>
          ) : (
            <View className="gap-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text variant="muted" className="flex-1">
                  {students.length} élève(s) affiché(s)
                </Text>
                <Button size="sm" onPress={() => void openCreateForm()}>
                  <UserPlus size={16} color={palette.onPrimary} />
                  <Text>Nouvel élève</Text>
                </Button>
              </View>

              <Card>
                <CardContent className="gap-3 pt-5">
                  <View className="flex-row items-center gap-2">
                    <View className="flex-1 flex-row items-center gap-2 rounded-lg border border-input bg-background px-3">
                      <Search size={16} color={palette.muted} />
                      <Input
                        className="h-10 flex-1 border-0 bg-transparent px-0 shadow-none"
                        placeholder="Rechercher par nom ou matricule…"
                        value={search}
                        onChangeText={(text) => {
                          setSearch(text);
                          void reloadList({ search: text });
                        }}
                      />
                      {search ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onPress={() => {
                            setSearch('');
                            void reloadList({ search: '' });
                          }}>
                          <X size={16} color={palette.muted} />
                        </Button>
                      ) : null}
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2">
                    <Button
                      variant={filterYearId === null ? 'default' : 'outline'}
                      size="sm"
                      onPress={() => {
                        setFilterYearId(null);
                        setFilterClassId(null);
                        void reloadList({ academicYearId: null, classId: null });
                      }}>
                      <Text>Toutes années</Text>
                    </Button>
                    {years.map((y) => (
                      <Button
                        key={y.id}
                        variant={filterYearId === y.id ? 'default' : 'outline'}
                        size="sm"
                        onPress={() => {
                          setFilterYearId(y.id);
                          setFilterClassId(null);
                          void reloadList({ academicYearId: y.id, classId: null });
                        }}>
                        <Text>{y.name}</Text>
                      </Button>
                    ))}
                  </ScrollView>

                  {levels.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerClassName="gap-2">
                      <Button
                        variant={filterLevelId === null ? 'secondary' : 'outline'}
                        size="sm"
                        onPress={() => {
                          setFilterLevelId(null);
                          setFilterClassId(null);
                          void reloadList({ levelId: null, classId: null });
                        }}>
                        <Text>Tous niveaux</Text>
                      </Button>
                      {levels.map((l) => (
                        <Button
                          key={l.id}
                          variant={filterLevelId === l.id ? 'secondary' : 'outline'}
                          size="sm"
                          onPress={() => {
                            setFilterLevelId(l.id);
                            setFilterClassId(null);
                            void reloadList({ levelId: l.id, classId: null });
                          }}>
                          <Text>{l.name}</Text>
                        </Button>
                      ))}
                    </ScrollView>
                  ) : null}

                  {classes.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerClassName="gap-2">
                      <Button
                        variant={filterClassId === null ? 'secondary' : 'outline'}
                        size="sm"
                        onPress={() => {
                          setFilterClassId(null);
                          void reloadList({ classId: null });
                        }}>
                        <Text>Toutes classes</Text>
                      </Button>
                      {classes.map((c) => (
                        <Button
                          key={c.id}
                          variant={filterClassId === c.id ? 'secondary' : 'outline'}
                          size="sm"
                          onPress={() => {
                            setFilterClassId(c.id);
                            void reloadList({ classId: c.id });
                          }}>
                          <Text>{c.name}</Text>
                        </Button>
                      ))}
                    </ScrollView>
                  ) : null}

                  <Button
                    variant={includeArchived ? 'secondary' : 'outline'}
                    size="sm"
                    className="self-start"
                    onPress={() => {
                      const next = !includeArchived;
                      setIncludeArchived(next);
                      void reloadList({ includeArchived: next });
                    }}>
                    <Archive size={14} color={palette.muted} />
                    <Text>
                      {includeArchived ? 'Masquer les archivés' : 'Inclure les archivés'}
                    </Text>
                  </Button>
                </CardContent>
              </Card>

              {isLoading ? (
                <Card>
                  <CardContent className="flex-row items-center gap-3 py-6">
                    <ActivityIndicator size="small" color={palette.primary} />
                    <Text variant="muted">Chargement des élèves…</Text>
                  </CardContent>
                </Card>
              ) : loadError ? (
                <StatusBanner variant="error" message={loadError}>
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setIsLoading(true);
                      void reloadList();
                    }}>
                    <Text>Réessayer</Text>
                  </Button>
                </StatusBanner>
              ) : students.length === 0 ? (
                <Card className="border-dashed">
                  <CardHeader className="items-center">
                    <View className="mb-1 h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                      <GraduationCap size={24} color={palette.primary} />
                    </View>
                    <CardTitle>Aucun élève trouvé</CardTitle>
                    <CardDescription className="text-center">
                      Ajoutez votre premier élève ou ajustez les filtres de recherche.
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-center">
                    <Button onPress={() => void openCreateForm()}>
                      <Plus size={16} color={palette.onPrimary} />
                      <Text>Ajouter un élève</Text>
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <View className="gap-3">
                  {students.map((st) => (
                    <Card key={st.id}>
                      <CardHeader className="gap-2">
                        <View className="flex-row items-center gap-3">
                          <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-primary/20 bg-primary/10">
                            {st.photo_uri ? (
                              <Image
                                source={{ uri: st.photo_uri }}
                                style={{ width: 44, height: 44 }}
                                contentFit="cover"
                              />
                            ) : (
                              <Text variant="small" className="font-bold text-primary">
                                {st.last_name.slice(0, 1).toUpperCase()}
                                {st.first_name.slice(0, 1).toUpperCase()}
                              </Text>
                            )}
                          </View>
                          <View className="flex-1 gap-1">
                            <View className="flex-row flex-wrap items-center justify-between gap-2">
                              <CardTitle className="text-base">
                                {st.last_name} {st.first_name}
                              </CardTitle>
                              <Badge variant={st.is_active === 1 ? 'success' : 'outline'}>
                                <Text>{st.is_active === 1 ? 'Actif' : 'Archivé'}</Text>
                              </Badge>
                            </View>
                            <CardDescription>
                              {st.student_code ? `Code : ${st.student_code} · ` : ''}
                              {st.class_name
                                ? `${st.class_name} (${st.level_name ?? ''})`
                                : 'Non inscrit'}
                            </CardDescription>
                          </View>
                        </View>
                      </CardHeader>
                      <CardFooter className="gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => void openDetail(st.id)}>
                          <Eye size={14} color={palette.info} />
                          <Text>Fiche</Text>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => openEditForm(st)}>
                          <Pencil size={14} color={palette.primary} />
                          <Text>Modifier</Text>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
