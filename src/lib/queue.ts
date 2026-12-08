import type { Day, Notice, Patient, Settings } from "@prisma/client";
import { prisma } from "./prisma";
import { dhakaToday } from "./format";
import { isAuthEnabled } from "./auth";

export const STATUS = {
  WAITING: "WAITING",
  IN_ROOM: "IN_ROOM",
  DONE: "DONE",
  NO_SHOW: "NO_SHOW",
} as const;

export interface PatientDTO {
  id: string;
  serial: number;
  name: string;
  phone: string | null;
  /** Why the patient came ("কি সমস্যা") — staff/own-result display only. */
  reason: string | null;
  age: number | null;
  status: string;
  calledAt: string | null;
  finishedAt: string | null;
  /** 1-based place among waiting patients; 0 when in the room. */
  position: number | null;
  /** Estimated minutes until this patient is called. */
  estimatedWaitMinutes: number | null;
}

export interface QueueState {
  date: string;
  settings: {
    doctorName: string;
    chamberName: string;
    avgMinutesPerPatient: number;
    doctorPhotoUrl: string | null;
    doctorDegrees: string | null;
    doctorSpecialty: string | null;
    doctorExperience: string | null;
    chamberAddress: string | null;
  };
  isPaused: boolean;
  ended: boolean;
  /** True when a staff password is configured (dashboard shows logout). */
  authEnabled: boolean;
  notice: { delayMinutes: number; message: string; updatedAt: string } | null;
  nowServing: PatientDTO | null;
  waiting: PatientDTO[];
  finished: PatientDTO[];
  counts: { total: number; waiting: number; done: number; noShow: number };
  own: PatientDTO | null;
}

/** The single settings row, created with friendly defaults on first run. */
export async function getSettings(): Promise<Settings> {
  return prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      doctorName: "ডা. আপনার নাম",
      chamberName: "আমার চেম্বার",
      avgMinutesPerPatient: 10,
    },
  });
}

/** Today's Day row (Asia/Dhaka date), created on first touch. */
export async function getTodayDay(): Promise<Day> {
  const date = dhakaToday();
  return prisma.day.upsert({
    where: { date },
    update: {},
    create: { date },
  });
}

type DayWithRelations = Day & {
  patients: Patient[];
  notice: Notice | null;
};

function toDTO(
  patient: Patient,
  position: number | null,
  estimatedWaitMinutes: number | null,
): PatientDTO {
  return {
    id: patient.id,
    serial: patient.serial,
    name: patient.name,
    phone: patient.phone,
    reason: patient.reason,
    age: patient.age,
    status: patient.status,
    calledAt: patient.calledAt?.toISOString() ?? null,
    finishedAt: patient.finishedAt?.toISOString() ?? null,
    position,
    estimatedWaitMinutes,
  };
}

/**
 * Build the full queue state both pages render from.
 * Estimate rule: (people ahead × avg minutes per patient) + announced delay.
 */
export function buildState(
  settings: Settings,
  day: DayWithRelations,
  ownSerial?: number,
): QueueState {
  const avg = settings.avgMinutesPerPatient;
  const delay = day.notice?.delayMinutes ?? 0;

  const inRoom =
    day.patients.find((p) => p.status === STATUS.IN_ROOM) ?? null;
  const waiting = day.patients.filter((p) => p.status === STATUS.WAITING);
  const finished = day.patients
    .filter((p) => p.status === STATUS.DONE || p.status === STATUS.NO_SHOW)
    .sort(
      (a, b) =>
        (b.finishedAt?.getTime() ?? 0) - (a.finishedAt?.getTime() ?? 0),
    );

  const dtoById = new Map<string, PatientDTO>();
  if (inRoom) dtoById.set(inRoom.id, toDTO(inRoom, 0, 0));
  waiting.forEach((p, index) => {
    const peopleAhead = index + (inRoom ? 1 : 0);
    dtoById.set(p.id, toDTO(p, index + 1, peopleAhead * avg + delay));
  });
  finished.forEach((p) => dtoById.set(p.id, toDTO(p, null, null)));

  const ownPatient =
    ownSerial !== undefined
      ? day.patients.find((p) => p.serial === ownSerial)
      : undefined;

  return {
    date: day.date,
    settings: {
      doctorName: settings.doctorName,
      chamberName: settings.chamberName,
      avgMinutesPerPatient: settings.avgMinutesPerPatient,
      doctorPhotoUrl: settings.doctorPhotoUrl,
      doctorDegrees: settings.doctorDegrees,
      doctorSpecialty: settings.doctorSpecialty,
      doctorExperience: settings.doctorExperience,
      chamberAddress: settings.chamberAddress,
    },
    isPaused: day.isPaused,
    ended: day.endedAt !== null,
    authEnabled: isAuthEnabled(),
    notice: day.notice
      ? {
          delayMinutes: day.notice.delayMinutes,
          message: day.notice.message,
          updatedAt: day.notice.updatedAt.toISOString(),
        }
      : null,
    nowServing: inRoom ? dtoById.get(inRoom.id) ?? null : null,
    waiting: waiting.map((p) => dtoById.get(p.id)).filter(isDTO),
    finished: finished.map((p) => dtoById.get(p.id)).filter(isDTO),
    counts: {
      total: day.patients.length,
      waiting: waiting.length,
      done: finished.filter((p) => p.status === STATUS.DONE).length,
      noShow: finished.filter((p) => p.status === STATUS.NO_SHOW).length,
    },
    own: ownPatient ? dtoById.get(ownPatient.id) ?? null : null,
  };
}

function isDTO(value: PatientDTO | undefined): value is PatientDTO {
  return value !== undefined;
}

/** Load settings + today with all relations and build the state DTO. */
export async function getQueueState(ownSerial?: number): Promise<QueueState> {
  const settings = await getSettings();
  const today = await getTodayDay();
  const day = await prisma.day.findUniqueOrThrow({
    where: { id: today.id },
    include: {
      patients: { orderBy: { sortOrder: "asc" } },
      notice: true,
    },
  });
  return buildState(settings, day, ownSerial);
}

/** Throw a friendly error when the day cannot accept queue changes. */
export function assertDayOpen(day: Day): void {
  if (day.endedAt) throw new Error("আজকের চেম্বার শেষ হয়ে গেছে।");
  if (day.isPaused) throw new Error("চেম্বার এখন বিরতিতে আছে।");
}
