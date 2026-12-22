import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';
import { BRAND } from '@/config/brand';
import type { Exercise, WorkoutTemplate, WorkoutLog, ProgressRecord } from '@/types/models';

export function ExercisesPage() {
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) || [];
  const columns: ColumnDef<Exercise>[] = [
    { accessorKey: 'refNo', header: 'Code', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Exercise Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'muscleGroup', header: 'General Area' },
    { accessorKey: 'equipment', header: 'Equipment' },
    { accessorKey: 'experienceLevel', header: 'Experience Category' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Exercise Catalogue" description="Demonstration reference catalogue subject to qualified trainer review. Not medical or individualized advice." />
      <DataTable data={exercises} columns={columns} title="Exercise Catalogue" />
    </div>
  );
}

export function WorkoutTemplatesPage() {
  const templates = useLiveQuery(() => db.workoutTemplates.toArray(), []) || [];
  const columns: ColumnDef<WorkoutTemplate>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'name', header: 'Template Name' },
    { accessorKey: 'category', header: 'Category' },
    { id: 'count', header: 'Exercises', accessorFn: (t) => t.items.length },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Workout Templates" description="Trainer-created demonstration session structures with neutral values." />
      <DataTable data={templates} columns={columns} title="Workout Templates" />
    </div>
  );
}

export function MemberWorkoutPlansPage() {
  const data = useLiveQuery(async () => {
    const [plans, members, trainers] = await Promise.all([db.memberWorkoutPlans.toArray(), db.members.toArray(), db.trainers.toArray()]);
    return { plans, memberMap: new Map(members.map((m) => [m.id, m.fullName])), trainerMap: new Map(trainers.map((t) => [t.id, t.name])) };
  }, []);
  const rows = (data?.plans || []).map((p) => ({
    ...p,
    memberName: data?.memberMap.get(p.memberId) || 'Member',
    trainerName: data?.trainerMap.get(p.trainerId) || 'Trainer',
  }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Plan #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'title', header: 'Plan Title' },
    { accessorKey: 'goalCategory', header: 'Goal Category' },
    { accessorKey: 'trainerName', header: 'Trainer' },
    { accessorKey: 'reviewDate', header: 'Review Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Member Workout Plans" description={BRAND.healthDisclaimer} />
      <DataTable data={rows} columns={columns} title="Member Workout Plans" />
    </div>
  );
}

export function WorkoutLogsPage() {
  const data = useLiveQuery(async () => {
    const [logs, members] = await Promise.all([db.workoutLogs.toArray(), db.members.toArray()]);
    return { logs, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.logs || []).map((l) => ({ ...l, memberName: data?.memberMap.get(l.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Log #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'logDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'exerciseName', header: 'Exercise' },
    { id: 'vol', header: 'Sets / Reps', accessorFn: (r: WorkoutLog) => `${r.setsCompleted} × ${r.repsCompleted}` },
    { accessorKey: 'durationMinutes', header: 'Minutes' },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Workout Logs" description="Historical demonstration activity records displayed neutrally without penalizing rest days." />
      <DataTable data={rows} columns={columns} title="Workout Logs" />
    </div>
  );
}

export function FitnessGoalsPage() {
  const data = useLiveQuery(async () => {
    const [goals, members] = await Promise.all([db.fitnessGoals.toArray(), db.members.toArray()]);
    return { goals, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.goals || []).map((g) => ({ ...g, memberName: data?.memberMap.get(g.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Goal #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'title', header: 'Goal' },
    { accessorKey: 'progressPercent', header: 'Progress', cell: (c) => <span className="tabular-nums font-semibold">{c.getValue() as number}%</span> },
    { accessorKey: 'reviewDate', header: 'Review Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.getValue() as string} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Fitness Goals" description="Respectful, participation-focused activity goals." />
      <DataTable data={rows} columns={columns} title="Fitness Goals" />
    </div>
  );
}

export function ProgressRecordsPage() {
  const data = useLiveQuery(async () => {
    const [recs, members] = await Promise.all([db.progressRecords.toArray(), db.members.toArray()]);
    return { recs, memberMap: new Map(members.map((m) => [m.id, m.fullName])) };
  }, []);
  const rows = (data?.recs || []).map((r) => ({ ...r, memberName: data?.memberMap.get(r.memberId) || 'Member' }));
  const columns: ColumnDef<(typeof rows)[0]>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: (c) => <span className="font-mono text-xs">{c.getValue() as string}</span> },
    { accessorKey: 'memberName', header: 'Member' },
    { accessorKey: 'recordDate', header: 'Date', cell: (c) => formatDate(c.getValue() as string) },
    { accessorKey: 'metricLabel', header: 'Measure (Optional)' },
    { accessorKey: 'metricValue', header: 'Recorded Value' },
    { accessorKey: 'notes', header: 'Notes' },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Optional Progress Records" description="All entries are clearly fictional demonstration activity records — no body size rankings or dieting advice." />
      <DataTable data={rows} columns={columns} title="Progress Records" />
    </div>
  );
}

export function FitnessChallengesPage() {
  const challenges = useLiveQuery(() => db.fitnessChallenges.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fitness Challenges" description="Voluntary, positive consistency challenges that celebrate participation." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {challenges.map((ch) => {
          const pct = Math.min(100, Math.round((ch.participantCount / Math.max(1, ch.maxParticipants)) * 100));
          return (
            <Card key={ch.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-foreground">{ch.name}</h3>
                <StatusBadge status={ch.status} />
              </div>
              <p className="text-xs text-muted-foreground">{ch.description}</p>
              <div className="text-xs space-y-1">
                <div><span className="text-muted-foreground">Dates:</span> {formatDate(ch.startDate)} – {formatDate(ch.endDate)}</div>
                <div><span className="text-muted-foreground">Criteria:</span> {ch.completionCriteria}</div>
                <div><span className="text-muted-foreground">Reward:</span> {ch.reward}</div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1 tabular-nums">
                  <span className="text-muted-foreground">Participants</span>
                  <span className="font-semibold">{ch.participantCount} / {ch.maxParticipants}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
