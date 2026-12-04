'use server';

import { and, desc, ilike, inArray, or, sql } from 'drizzle-orm';
import { db, events, members, songs } from '@felege-yordanos/db/server';
import { canViewEventAttendance, canViewPeople, visibleAudiences } from '@/lib/permissions';
import { requireUser } from '@/lib/session';
import { fail, ok, type ActionResult } from '@/lib/action-result';

const MAX_RESULTS = 6;

export interface GlobalSearchResult {
  songs: Array<{ id: string; title: string; titleEn: string | null; number: number | null }>;
  events: Array<{ id: string; title: string; eventDate: string; href: string }>;
  members: Array<{ id: number; memberId: string; name: string; fatherName: string }>;
}

const emptyResults = (): GlobalSearchResult => ({ songs: [], events: [], members: [] });

const likePattern = (value: string) =>
  `%${value.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;

export async function searchGlobal(input: string): Promise<ActionResult<GlobalSearchResult>> {
  const user = await requireUser();
  const query = input.trim().slice(0, 80);
  if (query.length < 2) return ok(emptyResults());

  const pattern = likePattern(query);
  const eventFilters = [
    or(ilike(events.title, pattern), ilike(events.description, pattern)),
  ];
  const audiences = visibleAudiences(user);
  if (audiences === null) {
    // Staff can search every event.
  } else if (audiences.length === 0) {
    eventFilters.push(sql`false`);
  } else {
    eventFilters.push(inArray(events.audience, audiences));
  }

  try {
    const [songRows, eventRows, memberRows] = await Promise.all([
      db
        .select({ id: songs.id, title: songs.title, titleEn: songs.titleEn, number: songs.number })
        .from(songs)
        .where(
          or(
            ilike(songs.title, pattern),
            ilike(songs.titleEn, pattern),
            sql`${songs.number}::text ILIKE ${pattern}`,
          ),
        )
        .orderBy(songs.number)
        .limit(MAX_RESULTS),
      db
        .select({ id: events.id, title: events.title, eventDate: events.eventDate, departmentId: events.departmentId })
        .from(events)
        .where(and(...eventFilters))
        .orderBy(desc(events.eventDate))
        .limit(MAX_RESULTS),
      canViewPeople(user)
        ? db
            .select({ id: members.id, memberId: members.memberId, name: members.name, fatherName: members.fatherName })
            .from(members)
            .where(
              or(
                ilike(members.memberId, pattern),
                ilike(members.name, pattern),
                ilike(members.fatherName, pattern),
              ),
            )
            .orderBy(members.name, members.fatherName)
            .limit(MAX_RESULTS)
        : Promise.resolve([]),
    ]);

    return ok({
      songs: songRows,
      events: eventRows.map((event) => ({
        id: event.id,
        title: event.title,
        eventDate: event.eventDate,
        href: canViewEventAttendance(user, event)
          ? `/admin/attendance/${event.id}`
          : '/attendance',
      })),
      members: memberRows,
    });
  } catch {
    return fail('Search is temporarily unavailable.');
  }
}
