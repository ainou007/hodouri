import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bell,
  Eye,
  GraduationCap,
  Link2,
  Pencil,
  Phone,
  Plus,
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
  type Parent,
  type ParentListItem,
  type ParentRelationship,
  type Student,
  type StudentListItem,
  type StudentParent,
  createStudentParentRepository,
  getDatabase,
} from '@/database';
import {
  type ParentFormValues,
  type ParentValidationErrors,
  validateParentForm,
} from '@/lib/validation/parent';
import { ICON_COLORS } from '@/theme';

type ScreenMode = 'list' | 'form' | 'detail';

type LinkedStudent = Student & Pick<StudentParent, 'relationship' | 'is_primary_contact'>;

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

function splitNameDefaults(parent: Parent): { lastName: string; firstName: string } {
  if (parent.last_name || parent.first_name) {
    return {
      lastName: parent.last_name ?? '',
      firstName: parent.first_name ?? '',
    };
  }
  const parts = parent.full_name.trim().split(/\s+/);
  return {
    lastName: parts[0] ?? '',
    firstName: parts.slice(1).join(' '),
  };
}

async function fetchParentsSnapshot(search: string): Promise<{
  parents: ParentListItem[];
  allStudents: StudentListItem[];
}> {
  const db = await getDatabase();
  const repo = createStudentParentRepository(db);
  const [parents, allStudents] = await Promise.all([
    repo.listParents(search),
    repo.listStudents({ includeArchived: true }),
  ]);
  return { parents, allStudents };
}

export default function ParentsScreen() {
  const router = useRouter();
  const { parentId: initialParentIdParam } = useLocalSearchParams<{ parentId?: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const palette = isDark ? ICON_COLORS.dark : ICON_COLORS.light;

  const [mode, setMode] = React.useState<ScreenMode>('list');
  const [search, setSearch] = React.useState('');
  const [parents, setParents] = React.useState<ParentListItem[]>([]);
  const [allStudents, setAllStudents] = React.useState<StudentListItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [editingParent, setEditingParent] = React.useState<Parent | null>(null);
  const [form, setForm] = React.useState<ParentFormValues>({
    lastName: '',
    firstName: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });
  const [formErrors, setFormErrors] = React.useState<ParentValidationErrors>({});
  const [duplicateParent, setDuplicateParent] = React.useState<Parent | null>(null);

  const [detailParent, setDetailParent] = React.useState<ParentListItem | null>(null);
  const [linkedStudents, setLinkedStudents] = React.useState<LinkedStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = React.useState<number | null>(null);
  const [linkRelationship, setLinkRelationship] = React.useState<ParentRelationship>('father');
  const [linkPrimary, setLinkPrimary] = React.useState(false);
  const [linkNotify, setLinkNotify] = React.useState(true);

  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  const reloadList = React.useCallback(
    async (searchOverride?: string) => {
      setLoadError(null);
      try {
        const snapshot = await fetchParentsSnapshot(searchOverride ?? search);
        setParents(snapshot.parents);
        setAllStudents(snapshot.allStudents);
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : 'Impossible de charger les parents.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [search]
  );

  const openDetail = React.useCallback(
    async (parentId: number) => {
      setFeedback(null);
      try {
        const db = await getDatabase();
        const repo = createStudentParentRepository(db);
        const [allParents, students] = await Promise.all([
          repo.listParents(),
          repo.listStudentsForParent(parentId),
        ]);
        const target = allParents.find((p) => p.id === parentId) ?? null;
        if (!target) {
          setFeedback({ type: 'error', message: 'Fiche parent introuvable.' });
          return;
        }
        setDetailParent(target);
        setLinkedStudents(students);
        setSelectedStudentId(null);
        setLinkRelationship('father');
        setLinkPrimary(false);
        setLinkNotify(true);
        setMode('detail');
      } catch (error) {
        setFeedback({
          type: 'error',
          message:
            error instanceof Error ? error.message : 'Impossible de charger la fiche parent.',
        });
      }
    },
    []
  );

  React.useEffect(() => {
    let active = true;
    void fetchParentsSnapshot('')
      .then(async (snapshot) => {
        if (!active) {
          return;
        }
        setParents(snapshot.parents);
        setAllStudents(snapshot.allStudents);
        setIsLoading(false);

        if (initialParentIdParam) {
          const parsedId = Number(initialParentIdParam);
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
          error instanceof Error ? error.message : 'Impossible de charger les parents.'
        );
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialParentIdParam, openDetail]);

  const openCreateForm = () => {
    setEditingParent(null);
    setDuplicateParent(null);
    setForm({
      lastName: '',
      firstName: '',
      phone: '',
      email: '',
      address: '',
      notes: '',
    });
    setFormErrors({});
    setFeedback(null);
    setMode('form');
  };

  const openEditForm = (parent: Parent) => {
    const names = splitNameDefaults(parent);
    setEditingParent(parent);
    setDuplicateParent(null);
    setForm({
      lastName: names.lastName,
      firstName: names.firstName,
      phone: parent.phone_raw,
      email: parent.email ?? '',
      address: parent.address ?? '',
      notes: parent.notes ?? '',
    });
    setFormErrors({});
    setFeedback(null);
    setMode('form');
  };

  const handleSaveParent = async () => {
    setFeedback(null);
    setDuplicateParent(null);
    const errors = validateParentForm(form);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSaving(true);
    try {
      const db = await getDatabase();
      const repo = createStudentParentRepository(db);

      if (editingParent) {
        const updated = await repo.updateParent(editingParent.id, {
          last_name: form.lastName.trim(),
          first_name: form.firstName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          notes: form.notes.trim() || null,
        });
        setFeedback({
          type: 'success',
          message: `Coordonnées de ${updated.full_name} mises à jour sans modifier ses liens élèves.`,
        });
        await reloadList();
        await openDetail(updated.id);
      } else {
        const existing = await repo.findParentByPhone(form.phone);
        if (existing) {
          setDuplicateParent(existing);
          setFeedback({
            type: 'warning',
            message: `Un parent avec ce numéro existe déjà : ${existing.full_name} (${existing.phone_normalized}). Vous pouvez l’associer directement à un élève sans créer de doublon.`,
          });
          setIsSaving(false);
          return;
        }

        const created = await repo.createParent({
          last_name: form.lastName.trim(),
          first_name: form.firstName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          notes: form.notes.trim() || null,
        });
        setFeedback({
          type: 'success',
          message: `Parent ${created.full_name} enregistré.`,
        });
        await reloadList();
        await openDetail(created.id);
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Erreur lors de l’enregistrement.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLinkStudent = async () => {
    if (!detailParent || !selectedStudentId) {
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      const db = await getDatabase();
      await createStudentParentRepository(db).linkStudentParent({
        student_id: selectedStudentId,
        parent_id: detailParent.id,
        relationship: linkRelationship,
        is_primary_contact: linkPrimary,
        receives_notifications: linkNotify,
      });
      setFeedback({
        type: 'success',
        message: 'Association parent-élève enregistrée.',
      });
      await reloadList();
      await openDetail(detailParent.id);
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const friendly = raw.includes('UNIQUE')
        ? 'Cet élève est déjà associé à ce parent.'
        : raw || 'Impossible d’associer cet élève.';
      setFeedback({ type: 'error', message: friendly });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmUnlinkStudent = (student: LinkedStudent) => {
    if (!detailParent) {
      return;
    }
    Alert.alert(
      'Dissocier l’élève',
      `Retirer le lien entre ${detailParent.full_name} et ${student.last_name} ${student.first_name} ? Aucune fiche ne sera supprimée.`,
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
                  student.id,
                  detailParent.id
                );
                setFeedback({
                  type: 'success',
                  message: 'Association supprimée sans supprimer les fiches.',
                });
                await reloadList();
                await openDetail(detailParent.id);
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

  const confirmDeleteParent = (parent: ParentListItem) => {
    Alert.alert(
      'Supprimer le parent',
      `Supprimer définitivement la fiche de ${parent.full_name} ? Cette action n’est autorisée que s’il n’a plus aucun élève ni historique.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const db = await getDatabase();
                await createStudentParentRepository(db).deleteParentIfUnused(parent.id);
                setDetailParent(null);
                setMode('list');
                setFeedback({ type: 'success', message: 'Parent supprimé.' });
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

  const availableStudentsToLink = detailParent
    ? allStudents.filter((s) => !linkedStudents.some((ls) => ls.id === s.id))
    : [];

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
                ? editingParent
                  ? 'Modifier le parent'
                  : 'Nouveau parent'
                : mode === 'detail'
                  ? 'Fiche parent'
                  : 'Parents & Tuteurs'
            }
            subtitle={
              mode === 'list'
                ? 'Téléphone unique · Liens multiples'
                : 'Gestion des parents et responsables légaux'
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
                setDuplicateParent(null);
                setMode('list');
              }}>
              <Text>← Retour à la liste des parents</Text>
            </Button>
          ) : null}

          {feedback ? (
            <StatusBanner variant={feedback.type} message={feedback.message}>
              {duplicateParent ? (
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => void openDetail(duplicateParent.id)}>
                  <Text>Ouvrir / Associer {duplicateParent.full_name}</Text>
                </Button>
              ) : null}
            </StatusBanner>
          ) : null}

          {mode === 'form' ? (
            <Card className="border-primary/25">
              <CardHeader>
                <CardTitle>
                  {editingParent ? editingParent.full_name : 'Ajouter un parent / tuteur'}
                </CardTitle>
                <CardDescription>
                  Le numéro de téléphone est normalisé et unique dans l’établissement.
                </CardDescription>
              </CardHeader>

              <CardContent className="gap-4">
                <View className="gap-1.5">
                  <Label nativeID="pa-last">Nom *</Label>
                  <Input
                    aria-labelledby="pa-last"
                    placeholder="Ex. Tazi"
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
                  <Label nativeID="pa-first">Prénom *</Label>
                  <Input
                    aria-labelledby="pa-first"
                    placeholder="Ex. Karim"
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
                  <Label nativeID="pa-phone">Numéro de téléphone *</Label>
                  <Input
                    aria-labelledby="pa-phone"
                    placeholder="Ex. +212 6 12 34 56 78"
                    keyboardType="phone-pad"
                    value={form.phone}
                    onChangeText={(text) => {
                      setForm((p) => ({ ...p, phone: text }));
                      setFormErrors((p) => ({ ...p, phone: undefined }));
                      setDuplicateParent(null);
                    }}
                  />
                  {formErrors.phone ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.phone}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="pa-email">E-mail (facultatif)</Label>
                  <Input
                    aria-labelledby="pa-email"
                    placeholder="parent@exemple.ma"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={form.email}
                    onChangeText={(text) => {
                      setForm((p) => ({ ...p, email: text }));
                      setFormErrors((p) => ({ ...p, email: undefined }));
                    }}
                  />
                  {formErrors.email ? (
                    <Text variant="small" className="text-destructive">
                      {formErrors.email}
                    </Text>
                  ) : null}
                </View>

                <View className="gap-1.5">
                  <Label nativeID="pa-address">Adresse (facultative)</Label>
                  <Input
                    aria-labelledby="pa-address"
                    placeholder="Adresse du domicile"
                    value={form.address}
                    onChangeText={(text) => setForm((p) => ({ ...p, address: text }))}
                  />
                </View>

                <View className="gap-1.5">
                  <Label nativeID="pa-notes">Notes (facultatif)</Label>
                  <Textarea
                    aria-labelledby="pa-notes"
                    placeholder="Horaires joignables, remarques…"
                    value={form.notes}
                    onChangeText={(text) => setForm((p) => ({ ...p, notes: text }))}
                  />
                </View>
              </CardContent>

              <CardFooter className="gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onPress={() => setMode(editingParent ? 'detail' : 'list')}>
                  <Text>Annuler</Text>
                </Button>
                <Button
                  className="flex-1"
                  disabled={isSaving}
                  onPress={() => void handleSaveParent()}>
                  <Text>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</Text>
                </Button>
              </CardFooter>
            </Card>
          ) : mode === 'detail' && detailParent ? (
            <View className="gap-4">
              <Card className="border-primary/25">
                <CardHeader className="gap-2">
                  <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-lg">{detailParent.full_name}</CardTitle>
                    <Badge variant="info">
                      <Phone size={12} color={palette.info} />
                      <Text>{detailParent.phone_normalized}</Text>
                    </Badge>
                  </View>
                  <CardDescription>
                    Téléphone saisi : {detailParent.phone_raw}
                  </CardDescription>
                </CardHeader>
                <CardContent className="gap-2">
                  <Separator />
                  <Text variant="small">
                    E-mail : <Text variant="muted">{detailParent.email ?? 'Non renseigné'}</Text>
                  </Text>
                  <Text variant="small">
                    Adresse :{' '}
                    <Text variant="muted">{detailParent.address ?? 'Non renseignée'}</Text>
                  </Text>
                  <Text variant="small">
                    Notes : <Text variant="muted">{detailParent.notes ?? 'Aucune'}</Text>
                  </Text>
                </CardContent>
                <CardFooter className="flex-row flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => openEditForm(detailParent)}>
                    <Pencil size={14} color={palette.primary} />
                    <Text>Modifier</Text>
                  </Button>
                  {linkedStudents.length === 0 &&
                  detailParent.justifications_count === 0 &&
                  detailParent.messages_count === 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => confirmDeleteParent(detailParent)}>
                      <Trash2 size={14} color={palette.destructive} />
                      <Text className="text-destructive">Supprimer</Text>
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2">
                    <GraduationCap size={18} color={palette.primary} />
                    <CardTitle className="text-base">Élèves associés</CardTitle>
                  </View>
                  <Badge variant="secondary">
                    <Text>{linkedStudents.length}</Text>
                  </Badge>
                </CardHeader>
                <CardContent className="gap-2.5">
                  {linkedStudents.length === 0 ? (
                    <Text variant="muted" className="text-xs">
                      Aucun élève associé à ce parent pour le moment.
                    </Text>
                  ) : (
                    linkedStudents.map((st) => (
                      <View
                        key={st.id}
                        className="gap-2 rounded-xl border border-border bg-muted/30 p-3">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <Text variant="small" className="font-semibold">
                            {st.last_name} {st.first_name}
                          </Text>
                          <View className="flex-row flex-wrap gap-1.5">
                            <Badge variant="info">
                              <Text>{getRelationshipLabel(st.relationship)}</Text>
                            </Badge>
                            {st.is_primary_contact === 1 ? (
                              <Badge variant="success">
                                <Text>Contact principal</Text>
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
                                pathname: '/students',
                                params: { studentId: String(st.id) },
                              })
                            }>
                            <Eye size={14} color={palette.info} />
                            <Text>Voir élève</Text>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onPress={() => confirmUnlinkStudent(st)}>
                            <Unlink size={14} color={palette.destructive} />
                            <Text className="text-destructive">Dissocier</Text>
                          </Button>
                        </View>
                      </View>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Associer un élève</CardTitle>
                  <CardDescription>
                    Un même parent peut être associé à plusieurs élèves (fratrie).
                  </CardDescription>
                </CardHeader>
                <CardContent className="gap-3">
                  {availableStudentsToLink.length === 0 ? (
                    <Text variant="muted" className="text-xs">
                      Tous les élèves enregistrés sont déjà associés à ce parent (ou aucun élève n’est encore créé).
                    </Text>
                  ) : (
                    <>
                      <View className="flex-row flex-wrap gap-2">
                        {availableStudentsToLink.map((st) => (
                          <Button
                            key={st.id}
                            variant={selectedStudentId === st.id ? 'default' : 'outline'}
                            size="sm"
                            onPress={() => setSelectedStudentId(st.id)}>
                            <Text>
                              {st.last_name} {st.first_name}
                            </Text>
                          </Button>
                        ))}
                      </View>

                      <View className="gap-2">
                        <Label>Relation avec l’élève</Label>
                        <View className="flex-row flex-wrap gap-2">
                          {(['father', 'mother', 'guardian'] as const).map((rel) => (
                            <Button
                              key={rel}
                              variant={linkRelationship === rel ? 'default' : 'outline'}
                              size="sm"
                              onPress={() => setLinkRelationship(rel)}>
                              <Text>{getRelationshipLabel(rel)}</Text>
                            </Button>
                          ))}
                        </View>
                      </View>

                      <View className="flex-row flex-wrap gap-2">
                        <Button
                          variant={linkPrimary ? 'default' : 'outline'}
                          size="sm"
                          onPress={() => setLinkPrimary((v) => !v)}>
                          <Star
                            size={14}
                            color={linkPrimary ? palette.onPrimary : palette.warning}
                          />
                          <Text>Contact principal</Text>
                        </Button>
                        <Button
                          variant={linkNotify ? 'secondary' : 'outline'}
                          size="sm"
                          onPress={() => setLinkNotify((v) => !v)}>
                          <Bell size={14} color={palette.info} />
                          <Text>
                            {linkNotify ? 'Notifications activées' : 'Notifications désactivées'}
                          </Text>
                        </Button>
                      </View>
                    </>
                  )}
                </CardContent>
                {availableStudentsToLink.length > 0 ? (
                  <CardFooter>
                    <Button
                      className="flex-1"
                      disabled={isSaving || !selectedStudentId}
                      onPress={() => void handleLinkStudent()}>
                      <Link2 size={16} color={palette.onPrimary} />
                      <Text>Associer l’élève</Text>
                    </Button>
                  </CardFooter>
                ) : null}
              </Card>
            </View>
          ) : (
            <View className="gap-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text variant="muted" className="flex-1">
                  {parents.length} parent(s) enregistré(s)
                </Text>
                <Button size="sm" onPress={openCreateForm}>
                  <UserPlus size={16} color={palette.onPrimary} />
                  <Text>Nouveau parent</Text>
                </Button>
              </View>

              <Card>
                <CardContent className="pt-5">
                  <View className="flex-row items-center gap-2 rounded-lg border border-input bg-background px-3">
                    <Search size={16} color={palette.muted} />
                    <Input
                      className="h-10 flex-1 border-0 bg-transparent px-0 shadow-none"
                      placeholder="Rechercher par nom ou téléphone…"
                      value={search}
                      onChangeText={(text) => {
                        setSearch(text);
                        void reloadList(text);
                      }}
                    />
                    {search ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onPress={() => {
                          setSearch('');
                          void reloadList('');
                        }}>
                        <X size={16} color={palette.muted} />
                      </Button>
                    ) : null}
                  </View>
                </CardContent>
              </Card>

              {isLoading ? (
                <Card>
                  <CardContent className="flex-row items-center gap-3 py-6">
                    <ActivityIndicator size="small" color={palette.primary} />
                    <Text variant="muted">Chargement des parents…</Text>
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
              ) : parents.length === 0 ? (
                <Card className="border-dashed">
                  <CardHeader className="items-center">
                    <View className="mb-1 h-12 w-12 items-center justify-center rounded-2xl bg-info/12">
                      <Users size={24} color={palette.info} />
                    </View>
                    <CardTitle>Aucun parent enregistré</CardTitle>
                    <CardDescription className="text-center">
                      Ajoutez les parents ou responsables légaux pour les associer aux élèves.
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-center">
                    <Button onPress={openCreateForm}>
                      <Plus size={16} color={palette.onPrimary} />
                      <Text>Ajouter un parent</Text>
                    </Button>
                  </CardFooter>
                </Card>
              ) : (
                <View className="gap-3">
                  {parents.map((p) => (
                    <Card key={p.id}>
                      <CardHeader className="gap-2">
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <CardTitle className="text-base">{p.full_name}</CardTitle>
                          <Badge variant="info">
                            <Phone size={12} color={palette.info} />
                            <Text>{p.phone_normalized}</Text>
                          </Badge>
                        </View>
                        <CardDescription>
                          {p.students_count} élève(s)
                          {p.student_names ? ` : ${p.student_names}` : ''}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => void openDetail(p.id)}>
                          <Eye size={14} color={palette.info} />
                          <Text>Fiche</Text>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onPress={() => openEditForm(p)}>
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
