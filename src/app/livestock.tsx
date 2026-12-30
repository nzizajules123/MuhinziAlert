import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, ChipRow, Field, OfflineBanner, ScreenHeader, Sheet, useToolStyles } from '@/components/muhinzi/ToolKit';
import { Card } from '@/components/ui/primitives';
import { livestockText, LivestockLabel } from '@/constants/livestockText';
import { useApp } from '@/context/AppContext';
import {
  AI_VET_DISCLAIMER, buildLivestockAlerts, buildLivestockCalendarTasks, calculateDailyRation, LIVESTOCK_SPECS,
} from '@/services/livestock';
import {
  ageMonths, appendEvent, archiveGroup, dashboard, editAnimal, emptyLedger, EVENT_KINDS, expectedBirth,
  moveAnimal, newLivestockId, normalizeGroups, registerAnimal, today, validDate,
} from '@/services/livestockLedger';
import { AnimalSex, LivestockEventKind, LivestockHousing, LivestockLedger, LivestockProfile, LivestockPurpose, LivestockSpecies } from '@/types/app';

const speciesList = Object.keys(LIVESTOCK_SPECS) as LivestockSpecies[];
const purposes: LivestockPurpose[] = ['dairy', 'meat', 'eggs', 'breeding', 'dual'];
const housing: LivestockHousing[] = ['zero-grazing', 'free-range', 'mixed', 'coop', 'hutch'];
type Form = 'group' | 'animal' | 'event' | 'transfer' | 'archiveGroup' | 'archiveAnimal' | 'editGroup' | 'editAnimal';
const quantityKinds: LivestockEventKind[] = ['weight', 'feeding', 'milk', 'eggs', 'meat'];
const moneyKinds: LivestockEventKind[] = ['feedExpense', 'vetExpense', 'purchase', 'sale'];

export default function LivestockScreen() {
  const { profile, weather, updateProfile, addTasks } = useApp();
  const router = useRouter();
  const ts = useToolStyles();
  const lang = profile.language;
  const t = (key: LivestockLabel) => livestockText(key, lang);
  const ledger = useMemo(() => profile.livestockLedger ?? emptyLedger(), [profile.livestockLedger]);
  const groups = useMemo(() => normalizeGroups(profile.livestockProfiles ?? [], ledger), [profile.livestockProfiles, ledger]);
  const activeGroups = groups.filter(g => !g.archivedAt);
  const animals = ledger.animals.filter(a => !a.archivedAt);
  const stats = useMemo(() => dashboard(groups, ledger), [groups, ledger]);
  const weatherAlerts = useMemo(() => buildLivestockAlerts(groups.filter(g => !g.archivedAt), weather, profile.district, lang), [groups, weather, profile.district, lang]);
  const [tab, setTab] = useState<LivestockLabel>('dashboard');
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [species, setSpecies] = useState<LivestockSpecies>('cattle');
  const [purpose, setPurpose] = useState<LivestockPurpose>('dairy');
  const [house, setHouse] = useState<LivestockHousing>('zero-grazing');
  const [sex, setSex] = useState<AnimalSex>('unknown');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [count, setCount] = useState('0');
  const [tag, setTag] = useState('');
  const [breed, setBreed] = useState('');
  const [birth, setBirth] = useState('');
  const [age, setAge] = useState('');
  const [groupId, setGroupId] = useState('');
  const [animalId, setAnimalId] = useState('');
  const [damId, setDamId] = useState('');
  const [claim, setClaim] = useState(false);
  const [kind, setKind] = useState<LivestockEventKind>('health');
  const [date, setDate] = useState(today);
  const [due, setDue] = useState('');
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState('');
  const [amount, setAmount] = useState('');
  const [scheduled, setScheduled] = useState(false);

  function open(next: Form, id = '') {
    setError(''); setNotice(''); setForm(next); setSpecies('cattle'); setPurpose('dairy');
    setHouse('zero-grazing'); setSex('unknown'); setName(''); setLocation(''); setCount('0');
    setTag(''); setBreed(''); setBirth(''); setAge(''); setGroupId(''); setDamId('');
    setAnimalId(id); setClaim(false); setKind('health'); setDate(today()); setDue('');
    setNotes(''); setQuantity(''); setAmount(''); setScheduled(false);
  }
  function offspring(id: string) {
    open('animal');
    const mother = ledger.animals.find(a => a.id === id);
    if (mother) { setDamId(id); setSpecies(mother.species); }
  }
  function fail(e: unknown) {
    const code = e instanceof Error ? e.message : '';
    const keys: Record<string, LivestockLabel> = { tag: 'tagError', date: 'dateError', number: 'numberError', group: 'groupError', animal: 'groupError' };
    setError(t(keys[code] ?? 'error'));
  }
  async function persist(nextGroups: LivestockProfile[], nextLedger: LivestockLedger) {
    // Firestore does not accept undefined fields; omit optional values before saving.
    const clean = JSON.parse(JSON.stringify({ livestockProfiles: nextGroups, livestockLedger: nextLedger })) as {
      livestockProfiles: LivestockProfile[]; livestockLedger: LivestockLedger;
    };
    await updateProfile({ ...clean, modes: Array.from(new Set([...(profile.modes ?? ['crops']), 'livestock' as const])) }, { deferSync: true });
  }
  async function save() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      let nextGroups = groups;
      let nextLedger = ledger;
      if (form === 'group' || form === 'editGroup') {
        const n = Number(count);
        if (!name.trim() || !/^\d+$/.test(count) || !Number.isSafeInteger(n)) throw new Error('number');
        const values = { name: name.trim(), location: location.trim() || undefined, species, purpose, housing: house,
          headcount: n, unregisteredCount: n };
        nextGroups = form === 'group' ? [...groups, { id: newLivestockId(), ...values }]
          : normalizeGroups(groups.map(g => g.id === groupId ? { ...g, ...values } : g), ledger);
      } else if (form === 'animal') {
        const result = registerAnimal(groups, ledger, { tag, species, breed: breed.trim() || undefined, sex,
          birthDate: birth || undefined, estimatedAgeMonths: age === '' ? undefined : Number(age),
          groupId: groupId || undefined, damId: damId || undefined }, claim);
        nextGroups = result.groups; nextLedger = result.ledger;
        const registered = nextLedger.animals[nextLedger.animals.length - 1];
        if (damId) nextLedger = appendEvent(nextGroups, nextLedger, { kind: 'birth', date: birth || today(), animalId: damId, notes: registered.tag });
        if (quantity !== '') nextLedger = appendEvent(nextGroups, nextLedger, { kind: 'weight', date: today(), animalId: registered.id, quantity: Number(quantity) });
      } else if (form === 'editAnimal') {
        nextLedger = editAnimal(ledger, animalId, { tag, breed: breed.trim() || undefined, sex,
          birthDate: birth || undefined, estimatedAgeMonths: age === '' ? undefined : Number(age) });
      } else if (form === 'transfer' || form === 'archiveAnimal') {
        const result = moveAnimal(groups, ledger, animalId, groupId || undefined, form === 'archiveAnimal');
        nextGroups = result.groups; nextLedger = result.ledger;
      } else if (form === 'archiveGroup') {
        const result = archiveGroup(groups, ledger, groupId);
        nextGroups = result.groups; nextLedger = result.ledger;
      } else if (form === 'event') {
        if (scheduled && (!validDate(date) || date < today())) throw new Error('date');
        const targetSpecies = animals.find(a => a.id === animalId)?.species ?? activeGroups.find(g => g.id === groupId)?.species;
        const nextDue = scheduled ? date : due || (kind === 'mating' && targetSpecies && validDate(date) ? expectedBirth(targetSpecies, date) : '');
        nextLedger = appendEvent(groups, ledger, { kind, date, animalId: animalId || undefined, groupId: groupId || undefined,
          notes: notes.trim() || undefined, quantity: quantity === '' ? undefined : Number(quantity),
          amount: amount === '' ? undefined : Number(amount), dueDate: nextDue || undefined, scheduled });
        await persist(nextGroups, nextLedger);
        setForm(null); setNotice(t('saved'));
        if (nextDue) {
          try {
            await addTasks([{ title: t(kind) + ' · ' + (animals.find(a => a.id === animalId)?.tag ?? activeGroups.find(g => g.id === groupId)?.name ?? t('groups')),
              date: nextDue, category: 'other', source: 'user', link: '/livestock' }]);
          } catch { setNotice(t('saved') + ' ' + t('error')); }
        }
        return;
      }
      await persist(nextGroups, nextLedger);
      setForm(null); setNotice(t('saved'));
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  async function complete(id: string) {
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      await persist(groups, { ...ledger, events: ledger.events.map(e => e.id === id ? { ...e, completed: true } : e) });
      setNotice(t('saved'));
    } catch { setNotice(t('error')); } finally { setBusy(false); }
  }
  function editGroup(id: string) {
    const g = groups.find(x => x.id === id);
    if (!g) return;
    open('editGroup'); setGroupId(id); setName(g.name || LIVESTOCK_SPECS[g.species].label[lang]);
    setLocation(g.location ?? ''); setSpecies(g.species); setPurpose(g.purpose); setHouse(g.housing);
    setCount(String(g.unregisteredCount ?? 0));
  }
  function editIndividual(id: string) {
    const a = animals.find(x => x.id === id);
    if (!a) return;
    open('editAnimal', id); setTag(a.tag); setBreed(a.breed ?? ''); setSex(a.sex);
    setBirth(a.birthDate ?? ''); setAge(a.estimatedAgeMonths?.toString() ?? '');
  }
  async function scheduleCare(g: LivestockProfile) {
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      await addTasks(buildLivestockCalendarTasks(g, lang).map(task => ({
        title: task.title, date: task.date, category: task.category, source: 'ai', link: '/livestock',
      })));
      setNotice(t('saved'));
    } catch { setNotice(t('error')); } finally { setBusy(false); }
  }
  const groupChoices = (selectedSpecies?: LivestockSpecies) => (
    <ChipRow>
      <Chip label={t('noGroup')} selected={!groupId} onPress={() => setGroupId('')} />
      {activeGroups.filter(g => !selectedSpecies || g.species === selectedSpecies).map(g =>
        <Chip key={g.id} label={g.name || LIVESTOCK_SPECS[g.species].label[lang] + ' · ' + g.headcount}
          selected={groupId === g.id} onPress={() => setGroupId(g.id)} />)}
    </ChipRow>
  );
  const targetName = (a?: string, g?: string) => a
    ? ledger.animals.find(x => x.id === a)?.tag ?? a
    : groups.find(x => x.id === g)?.name ?? (groups.find(x => x.id === g) ? LIVESTOCK_SPECS[groups.find(x => x.id === g)!.species].label[lang] : g ?? '');
  const eventCard = (e: LivestockLedger['events'][number], reminder = false) => (
    <Card key={e.id}>
      <Text style={ts.h3}>{t(e.kind)} · {targetName(e.animalId, e.groupId)}</Text>
      <Text style={ts.muted}>{reminder ? e.dueDate : e.date}
        {e.quantity !== undefined ? ' · ' + e.quantity : ''}{e.amount !== undefined ? ' · ' + e.amount + ' RWF' : ''}</Text>
      {!!e.notes && <Text style={ts.body}>{e.notes}</Text>}
      {(reminder || (e.kind === 'health' && !e.completed)) &&
        <Button label={t('complete')} variant="soft" disabled={busy} onPress={() => complete(e.id)} />}
    </Card>
  );
  return (
    <SafeAreaView style={ts.safeArea} edges={['top']}>
      <ScreenHeader title={t('title')} subtitle={profile.district + ' · ' + profile.sector} />
      <OfflineBanner />
      <ScrollView contentContainerStyle={ts.scroll} showsVerticalScrollIndicator={false}>
        <ChipRow>{(['dashboard', 'groups', 'animals', 'history', 'reminders'] as LivestockLabel[]).map(k =>
          <Chip key={k} label={t(k)} selected={tab === k} onPress={() => { setTab(k); setNotice(''); }} />)}</ChipRow>
        {busy && <ActivityIndicator />}
        {!!notice && <Text accessibilityRole="alert" style={ts.body}>{notice}</Text>}
        {tab === 'dashboard' && <>
          <Card>
            <Text style={ts.h3}>{t('dashboard')}</Text>
            <Text style={ts.body}>{t('total')}: {stats.total}  ·  {t('groupCount')}: {stats.groups}</Text>
            <Text style={ts.h3}>{t('distribution')}</Text>
            {speciesList.map(s => <Text key={s} style={ts.muted}>{LIVESTOCK_SPECS[s].label[lang]}: {stats.species[s] ?? 0}</Text>)}
          </Card>
          <Card>
            <Text style={ts.h3}>{t('history')}</Text>
            <Text style={ts.body}>{t('milk')}: {stats.milk} · {t('eggs')}: {stats.eggs} · {t('meat')}: {stats.meat}</Text>
            <Text style={ts.body}>{t('revenue')}: {stats.revenue} RWF</Text>
            <Text style={ts.body}>{t('expenses')}: {stats.expenses} RWF</Text>
            <Text style={ts.h3}>{t('profit')}: {stats.profit} RWF</Text>
          </Card>
          <Text style={ts.h3}>{t('alert')}</Text>
          {stats.health.map(e => eventCard(e, false))}
          {weatherAlerts.map(a => <Card key={a.id}><Text style={ts.h3}>{a.title}</Text><Text style={ts.body}>{a.message}</Text></Card>)}
          <Text style={ts.h3}>{t('reminders')}</Text>
          {stats.reminders.length ? stats.reminders.map(e => eventCard(e, true)) : <Text style={ts.muted}>{t('empty')}</Text>}
          <Button label={t('addEvent')} onPress={() => open('event')} />
          <Card>
            <Text style={ts.muted}>{AI_VET_DISCLAIMER[lang]}</Text>
            <Button label={t('vetCheck')} variant="soft" onPress={() => router.push({ pathname: '/advisor', params: { photo: '1', domain: 'livestock' } })} />
          </Card>
          <Card>
            <Text style={ts.h3}>{t('biosecurity')}</Text>
            <Text style={ts.body}>{t('isolate')}</Text>
            <Text style={ts.body}>{t('disinfect')}</Text>
          </Card>
        </>}
        {tab === 'groups' && <>
          <Button label={t('addGroup')} onPress={() => open('group')} />
          {!activeGroups.length && <Text style={ts.muted}>{t('empty')}</Text>}
          {activeGroups.map(g => {
            const r = calculateDailyRation(g, weather);
            return <Card key={g.id}>
              <Text style={ts.h3}>{g.name || LIVESTOCK_SPECS[g.species].label[lang]} · {g.headcount}</Text>
              <Text style={ts.muted}>{LIVESTOCK_SPECS[g.species].label[lang]} · {t(g.purpose)} · {t(g.housing)} {g.location ? ' · ' + g.location : ''}</Text>
              <Text style={ts.h3}>{t('ration')}</Text>
              <Text style={ts.body}>{t('fodder')}: {r.fodderKg} · {t('concentrate')}: {r.concentrateKg} · {t('water')}: {r.waterLiters}</Text>
              <Button label={t('addEvent')} variant="soft" onPress={() => { open('event'); setGroupId(g.id); }} />
              <Button label={t('care')} variant="soft" disabled={busy} onPress={() => scheduleCare(g)} />
              <Button label={t('edit')} variant="soft" onPress={() => editGroup(g.id)} />
              <Button label={t('archive')} variant="danger" onPress={() => { open('archiveGroup'); setGroupId(g.id); }} />
            </Card>;
          })}
        </>}
        {tab === 'animals' && <>
          <Button label={t('addAnimal')} onPress={() => open('animal')} />
          {!animals.length && <Text style={ts.muted}>{t('empty')}</Text>}
          {animals.map(a => <Card key={a.id}>
            <Text style={ts.h3}>{a.tag} · {LIVESTOCK_SPECS[a.species].label[lang]}</Text>
            <Text style={ts.muted}>{a.breed} · {t(a.sex)} · {a.birthDate ? ageMonths(a.birthDate) : a.estimatedAgeMonths ?? '—'} {t('age')}</Text>
            <Text style={ts.muted}>{targetName(undefined, a.groupId) || t('noGroup')}</Text>
            {ledger.events.filter(e => e.animalId === a.id && e.kind === 'weight').sort((x, y) => y.date.localeCompare(x.date)).slice(0, 1)
              .map(e => <Text key={e.id} style={ts.body}>{t('weight')}: {e.quantity} · {e.date}</Text>)}
            <Button label={t('addEvent')} variant="soft" onPress={() => open('event', a.id)} />
            <Button label={t('edit')} variant="soft" onPress={() => editIndividual(a.id)} />
            {a.sex === 'female' && <Button label={t('offspring')} variant="soft" onPress={() => offspring(a.id)} />}
            <Button label={t('transfer')} variant="soft" onPress={() => { open('transfer', a.id); setGroupId(a.groupId ?? ''); }} />
            <Button label={t('archive')} variant="danger" onPress={() => open('archiveAnimal', a.id)} />
          </Card>)}
        </>}
        {tab === 'history' && <>
          <Button label={t('addEvent')} onPress={() => open('event')} />
          {ledger.events.length ? [...ledger.events].sort((a, b) => b.date.localeCompare(a.date)).map(e => eventCard(e)) : <Text style={ts.muted}>{t('empty')}</Text>}
        </>}
        {tab === 'reminders' && <>
          <Button label={t('addEvent')} onPress={() => open('event')} />
          {stats.reminders.length ? stats.reminders.map(e => eventCard(e, true)) : <Text style={ts.muted}>{t('empty')}</Text>}
        </>}
      </ScrollView>
      <Sheet visible={!!form} title={t(form === 'group' ? 'addGroup' : form === 'editGroup' ? 'editGroup' : form === 'animal' ? 'addAnimal' : form === 'editAnimal' ? 'editAnimal' : form === 'event' ? 'addEvent' : form === 'transfer' ? 'transfer' : 'archive')} onClose={() => { if (!busy) setForm(null); }}>
        {(form === 'group' || form === 'editGroup') && <>
          <Field label={t('name')} value={name} onChangeText={setName} />
          <Field label={t('location')} value={location} onChangeText={setLocation} />
          <Text style={ts.h3}>{t('species')}</Text>
          {form === 'group' ? <ChipRow>{speciesList.map(s => <Chip key={s} label={LIVESTOCK_SPECS[s].label[lang]} selected={s === species} onPress={() => setSpecies(s)} />)}</ChipRow>
            : <Text style={ts.muted}>{LIVESTOCK_SPECS[species].label[lang]}</Text>}
          <Text style={ts.h3}>{t('purpose')}</Text>
          <ChipRow>{purposes.map(p => <Chip key={p} label={t(p)} selected={p === purpose} onPress={() => setPurpose(p)} />)}</ChipRow>
          <Text style={ts.h3}>{t('housing')}</Text>
          <ChipRow>{housing.map(h => <Chip key={h} label={t(h)} selected={h === house} onPress={() => setHouse(h)} />)}</ChipRow>
          <Field label={t('unregistered')} value={count} onChangeText={setCount} keyboardType="number-pad" />
        </>}
        {(form === 'animal' || form === 'editAnimal') && <>
          <Field label={t('tag')} value={tag} onChangeText={setTag} />
          {form === 'animal' && <>
            <Text style={ts.h3}>{t('species')}</Text>
            <ChipRow>{speciesList.map(s => <Chip key={s} label={LIVESTOCK_SPECS[s].label[lang]} selected={s === species} onPress={() => { setSpecies(s); setGroupId(''); }} />)}</ChipRow>
          </>}
          <Field label={t('breed')} value={breed} onChangeText={setBreed} />
          <Text style={ts.h3}>{t('sex')}</Text>
          <ChipRow>{(['female', 'male', 'unknown'] as AnimalSex[]).map(s => <Chip key={s} label={t(s)} selected={s === sex} onPress={() => setSex(s)} />)}</ChipRow>
          <Field label={t('birthDate')} value={birth} onChangeText={setBirth} />
          <Field label={t('age')} value={age} onChangeText={setAge} keyboardType="number-pad" />
          {form === 'animal' && <Field label={t('weight')} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />}
          {form === 'animal' && <><Text style={ts.h3}>{t('groups')}</Text>{groupChoices(species)}</>}
          {form === 'animal' && !!groupId && <ChipRow>
            <Chip label={t('newMember')} selected={!claim} onPress={() => setClaim(false)} />
            <Chip label={t('claim')} selected={claim} onPress={() => setClaim(true)} />
          </ChipRow>}
          {damId && <Text style={ts.muted}>{t('offspring')} · {targetName(damId)}</Text>}
        </>}
        {form === 'transfer' && groupChoices(animals.find(a => a.id === animalId)?.species)}
        {form === 'archiveGroup' && <Text style={ts.body}>{t('archiveGroup')}</Text>}
        {form === 'archiveAnimal' && <Text style={ts.body}>{t('archiveAnimal')}</Text>}
        {form === 'event' && <>
          <Text style={ts.h3}>{t('kind')}</Text>
          <ChipRow>{EVENT_KINDS.map(k => <Chip key={k} label={t(k)} selected={k === kind} onPress={() => { setKind(k); setScheduled(false); setQuantity(''); setAmount(''); }} />)}</ChipRow>
          {(['health', 'vaccination', 'deworming', 'treatment', 'vet', 'mating', 'pregnancy', 'birth'] as LivestockEventKind[]).includes(kind) &&
            <ChipRow>
              <Chip label={t('record')} selected={!scheduled} onPress={() => setScheduled(false)} />
              <Chip label={t('schedule')} selected={scheduled} onPress={() => setScheduled(true)} />
            </ChipRow>}
          <Text style={ts.h3}>{t('animals')} / {t('groups')}</Text>
          <ChipRow>
            {animals.map(a => <Chip key={a.id} label={a.tag} selected={animalId === a.id} onPress={() => { setAnimalId(a.id); setGroupId(''); }} />)}
            {activeGroups.map(g => <Chip key={g.id} label={g.name || LIVESTOCK_SPECS[g.species].label[lang]} selected={groupId === g.id}
              onPress={() => { setGroupId(g.id); setAnimalId(''); }} />)}
          </ChipRow>
          <Field label={t('date')} value={date} onChangeText={setDate} />
          {!scheduled && <Field label={t('due')} value={due} onChangeText={setDue} />}
          {!scheduled && kind === 'mating' && !!(animalId || groupId) &&
            <Text style={ts.muted}>{t('expected')}: {due || (validDate(date)
              ? expectedBirth(animals.find(a => a.id === animalId)?.species ?? activeGroups.find(g => g.id === groupId)?.species ?? 'cattle', date) : '—')}</Text>}
          {!scheduled && quantityKinds.includes(kind) && <Field label={t(kind === 'weight' ? 'weight' : 'quantity')} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />}
          {!scheduled && moneyKinds.includes(kind) && <Field label={t('amount')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />}
          <Field label={t('notes')} value={notes} onChangeText={setNotes} multiline />
        </>}
        {!!error && <Text accessibilityRole="alert" style={ts.body}>{error}</Text>}
        <Button label={t(busy ? 'saving' : 'save')} disabled={busy} onPress={save} />
        <Button label={t('cancel')} variant="soft" disabled={busy} onPress={() => setForm(null)} />
      </Sheet>
    </SafeAreaView>
  );
}
