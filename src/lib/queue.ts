import type {
  Chamber,
  Day,
  Doctor,
  Notice,
  Patient,
  Settings,
} from "@prisma/client";
import { prisma } from "./prisma";
import { dhakaToday } from "./format";
import { isAnyAuthEnabled } from "./auth-config";
import { HttpError } from "./api";
import { toChamberSubscription } from "./subscription";

/**
 * The first (and currently only) chamber has a fixed id, so all
 * pre-tenancy data — doctors, and the accounts created for them —
 * maps onto it without a data migration.
 */
export const DEFAULT_CHAMBER_ID = "main";

/**
 * Retry a database call through a transient failure.
 *
 * Production runs on Neon's free tier, which scales to zero when idle:
 * the first query after a quiet spell can take 8–12 seconds or fail
 * outright while the database wakes, and the caller used to surface
 * that as an HTTP 500 — the "server doesn't load, refresh it" problem.
 * Read paths (the queue state above all) retry a couple of times with
 * a short backoff, so a waking database answers instead of erroring.
 * Only connection-shaped errors are retried; a real query/logic error
 * is thrown at once.
 */
export async function withDbRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === attempts - 1 || !isTransientDbError(err)) throw err;
      await new Promise((resolve) =>
        setTimeout(resolve, 300 * 3 ** attempt),
      );
    }
  }
  throw lastError;
}

/** Connection-shaped failures worth retrying (see withDbRetry). */
function isTransientDbError(err: unknown): boolean {
  const e = err as { code?: unknown; name?: unknown; message?: unknown };
  const code = typeof e?.code === "string" ? e.code : "";
  // Prisma connection-range codes: can't reach server, timeouts,
  // connection closed / pool timeout.
  if (
    code === "P1001" ||
    code === "P1002" ||
    code === "P1008" ||
    code === "P1017" ||
    code === "P2024"
  ) {
    return true;
  }
  // A Rust panic is a real engine failure — retrying cannot help.
  // (PrismaClientInitializationError is NOT excluded: its usual cause
  // here is exactly the cold-start "can't reach database server".)
  if (e?.name === "PrismaClientRustPanicError") {
    return false;
  }
  const message = typeof e?.message === "string" ? e.message : "";
  return /can't reach database|connection|timed? ?out|socket|econn|fetch failed|terminated|server has closed|pool/i.test(
    message,
  );
}

/**
 * The default chamber row, created from the settings on first run.
 * Read-first (F3): the row exists after the first run, so the hot
 * path is one lookup — the settings read + create below run only
 * when the chamber is genuinely missing.
 */
export async function ensureDefaultChamber(
  knownSettings?: Settings,
): Promise<Chamber> {
  const existing = await prisma.chamber.findUnique({
    where: { id: DEFAULT_CHAMBER_ID },
  });
  if (existing) return existing;
  const settings = knownSettings ?? (await getSettings(DEFAULT_CHAMBER_ID));
  try {
    return await prisma.chamber.upsert({
      where: { id: DEFAULT_CHAMBER_ID },
      update: {},
      create: { id: DEFAULT_CHAMBER_ID, name: settings.chamberName },
    });
  } catch (err) {
    // Two first-touch calls racing (the state load runs its ensures
    // in parallel): the loser gets a unique-violation on id — the
    // row exists by then, so just read it back.
    if (isUniqueViolation(err)) {
      const row = await prisma.chamber.findUnique({
        where: { id: DEFAULT_CHAMBER_ID },
      });
      if (row) return row;
    }
    throw err;
  }
}

/**
 * Any chamber row by id. The default chamber is auto-created; every
 * other chamber must already exist (the Super Admin creates it from
 * the Admin Panel) — a state request naming a chamber that does not
 * exist is an error, never a reason to invent tenant data.
 */
export async function ensureChamberRow(
  chamberId: string,
  knownSettings?: Settings,
): Promise<Chamber> {
  if (chamberId === DEFAULT_CHAMBER_ID) {
    return ensureDefaultChamber(knownSettings);
  }
  const chamber = await prisma.chamber.findUnique({
    where: { id: chamberId },
  });
  if (!chamber) throw new HttpError(404, "চেম্বার পাওয়া যায়নি।");
  return chamber;
}

/** True for a Prisma unique-constraint failure (P2002). */
function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: unknown }).code === "P2002"
  );
}

/**
 * History note (F1 chamber-scoping): the unique rules
 * Settings(chamberId) and Day(chamberId, date) — and dropping the old
 * platform-wide unique index on Day(date) — were first applied at
 * runtime by an idempotent raw-SQL helper (phase 1), because the
 * Cloudflare build's plain `prisma db push` refuses schema diffs
 * that add unique constraints. Once those indexes existed under
 * Prisma's own names, phase 2 declared the constraints in
 * prisma/schema.prisma (db push a no-op) and the helper was removed.
 */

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

/** A delay announcement as the client sees it. */
export interface NoticeDTO {
  delayMinutes: number;
  message: string;
  updatedAt: string;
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
  /** This doctor's OWN delay notice today (null = none). */
  notice: NoticeDTO | null;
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
  /** The chamber-wide delay notice (doctorId null), if any. */
  notice: NoticeDTO | null;
  doctors: DoctorDTO[];
  own: PatientDTO | null;
  /**
   * This chamber's subscription state. When `expired` is true
   * the queue above is deliberately emptied (doctors/own/notice) —
   * the service is off until the Super Admin renews (see
   * src/lib/subscription.ts). plan/daysLeft feed the dashboard's
   * subscription status banner.
   */
  subscription: {
    plan: string;
    subEndsAt: string | null;
    daysLeft: number | null;
    expired: boolean;
  };
}

/**
 * One chamber's settings row, created with friendly defaults on first
 * touch. Read-first (F3): the hot path is a single indexed lookup —
 * the create below runs only on a chamber's very first touch, never
 * as an upsert write on every read. The default chamber keeps id 1
 * and the legacy defaults; a named chamber starts from its Chamber
 * row's name. Settings.id is a plain Int key (schema default 1), so
 * the create allocates the next id itself and tolerates a lost race.
 */
export async function getSettings(
  chamberId: string = DEFAULT_CHAMBER_ID,
): Promise<Settings> {
  const existing = await prisma.settings.findFirst({
    where: { chamberId },
  });
  if (existing) return existing;

  let chamberName = "আমার চেম্বার";
  if (chamberId !== DEFAULT_CHAMBER_ID) {
    const chamber = await prisma.chamber.findUnique({
      where: { id: chamberId },
      select: { name: true },
    });
    if (chamber) chamberName = chamber.name;
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const found = await prisma.settings.findFirst({
      where: { chamberId },
    });
    if (found) return found;
    const max = await prisma.settings.aggregate({ _max: { id: true } });
    try {
      return await prisma.settings.create({
        data: {
          id: (max._max.id ?? 0) + 1,
          chamberId,
          doctorName: "ডা. আপনার নাম",
          chamberName,
          avgMinutesPerPatient: 10,
        },
      });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      // Lost a first-touch race (same chamber, or same id) — loop and
      // re-read; the row we want may already exist now.
    }
  }
  const row = await prisma.settings.findFirst({ where: { chamberId } });
  if (row) return row;
  throw new Error("চেম্বারের তথ্য তৈরি করা যায়নি।");
}

/**
 * One chamber's Day row for today (Asia/Dhaka date), created on first
 * touch. Read-first like getSettings — no upsert write on the hot
 * path.
 */
export async function getTodayDay(
  chamberId: string = DEFAULT_CHAMBER_ID,
): Promise<Day> {
  const date = dhakaToday();
  const existing = await prisma.day.findFirst({
    where: { chamberId, date },
  });
  if (existing) return existing;
  try {
    return await prisma.day.create({ data: { chamberId, date } });
  } catch (err) {
    if (isUniqueViolation(err)) {
      const row = await prisma.day.findFirst({
        where: { chamberId, date },
      });
      if (row) return row;
    }
    throw err;
  }
}



/**
 * One chamber's doctors, in display order. For the DEFAULT chamber
 * only, the pre-tenancy behaviour is preserved: doctors created
 * before chamber links existed are adopted (chamberId backfilled),
 * and on the very first run the legacy single-doctor profile from
 * Settings becomes Doctor #1, with any patients recorded before
 * multi-doctor support attached to them — upgrading never loses the
 * existing queue. Other chambers simply have the doctors their owner
 * added (possibly none yet).
 */
export async function ensureDoctors(
  chamberId: string = DEFAULT_CHAMBER_ID,
  knownSettings?: Settings,
): Promise<Doctor[]> {
  if (chamberId !== DEFAULT_CHAMBER_ID) {
    return prisma.doctor.findMany({
      where: { chamberId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  await ensureDefaultChamber(knownSettings);
  const existing = await prisma.doctor.findMany({
    where: { OR: [{ chamberId }, { chamberId: null }] },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  if (existing.length > 0) {
    // Backfill the chamber link for doctors created before tenancy
    // (in memory — no second query needed).
    if (existing.some((d) => d.chamberId === null)) {
      await prisma.doctor.updateMany({
        where: { chamberId: null },
        data: { chamberId },
      });
      return existing.map((d) => ({ ...d, chamberId }));
    }
    return existing;
  }

  const settings = knownSettings ?? (await getSettings(chamberId));
  const doctor = await prisma.doctor.create({
    data: {
      name: settings.doctorName,
      degrees: settings.doctorDegrees,
      specialty: settings.doctorSpecialty,
      experience: settings.doctorExperience,
      photoUrl: settings.doctorPhotoUrl,
      avgMinutesPerPatient: settings.avgMinutesPerPatient,
      sortOrder: 0,
      chamberId,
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
  notices: Notice[];
};

function toNoticeDTO(notice: Notice | undefined): NoticeDTO | null {
  if (!notice) return null;
  return {
    delayMinutes: notice.delayMinutes,
    message: notice.message,
    updatedAt: notice.updatedAt.toISOString(),
  };
}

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
  notice: NoticeDTO | null,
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
      notice,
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
 * independent queue. Delay notices exist per doctor, plus one
 * chamber-wide notice (doctorId null): a doctor's own notice wins
 * for their queue, otherwise the chamber-wide one applies.
 * Estimate rule per doctor: (people ahead × that doctor's avg
 * minutes) + that doctor's effective announced delay.
 */
export function buildState(
  settings: Settings,
  doctors: Doctor[],
  day: DayWithRelations,
  own?: { doctorId: string; serial: number },
): Omit<QueueState, "subscription"> {
  const globalNotice = day.notices.find((n) => n.doctorId === null);
  const doctorDTOs: DoctorDTO[] = [];
  let ownDTO: PatientDTO | null = null;

  for (const doctor of doctors) {
    const ownNotice = day.notices.find((n) => n.doctorId === doctor.id);
    const delay =
      ownNotice?.delayMinutes ?? globalNotice?.delayMinutes ?? 0;
    const { dto, dtoById } = buildDoctorQueue(
      doctor,
      day.patients,
      delay,
      toNoticeDTO(ownNotice),
    );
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
    authEnabled: isAnyAuthEnabled(),
    notice: toNoticeDTO(globalNotice),
    doctors: doctorDTOs,
    own: ownDTO,
  };
}

/**
 * Load ONE chamber's full state (settings + its doctors + its today,
 * with all relations) and build the DTO. Every read is scoped by
 * chamberId (F1) — no other chamber's doctors, patients, settings,
 * day state or notices can appear here.
 */
export async function getQueueState(
  chamberId: string = DEFAULT_CHAMBER_ID,
  own?: {
    doctorId: string;
    serial: number;
  },
): Promise<QueueState> {
  // The state feed is the app's heartbeat (patient page, homepage,
  // dashboard, poster) — ride through a waking database instead of
  // answering 500 (see withDbRetry).
  return withDbRetry(() => loadQueueState(chamberId, own));
}

async function loadQueueState(
  chamberId: string,
  own?: {
    doctorId: string;
    serial: number;
  },
): Promise<QueueState> {
  // F3: EVERY read the state needs is independent — settings, the
  // chamber row, the doctor list, today's Day row, and the day's
  // patients + notices (fetched via a relation filter on the day's
  // chamber + date, so they don't have to wait for the Day row's id)
  // all run in ONE parallel wave. The pre-fix code chained ~9
  // sequential Neon round trips (upserts and find-then-refetch
  // chains), which is what made the feed take 8–10s; a warm load is
  // now one wave deep.
  const date = dhakaToday();
  const [settings, chamber, doctors, dayRow, patients, notices] =
    await Promise.all([
      getSettings(chamberId),
      ensureChamberRow(chamberId),
      ensureDoctors(chamberId),
      prisma.day.findFirst({ where: { chamberId, date } }),
      prisma.patient.findMany({
        where: { day: { chamberId, date } },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.notice.findMany({
        where: { day: { chamberId, date } },
      }),
    ]);
  // A brand-new day has no row yet (and therefore no patients or
  // notices — they hang off the row): create it and start empty.
  const day: DayWithRelations = dayRow
    ? { ...dayRow, patients, notices }
    : { ...(await getTodayDay(chamberId)), patients: [], notices: [] };
  const state = buildState(settings, doctors, day, own);

  // Subscription enforcement for the public surface: when THIS
  // chamber's subscription has run out, its live queue is no longer
  // served — the pages show the "service off" notice from the flag
  // instead (see src/lib/subscription.ts). Other chambers are
  // unaffected.
  const sub = toChamberSubscription(chamber);
  const subscription = {
    plan: sub.plan,
    expired: sub.expired,
    daysLeft: sub.daysLeft,
    subEndsAt: sub.subEndsAt ? sub.subEndsAt.toISOString() : null,
  };
  if (!sub.expired) return { ...state, subscription };
  return {
    ...state,
    isPaused: false,
    ended: false,
    notice: null,
    doctors: [],
    own: null,
    subscription,
  };
}

/** Throw a friendly error when the day cannot accept queue changes. */
export function assertDayOpen(day: Day): void {
  if (day.endedAt) throw new Error("আজকের চেম্বার শেষ হয়ে গেছে।");
  if (day.isPaused) throw new Error("চেম্বার এখন বিরতিতে আছে।");
}
