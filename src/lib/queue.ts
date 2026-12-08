import type { Day, Doctor, Notice, Patient, Settings } from "@prisma/client";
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
  doctorId: string | null;
  serial: number;
  name: string;
  phone: string | null;
  /** Why the patient came ("কি সমস্যা") — staff/own-result display only. */
  reason: string | null;
  age: number | null;
  status: string;
  calledAt: string | null;
  finishedAt: string | null;
  /** 1-based place among this doctor's waiting patients; 0 when in the room. */
  position: number | null;
  /** Estimated minutes until this patient is called. */
  estimatedWaitMinutes: number | null;
}

/** One doctor's profile + their own independent queue for today. */
export interface DoctorDTO {
  id: string;
  name: string;
  degrees: string | null;
  specialty: string | null;
  experience: string | null;
  photoUrl: string | null;
  avgMinutesPerPatient: number;
  nowServing: PatientDTO | null;
  waiting: PatientDTO[];
  finished: PatientDTO[];
  counts: { total: number; waiting: number; done: number; noShow: number };
}

export interface QueueState {
  date: string;
  settings: {
    chamberName: string;
    chamberAddress: string | null;
  };
  isPaused: boolean;
  ended: boolean;
  /** True when a staff password is configured (dashboard shows logout). */
  authEnabled: boolean;
  notice: { delayMinutes: number; message: string; updatedAt: string } | null;
  doctors: DoctorDTO[];
  own: PatientDTO | null;
  /** TEMPORARY rollout signal: true once the serial unique index exists. */
  serialUniqueIndex?: boolean;
}

let serialIndexPromise: Promise<boolean> | null = null;

/**
 * TEMPORARY (multi-doctor rollout): create the (dayId, doctorId, serial)
 * unique index from the running app, with exactly the name Prisma would
 * give the schema's @@unique rule. The Cloudflare build runs
 * `prisma db push` without --accept-data-loss, and Prisma refuses to add
 * a unique rule to a table with data by itself — so the app creates the
 * identical index through its own database connection instead. Once the
 * index exists, the @@unique line returns to the schema, db push becomes
 * a no-op, and this helper is removed.
 *
 * Runs at most once per server instance; never throws (the queue must
 * keep working even if index creation hiccups).
 */
function ensureSerialUniqueIndex(): Promise<boolean> {
  if (!serialIndexPromise) {
    serialIndexPromise = (async () => {
      const url = process.env.DATABASE_URL ?? "";
      if (!url.startsWith("postgres")) return false;
      const createIndex = () =>
        prisma.$executeRawUnsafe(
          'CREATE UNIQUE INDEX IF NOT EXISTS "Patient_dayId_doctorId_serial_key" ON "Patient" ("dayId", "doctorId", "serial")',
        );
      try {
        await createIndex();
        return true;
      } catch {
        // Duplicate serials can block a unique index. All current data
        // is demo data, so dropping the later copies (keeping the
        // earliest) and retrying once is approved.
        try {
          await prisma.$executeRawUnsafe(
            'DELETE FROM "Patient" a USING "Patient" b WHERE a."dayId" = b."dayId" AND a."doctorId" = b."doctorId" AND a."serial" = b."serial" AND (a."createdAt", a."id") > (b."createdAt", b."id")',
          );
          await createIndex();
          return true;
        } catch (err) {
          console.error("serial unique index creation failed", err);
          return false;
        }
      }
    })();
  }
  return serialIndexPromise;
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

/**
 * All doctors, in display order. On the very first run (no doctors yet)
 * the legacy single-doctor profile from Settings becomes Doctor #1 and
 * any patients recorded before multi-doctor support are attached to
 * them, so upgrading never loses the existing queue.
 */
export async function ensureDoctors(): Promise<Doctor[]> {
  const existing = await prisma.doctor.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  if (existing.length > 0) return existing;

  const settings = await getSettings();
  const doctor = await prisma.doctor.create({
    data: {
      name: settings.doctorName,
      degrees: settings.doctorDegrees,
      specialty: settings.doctorSpecialty,
      experience: settings.doctorExperience,
      photoUrl: settings.doctorPhotoUrl,
      avgMinutesPerPatient: settings.avgMinutesPerPatient,
      sortOrder: 0,
    },
  });
  await prisma.patient.updateMany({
    where: { doctorId: null },
    data: { doctorId: doctor.id },
  });
  return [doctor];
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
    doctorId: patient.doctorId,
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

function isDTO(value: PatientDTO | undefined): value is PatientDTO {
  return value !== undefined;
}

/** Build one doctor's queue DTO from the day's patients. */
function buildDoctorQueue(
  doctor: Doctor,
  patients: Patient[],
  delay: number,
): { dto: DoctorDTO; dtoById: Map<string, PatientDTO> } {
  const avg = doctor.avgMinutesPerPatient;
  const mine = patients.filter((p) => p.doctorId === doctor.id);
  const inRoom = mine.find((p) => p.status === STATUS.IN_ROOM) ?? null;
  const waiting = mine.filter((p) => p.status === STATUS.WAITING);
  const finished = mine
    .filter((p) => p.status === STATUS.DONE || p.status === STATUS.NO_SHOW)
    .sort(
      (a, b) => (b.finishedAt?.getTime() ?? 0) - (a.finishedAt?.getTime() ?? 0),
    );

  const dtoById = new Map<string, PatientDTO>();
  if (inRoom) dtoById.set(inRoom.id, toDTO(inRoom, 0, 0));
  waiting.forEach((p, index) => {
    const peopleAhead = index + (inRoom ? 1 : 0);
    dtoById.set(p.id, toDTO(p, index + 1, peopleAhead * avg + delay));
  });
  finished.forEach((p) => dtoById.set(p.id, toDTO(p, null, null)));

  return {
    dto: {
      id: doctor.id,
      name: doctor.name,
      degrees: doctor.degrees,
      specialty: doctor.specialty,
      experience: doctor.experience,
      photoUrl: doctor.photoUrl,
      avgMinutesPerPatient: doctor.avgMinutesPerPatient,
      nowServing: inRoom ? dtoById.get(inRoom.id) ?? null : null,
      waiting: waiting.map((p) => dtoById.get(p.id)).filter(isDTO),
      finished: finished.map((p) => dtoById.get(p.id)).filter(isDTO),
      counts: {
        total: mine.length,
        waiting: waiting.length,
        done: finished.filter((p) => p.status === STATUS.DONE).length,
        noShow: finished.filter((p) => p.status === STATUS.NO_SHOW).length,
      },
    },
    dtoById,
  };
}

/**
 * Build the full state both pages render from. Each doctor has an
 * independent queue; the delay notice and pause/end stay chamber-wide.
 * Estimate rule per doctor: (people ahead × that doctor's avg minutes)
 * + announced delay.
 */
export function buildState(
  settings: Settings,
  doctors: Doctor[],
  day: DayWithRelations,
  own?: { doctorId: string; serial: number },
): QueueState {
  const delay = day.notice?.delayMinutes ?? 0;
  const doctorDTOs: DoctorDTO[] = [];
  let ownDTO: PatientDTO | null = null;

  for (const doctor of doctors) {
    const { dto, dtoById } = buildDoctorQueue(doctor, day.patients, delay);
    doctorDTOs.push(dto);
    if (own && own.doctorId === doctor.id) {
      const found = day.patients.find(
        (p) => p.doctorId === doctor.id && p.serial === own.serial,
      );
      if (found) ownDTO = dtoById.get(found.id) ?? null;
    }
  }

  return {
    date: day.date,
    settings: {
      chamberName: settings.chamberName,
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
    doctors: doctorDTOs,
    own: ownDTO,
  };
}

/** Load settings + doctors + today with all relations and build the DTO. */
export async function getQueueState(own?: {
  doctorId: string;
  serial: number;
}): Promise<QueueState> {
  const settings = await getSettings();
  const doctors = await ensureDoctors();
  const today = await getTodayDay();
  const day = await prisma.day.findUniqueOrThrow({
    where: { id: today.id },
    include: {
      patients: { orderBy: { sortOrder: "asc" } },
      notice: true,
    },
  });
  const state = buildState(settings, doctors, day, own);
  state.serialUniqueIndex = await ensureSerialUniqueIndex();
  return state;
}

/** Throw a friendly error when the day cannot accept queue changes. */
export function assertDayOpen(day: Day): void {
  if (day.endedAt) throw new Error("আজকের চেম্বার শেষ হয়ে গেছে।");
  if (day.isPaused) throw new Error("চেম্বার এখন বিরতিতে আছে।");
}
