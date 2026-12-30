import {
  AnimalSex, LivestockAnimal, LivestockEvent, LivestockEventKind, LivestockLedger,
  LivestockProfile, LivestockSpecies,
} from '../types/app';
import { LIVESTOCK_SPECS } from './livestock';

export const EVENT_KINDS: LivestockEventKind[] = [
  'health', 'vaccination', 'deworming', 'treatment', 'vet', 'feeding', 'weight',
  'mating', 'pregnancy', 'birth', 'milk', 'eggs', 'meat', 'feedExpense',
  'vetExpense', 'purchase', 'sale',
];
export const emptyLedger = (): LivestockLedger => ({ animals: [], events: [] });
export const newLivestockId = () => `lv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function addDays(date: string, days: number) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function ageMonths(birth: string, at = today()) {
  if (!validDate(birth) || birth > at) return 0;
  const [y, m, day] = birth.split('-').map(Number);
  const [ay, am, ad] = at.split('-').map(Number);
  return Math.max(0, (ay - y) * 12 + am - m - (ad < day ? 1 : 0));
}
export function expectedBirth(species: LivestockSpecies, matingDate: string) {
  if (!validDate(matingDate)) throw new Error('date');
  return addDays(matingDate, LIVESTOCK_SPECS[species].gestationDays);
}

// Legacy counts remain available until an existing animal is identified.
export function normalizeGroups(groups: LivestockProfile[], ledger: LivestockLedger) {
  return groups.map(g => {
    const identified = ledger.animals.filter(a => !a.archivedAt && a.groupId === g.id).length;
    const unregisteredCount = g.unregisteredCount ?? Math.max(0, g.headcount - identified);
    return { ...g, unregisteredCount, headcount: unregisteredCount + identified };
  });
}
export function registerAnimal(
  groups: LivestockProfile[], ledger: LivestockLedger,
  input: Omit<LivestockAnimal, 'id' | 'archivedAt'>, claimExisting = false
) {
  const tag = input.tag.trim();
  if (!tag || ledger.animals.some(a => a.tag.trim().toLowerCase() === tag.toLowerCase())) throw new Error('tag');
  if (!(input.species in LIVESTOCK_SPECS) || !(['female', 'male', 'unknown'] as AnimalSex[]).includes(input.sex)) throw new Error('animal');
  if (input.birthDate && (!validDate(input.birthDate) || input.birthDate > today())) throw new Error('date');
  if (input.estimatedAgeMonths !== undefined && (!Number.isInteger(input.estimatedAgeMonths) || input.estimatedAgeMonths < 0)) throw new Error('number');
  const nextGroups = normalizeGroups(groups, ledger);
  if (input.damId && !ledger.animals.some(a => a.id === input.damId && a.species === input.species && a.sex === 'female')) throw new Error('animal');
  const group = nextGroups.find(g => g.id === input.groupId && !g.archivedAt);
  if (input.groupId && (!group || group.species !== input.species)) throw new Error('group');
  if (claimExisting) {
    if (!group || !group.unregisteredCount) throw new Error('group');
    group.unregisteredCount--;
  }
  const next = { ...ledger, animals: [...ledger.animals, { ...input, tag, id: newLivestockId() }] };
  return { groups: normalizeGroups(nextGroups, next), ledger: next };
}
export function moveAnimal(groups: LivestockProfile[], ledger: LivestockLedger, id: string, groupId?: string, archive = false) {
  const animal = ledger.animals.find(a => a.id === id && !a.archivedAt);
  if (!animal) throw new Error('animal');
  const group = groups.find(g => g.id === groupId && !g.archivedAt);
  if (groupId && (!group || group.species !== animal.species)) throw new Error('group');
  const normalized = normalizeGroups(groups, ledger);
  const next = { ...ledger, animals: ledger.animals.map(a => a.id === id
    ? { ...a, groupId: archive ? undefined : groupId, archivedAt: archive ? new Date().toISOString() : undefined } : a),
    events: [{ id: newLivestockId(), kind: archive ? 'animalArchive' as const : 'groupTransfer' as const,
      date: today(), animalId: id, fromGroupId: animal.groupId, toGroupId: archive ? undefined : groupId }, ...ledger.events] };
  return { groups: normalizeGroups(normalized, next), ledger: next };
}
export function editAnimal(ledger: LivestockLedger, id: string, patch: Pick<LivestockAnimal, 'tag' | 'breed' | 'sex' | 'birthDate' | 'estimatedAgeMonths'>) {
  const current = ledger.animals.find(a => a.id === id && !a.archivedAt);
  if (!current) throw new Error('animal');
  // Reuse registration validation while excluding the current tag.
  const others = { ...ledger, animals: ledger.animals.filter(a => a.id !== id) };
  registerAnimal([], others, { ...patch, species: current.species });
  return { ...ledger, animals: ledger.animals.map(a => a.id === id ? { ...a, ...patch, tag: patch.tag.trim() } : a) };
}
export function archiveGroup(groups: LivestockProfile[], ledger: LivestockLedger, id: string) {
  const normalized = normalizeGroups(groups, ledger);
  const next = { ...ledger, animals: ledger.animals.map(a => a.groupId === id && !a.archivedAt ? { ...a, groupId: undefined } : a),
    events: [{ id: newLivestockId(), kind: 'groupArchive' as const, date: today(), groupId: id }, ...ledger.events] };
  return {
    groups: normalizeGroups(normalized.map(g => g.id === id ? { ...g, archivedAt: new Date().toISOString() } : g), next),
    ledger: next,
  };
}
export function appendEvent(groups: LivestockProfile[], ledger: LivestockLedger, input: Omit<LivestockEvent, 'id'>) {
  if (!EVENT_KINDS.includes(input.kind) || !validDate(input.date) || (input.dueDate && !validDate(input.dueDate))) throw new Error('date');
  if (input.animalId && !ledger.animals.some(a => a.id === input.animalId && !a.archivedAt)) throw new Error('animal');
  if (input.groupId && !groups.some(g => g.id === input.groupId && !g.archivedAt)) throw new Error('group');
  if (input.animalId && input.groupId) throw new Error('group');
  if (!input.animalId && !input.groupId) throw new Error('group');
  if ([input.quantity, input.amount].some(n => n !== undefined && (!Number.isFinite(n) || n < 0))) throw new Error('number');
  if (['weight', 'feeding', 'milk', 'eggs', 'meat'].includes(input.kind) && !input.quantity) throw new Error('number');
  if (['feedExpense', 'vetExpense', 'purchase', 'sale'].includes(input.kind) && !input.amount) throw new Error('number');
  if (input.dueDate && input.dueDate < input.date) throw new Error('date');
  return { ...ledger, events: [{ ...input, id: newLivestockId() }, ...ledger.events] };
}
export function dashboard(groups: LivestockProfile[], ledger: LivestockLedger) {
  const active = normalizeGroups(groups, ledger).filter(g => !g.archivedAt);
  const groupedIds = new Set(active.map(g => g.id));
  const loose = ledger.animals.filter(a => !a.archivedAt && (!a.groupId || !groupedIds.has(a.groupId)));
  const species: Partial<Record<LivestockSpecies, number>> = {};
  active.forEach(g => { species[g.species] = (species[g.species] ?? 0) + g.headcount; });
  loose.forEach(a => { species[a.species] = (species[a.species] ?? 0) + 1; });
  const sum = (kinds: LivestockEventKind[], field: 'quantity' | 'amount') =>
    ledger.events.filter(e => kinds.includes(e.kind)).reduce((s, e) => s + (e[field] ?? 0), 0);
  const revenue = sum(['sale'], 'amount');
  const expenses = sum(['feedExpense', 'vetExpense', 'purchase'], 'amount');
  return {
    total: active.reduce((s, g) => s + g.headcount, 0) + loose.length,
    groups: active.length, species, revenue, expenses, profit: revenue - expenses,
    milk: sum(['milk'], 'quantity'), eggs: sum(['eggs'], 'quantity'), meat: sum(['meat'], 'quantity'),
    reminders: ledger.events.filter(e => e.dueDate && !e.completed).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!)),
    health: ledger.events.filter(e => e.kind === 'health' && !e.completed && (!e.scheduled || e.date <= today())),
  };
}
