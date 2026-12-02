import { asc, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  bookings,
  notifications,
  payments,
  properties,
  reviews,
  units,
} from './schema.ts';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PROPERTIES,
  INITIAL_REVIEWS,
  INITIAL_UNITS,
} from '../data/mockData.ts';
import type {
  AuditLog,
  Booking,
  BookingStatus,
  NotificationItem,
  Payment,
  PaymentStatus,
  Property,
  PropertyStatus,
  Review,
  Unit,
  UnitStatus,
} from '../types/index.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeedVillaData(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingProps = await db.select({ id: properties.id }).from(properties).limit(1);
      if (existingProps.length === 0) {
        await db
          .insert(properties)
          .values(
            INITIAL_PROPERTIES.map((p) => ({
              id: p.id,
              name: p.name,
              slug: p.slug,
              description: p.description,
              location: p.location,
              address: p.address,
              latitude: p.latitude,
              longitude: p.longitude,
              facilities: p.facilities,
              rules: p.rules,
              images: p.images,
              status: p.status,
              featured: Boolean(p.featured),
              rating: p.rating,
              reviewCount: p.reviewCount,
            }))
          )
          .onConflictDoNothing();
      }

      const existingUnits = await db.select({ id: units.id }).from(units).limit(1);
      if (existingUnits.length === 0) {
        await db
          .insert(units)
          .values(
            INITIAL_UNITS.map((u) => ({
              id: u.id,
              propertyId: u.propertyId,
              propertyName: u.propertyName,
              propertyLocation: u.propertyLocation,
              name: u.name,
              unitNumber: u.unitNumber,
              description: u.description,
              price: u.price,
              capacity: u.capacity,
              bedrooms: u.bedrooms,
              bathrooms: u.bathrooms,
              amenities: u.amenities,
              images: u.images,
              status: u.status,
            }))
          )
          .onConflictDoNothing();
      }

      const existingBookings = await db.select({ id: bookings.id }).from(bookings).limit(1);
      if (existingBookings.length === 0) {
        await db
          .insert(bookings)
          .values(
            INITIAL_BOOKINGS.map((b) => ({
              id: b.id,
              guestId: b.guestId,
              guestName: b.guestName,
              guestEmail: b.guestEmail,
              guestPhone: b.guestPhone,
              propertyId: b.propertyId,
              propertyName: b.propertyName,
              unitId: b.unitId,
              unitName: b.unitName,
              checkIn: b.checkIn,
              checkOut: b.checkOut,
              numberOfGuests: b.numberOfGuests,
              pricePerNight: b.pricePerNight,
              totalNights: b.totalNights,
              subtotal: b.subtotal,
              discount: b.discount,
              additionalFee: b.additionalFee,
              totalPrice: b.totalPrice,
              bookingStatus: b.bookingStatus,
              paymentStatus: b.paymentStatus,
              paymentMethod: b.paymentMethod || null,
              notes: b.notes || null,
              reviewed: Boolean(b.reviewed),
              createdAt: new Date(b.createdAt),
              updatedAt: new Date(b.updatedAt),
            }))
          )
          .onConflictDoNothing();
      }

      const existingPayments = await db.select({ id: payments.id }).from(payments).limit(1);
      if (existingPayments.length === 0) {
        await db
          .insert(payments)
          .values(
            INITIAL_PAYMENTS.map((p) => ({
              id: p.id,
              bookingId: p.bookingId,
              guestId: p.guestId,
              guestName: p.guestName,
              amount: p.amount,
              method: p.method,
              provider: p.provider || null,
              status: p.status,
              proofUrl: p.proofUrl || null,
              transactionTime: new Date(p.transactionTime),
              verifiedAt: p.verifiedAt ? new Date(p.verifiedAt) : null,
              notes: p.notes || null,
              vaNumber: p.vaNumber || null,
              bankName: p.bankName || null,
            }))
          )
          .onConflictDoNothing();
      }

      const existingReviews = await db.select({ id: reviews.id }).from(reviews).limit(1);
      if (existingReviews.length === 0) {
        await db
          .insert(reviews)
          .values(
            INITIAL_REVIEWS.map((r) => ({
              id: r.id,
              propertyId: r.propertyId,
              propertyName: r.propertyName,
              unitId: r.unitId || null,
              unitName: r.unitName || null,
              guestId: r.guestId,
              guestName: r.guestName,
              guestAvatar: r.guestAvatar || null,
              rating: r.rating,
              comment: r.comment,
              stayDate: r.stayDate || null,
              verifiedStay: Boolean(r.verifiedStay ?? true),
              bookingId: r.bookingId || null,
              createdAt: new Date(r.createdAt),
            }))
          )
          .onConflictDoNothing();
      }

      const existingNotifs = await db.select({ id: notifications.id }).from(notifications).limit(1);
      if (existingNotifs.length === 0) {
        await db
          .insert(notifications)
          .values(
            INITIAL_NOTIFICATIONS.map((n) => ({
              id: n.id,
              title: n.title,
              message: n.message,
              timestamp: new Date(n.timestamp),
              read: Boolean(n.read),
              type: n.type,
              link: n.link || null,
            }))
          )
          .onConflictDoNothing();
      }

      const existingLogs = await db.select({ id: auditLogs.id }).from(auditLogs).limit(1);
      if (existingLogs.length === 0) {
        await db
          .insert(auditLogs)
          .values(
            INITIAL_AUDIT_LOGS.map((l) => ({
              id: l.id,
              action: l.action,
              entity: l.entity,
              user: l.user,
              details: l.details,
              timestamp: new Date(l.timestamp),
            }))
          )
          .onConflictDoNothing();
      }
    } catch (error) {
      seedPromise = null;
      console.error('Database villa seed failed:', error);
      throw new Error('Database initialization failed. Please try again later.', { cause: error });
    }
  })();

  return seedPromise;
}

function mapProperty(row: typeof properties.$inferSelect): Property {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    location: row.location,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    rules: Array.isArray(row.rules) ? row.rules : [],
    images: Array.isArray(row.images) ? row.images : [],
    status: row.status as PropertyStatus,
    featured: row.featured,
    rating: row.rating,
    reviewCount: row.reviewCount,
  };
}

function mapUnit(row: typeof units.$inferSelect): Unit {
  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyName: row.propertyName,
    propertyLocation: row.propertyLocation,
    name: row.name,
    unitNumber: row.unitNumber,
    description: row.description,
    price: row.price,
    capacity: row.capacity,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    images: Array.isArray(row.images) ? row.images : [],
    status: row.status as UnitStatus,
  };
}

function mapBooking(row: typeof bookings.$inferSelect): Booking {
  return {
    id: row.id,
    guestId: row.guestId,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    guestPhone: row.guestPhone,
    propertyId: row.propertyId,
    propertyName: row.propertyName,
    unitId: row.unitId,
    unitName: row.unitName,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    numberOfGuests: row.numberOfGuests,
    pricePerNight: row.pricePerNight,
    totalNights: row.totalNights,
    subtotal: row.subtotal,
    discount: row.discount,
    additionalFee: row.additionalFee,
    totalPrice: row.totalPrice,
    bookingStatus: row.bookingStatus as BookingStatus,
    paymentStatus: row.paymentStatus as PaymentStatus,
    paymentMethod: row.paymentMethod || undefined,
    notes: row.notes || undefined,
    reviewed: row.reviewed,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapPayment(row: typeof payments.$inferSelect): Payment {
  return {
    id: row.id,
    bookingId: row.bookingId,
    guestId: row.guestId,
    guestName: row.guestName,
    amount: row.amount,
    method: row.method as Payment['method'],
    provider: row.provider || undefined,
    status: row.status as PaymentStatus,
    proofUrl: row.proofUrl || undefined,
    transactionTime: row.transactionTime.toISOString(),
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : undefined,
    notes: row.notes || undefined,
    vaNumber: row.vaNumber || undefined,
    bankName: row.bankName || undefined,
  };
}

function mapReview(row: typeof reviews.$inferSelect): Review {
  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyName: row.propertyName,
    unitId: row.unitId || undefined,
    unitName: row.unitName || undefined,
    guestId: row.guestId,
    guestName: row.guestName,
    guestAvatar: row.guestAvatar || undefined,
    rating: row.rating,
    comment: row.comment,
    stayDate: row.stayDate || undefined,
    verifiedStay: row.verifiedStay,
    bookingId: row.bookingId || undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapNotification(row: typeof notifications.$inferSelect): NotificationItem {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    timestamp: row.timestamp.toISOString(),
    read: row.read,
    type: row.type as NotificationItem['type'],
    link: row.link || undefined,
  };
}

async function writeAuditAndNotif(opts: {
  audit?: { action: string; entity: string; user: string; details: string };
  notif?: { title: string; message: string; type: 'booking' | 'payment' | 'system'; link?: string };
}) {
  const ops: Promise<unknown>[] = [];
  if (opts.audit) {
    ops.push(
      db.insert(auditLogs).values({
        id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        action: opts.audit.action,
        entity: opts.audit.entity,
        user: opts.audit.user,
        details: opts.audit.details,
        timestamp: new Date(),
      })
    );
  }
  if (opts.notif) {
    ops.push(
      db.insert(notifications).values({
        id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: opts.notif.title,
        message: opts.notif.message,
        type: opts.notif.type,
        link: opts.notif.link || null,
        read: false,
        timestamp: new Date(),
      })
    );
  }
  if (ops.length > 0) {
    await Promise.all(ops).catch((err) => console.error('Audit/notif write error:', err));
  }
}

export async function getPublicCatalog() {
  await ensureSeedVillaData();
  const [propRows, unitRows, reviewRows, bookingRows] = await Promise.all([
    db.select().from(properties).orderBy(desc(properties.createdAt), asc(properties.id)),
    db.select().from(units).orderBy(desc(units.createdAt), asc(units.id)),
    db.select().from(reviews).orderBy(desc(reviews.createdAt), asc(reviews.id)),
    db
      .select({
        unitId: bookings.unitId,
        checkIn: bookings.checkIn,
        checkOut: bookings.checkOut,
        bookingStatus: bookings.bookingStatus,
        paymentStatus: bookings.paymentStatus,
      })
      .from(bookings),
  ]);

  const bookedRanges = bookingRows
    .filter(
      (b) =>
        b.bookingStatus !== 'Cancelled' &&
        b.bookingStatus !== 'Rejected' &&
        b.paymentStatus !== 'Expired' &&
        b.paymentStatus !== 'Failed'
    )
    .map((b) => ({ unitId: b.unitId, checkIn: b.checkIn, checkOut: b.checkOut }));

  return {
    properties: propRows.map(mapProperty),
    units: unitRows.map(mapUnit),
    reviews: reviewRows.map(mapReview),
    bookedRanges,
  };
}

export async function getOperationalStateForUser(user: {
  uid: string;
  email: string;
  role: string;
}): Promise<{
  bookings: Booking[];
  payments: Payment[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
}> {
  await ensureSeedVillaData();

  const isOwner = user.role === 'OWNER';
  const cleanEmail = user.email.trim().toLowerCase();

  const [bookingRows, paymentRows, notifRows, logRows] = await Promise.all([
    isOwner
      ? db.select().from(bookings).orderBy(desc(bookings.createdAt))
      : db
          .select()
          .from(bookings)
          .where(
            or(
              eq(bookings.guestId, user.uid),
              sql`lower(${bookings.guestEmail}) = ${cleanEmail}`
            )
          )
          .orderBy(desc(bookings.createdAt)),
    isOwner
      ? db.select().from(payments).orderBy(desc(payments.transactionTime))
      : db
          .select()
          .from(payments)
          .where(eq(payments.guestId, user.uid))
          .orderBy(desc(payments.transactionTime)),
    db.select().from(notifications).orderBy(desc(notifications.timestamp)).limit(100),
    isOwner
      ? db.select().from(auditLogs).orderBy(desc(auditLogs.timestamp)).limit(200)
      : Promise.resolve([]),
  ]);

  // Ensure guest also gets payments associated with their email-matched bookings
  let finalPayments = paymentRows.map(mapPayment);
  const mappedBookings = bookingRows.map(mapBooking);
  if (!isOwner && mappedBookings.length > 0) {
    const allBookingIds = new Set(mappedBookings.map((b) => b.id));
    const existingPayIds = new Set(finalPayments.map((p) => p.id));
    const allPayRows = await db.select().from(payments).orderBy(desc(payments.transactionTime));
    for (const row of allPayRows) {
      if (allBookingIds.has(row.bookingId) && !existingPayIds.has(row.id)) {
        finalPayments.push(mapPayment(row));
      }
    }
  }

  return {
    bookings: mappedBookings,
    payments: finalPayments,
    notifications: notifRows.map(mapNotification),
    auditLogs: logRows.map((l) => ({
      id: l.id,
      action: l.action,
      entity: l.entity,
      user: l.user,
      timestamp: l.timestamp.toISOString(),
      details: l.details,
    })),
  };
}

export async function createPropertyRecord(
  data: Omit<Property, 'id' | 'slug' | 'rating' | 'reviewCount'> & { id?: string },
  actorName = 'Owner'
): Promise<Property> {
  await ensureSeedVillaData();
  const id = data.id || `prop-${Date.now()}`;
  const slug = data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const now = new Date();
  const [created] = await db
    .insert(properties)
    .values({
      id,
      name: data.name,
      slug: slug || id,
      description: data.description,
      location: data.location,
      address: data.address,
      latitude: data.latitude,
      longitude: data.longitude,
      facilities: data.facilities || [],
      rules: data.rules || [],
      images: data.images || [],
      status: data.status || 'Active',
      featured: Boolean(data.featured),
      rating: 5.0,
      reviewCount: 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'CREATE_PROPERTY',
      entity: `Property ${created.name}`,
      user: actorName,
      details: `Menambahkan properti ${created.name}`,
    },
  });

  return mapProperty(created);
}

export async function updatePropertyRecord(
  id: string,
  updates: Partial<Property>,
  actorName = 'Owner'
): Promise<Property | null> {
  await ensureSeedVillaData();
  const [existing] = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!existing) return null;

  const setPayload: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof updates.name === 'string' && updates.name.trim()) {
    setPayload.name = updates.name.trim();
    if (typeof updates.slug !== 'string') {
      const nextSlug = updates.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      if (nextSlug) setPayload.slug = nextSlug;
    }
  }
  if (typeof updates.slug === 'string' && updates.slug.trim()) {
    setPayload.slug = updates.slug.trim();
  }
  if (typeof updates.description === 'string') setPayload.description = updates.description;
  if (typeof updates.location === 'string' && updates.location.trim()) {
    setPayload.location = updates.location.trim();
  }
  if (typeof updates.address === 'string') setPayload.address = updates.address;
  if (typeof updates.latitude === 'number' && Number.isFinite(updates.latitude)) {
    setPayload.latitude = updates.latitude;
  }
  if (typeof updates.longitude === 'number' && Number.isFinite(updates.longitude)) {
    setPayload.longitude = updates.longitude;
  }
  if (Array.isArray(updates.facilities)) setPayload.facilities = updates.facilities;
  if (Array.isArray(updates.rules)) setPayload.rules = updates.rules;
  if (Array.isArray(updates.images)) {
    const filtered = updates.images.filter(Boolean);
    if (filtered.length > 0) setPayload.images = filtered;
  }
  if (typeof updates.status === 'string') setPayload.status = updates.status;
  if (typeof updates.featured === 'boolean') setPayload.featured = updates.featured;

  const [updated] = await db
    .update(properties)
    .set(setPayload)
    .where(eq(properties.id, id))
    .returning();
  if (!updated) return null;

  // Cascade name / location changes to child units, bookings, and reviews
  const unitCascade: Record<string, unknown> = {};
  if (updated.name !== existing.name) unitCascade.propertyName = updated.name;
  if (updated.location !== existing.location) unitCascade.propertyLocation = updated.location;
  if (Object.keys(unitCascade).length > 0) {
    await db
      .update(units)
      .set({ ...unitCascade, updatedAt: new Date() })
      .where(eq(units.propertyId, id));
  }
  if (updated.name !== existing.name) {
    await Promise.all([
      db
        .update(bookings)
        .set({ propertyName: updated.name, updatedAt: new Date() })
        .where(eq(bookings.propertyId, id)),
      db.update(reviews).set({ propertyName: updated.name }).where(eq(reviews.propertyId, id)),
    ]);
  }

  await writeAuditAndNotif({
    audit: {
      action: 'UPDATE_PROPERTY',
      entity: `Property #${id}`,
      user: actorName,
      details: `Memperbarui data properti ${updated.name}`,
    },
  });

  return mapProperty(updated);
}

export async function deletePropertyRecord(id: string, actorName = 'Owner'): Promise<boolean> {
  await ensureSeedVillaData();
  const deleted = await db.delete(properties).where(eq(properties.id, id)).returning({ id: properties.id });
  if (deleted.length === 0) return false;
  await writeAuditAndNotif({
    audit: {
      action: 'DELETE_PROPERTY',
      entity: `Property #${id}`,
      user: actorName,
      details: 'Menghapus properti',
    },
  });
  return true;
}

export async function createUnitRecord(
  data: Omit<Unit, 'id' | 'propertyName' | 'propertyLocation'> & { id?: string },
  actorName = 'Owner'
): Promise<Unit> {
  await ensureSeedVillaData();
  const [prop] = await db.select().from(properties).where(eq(properties.id, data.propertyId)).limit(1);
  const validImages =
    Array.isArray(data.images) && data.images.filter(Boolean).length > 0
      ? data.images.filter(Boolean)
      : prop?.images && prop.images.length > 0
      ? prop.images
      : ['/images/villa_puncak_view_1790904213657.jpg'];

  const now = new Date();
  const [created] = await db
    .insert(units)
    .values({
      id: data.id || `unit-${Date.now()}`,
      propertyId: data.propertyId,
      propertyName: prop?.name || 'Villaré Villa',
      propertyLocation: prop?.location || 'Bogor',
      name: data.name,
      unitNumber: data.unitNumber,
      description: data.description,
      price: Math.max(0, Math.round(Number(data.price) || 0)),
      capacity: Math.max(1, Math.round(Number(data.capacity) || 1)),
      bedrooms: Math.max(1, Math.round(Number(data.bedrooms) || 1)),
      bathrooms: Math.max(1, Math.round(Number(data.bathrooms) || 1)),
      amenities: data.amenities || [],
      images: validImages,
      status: data.status || 'Available',
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'CREATE_UNIT',
      entity: `Unit ${created.name}`,
      user: actorName,
      details: `Menambahkan unit di ${created.propertyName}`,
    },
  });

  return mapUnit(created);
}

export async function updateUnitRecord(
  id: string,
  updates: Partial<Unit>,
  actorName = 'Owner'
): Promise<Unit | null> {
  await ensureSeedVillaData();
  const [existing] = await db.select().from(units).where(eq(units.id, id)).limit(1);
  if (!existing) return null;

  const setPayload: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof updates.propertyId === 'string' && updates.propertyId.trim()) {
    const nextPropId = updates.propertyId.trim();
    setPayload.propertyId = nextPropId;
    if (typeof updates.propertyName !== 'string' || typeof updates.propertyLocation !== 'string') {
      const [parentProp] = await db
        .select()
        .from(properties)
        .where(eq(properties.id, nextPropId))
        .limit(1);
      if (parentProp) {
        if (typeof updates.propertyName !== 'string') setPayload.propertyName = parentProp.name;
        if (typeof updates.propertyLocation !== 'string') {
          setPayload.propertyLocation = parentProp.location;
        }
      }
    }
  }
  if (typeof updates.propertyName === 'string') setPayload.propertyName = updates.propertyName;
  if (typeof updates.propertyLocation === 'string') {
    setPayload.propertyLocation = updates.propertyLocation;
  }
  if (typeof updates.name === 'string' && updates.name.trim()) {
    setPayload.name = updates.name.trim();
  }
  if (typeof updates.unitNumber === 'string') setPayload.unitNumber = updates.unitNumber;
  if (typeof updates.description === 'string') setPayload.description = updates.description;
  if (updates.price !== undefined && Number.isFinite(Number(updates.price))) {
    setPayload.price = Math.max(0, Math.round(Number(updates.price)));
  }
  if (updates.capacity !== undefined && Number.isFinite(Number(updates.capacity))) {
    setPayload.capacity = Math.max(1, Math.round(Number(updates.capacity)));
  }
  if (updates.bedrooms !== undefined && Number.isFinite(Number(updates.bedrooms))) {
    setPayload.bedrooms = Math.max(1, Math.round(Number(updates.bedrooms)));
  }
  if (updates.bathrooms !== undefined && Number.isFinite(Number(updates.bathrooms))) {
    setPayload.bathrooms = Math.max(1, Math.round(Number(updates.bathrooms)));
  }
  if (Array.isArray(updates.amenities)) setPayload.amenities = updates.amenities;
  if (Array.isArray(updates.images)) {
    const filtered = updates.images.filter(Boolean);
    if (filtered.length > 0) setPayload.images = filtered;
  }
  if (typeof updates.status === 'string') setPayload.status = updates.status;

  const [updated] = await db.update(units).set(setPayload).where(eq(units.id, id)).returning();
  if (!updated) return null;

  if (updated.name !== existing.name) {
    await Promise.all([
      db
        .update(bookings)
        .set({ unitName: updated.name, updatedAt: new Date() })
        .where(eq(bookings.unitId, id)),
      db.update(reviews).set({ unitName: updated.name }).where(eq(reviews.unitId, id)),
    ]);
  }

  await writeAuditAndNotif({
    audit: {
      action: 'UPDATE_UNIT',
      entity: `Unit #${id}`,
      user: actorName,
      details: `Memperbarui data unit ${updated.name}`,
    },
  });

  return mapUnit(updated);
}

export async function deleteUnitRecord(id: string, actorName = 'Owner'): Promise<boolean> {
  await ensureSeedVillaData();
  const deleted = await db.delete(units).where(eq(units.id, id)).returning({ id: units.id });
  if (deleted.length === 0) return false;
  await writeAuditAndNotif({
    audit: {
      action: 'DELETE_UNIT',
      entity: `Unit #${id}`,
      user: actorName,
      details: 'Menghapus unit',
    },
  });
  return true;
}

export async function findBookingById(id: string): Promise<Booking | null> {
  await ensureSeedVillaData();
  const [row] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  return row ? mapBooking(row) : null;
}

export async function createBookingRecord(input: {
  id?: string;
  paymentId?: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  propertyId: string;
  unitId: string;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  notes?: string;
}): Promise<{ success: boolean; booking?: Booking; payment?: Payment; error?: string }> {
  await ensureSeedVillaData();

  const startMs = new Date(input.checkIn).getTime();
  const endMs = new Date(input.checkOut).getTime();
  if (isNaN(startMs) || isNaN(endMs) || startMs >= endMs) {
    return { success: false, error: 'Tanggal check-in dan check-out tidak valid.' };
  }

  const existingBookings = await db
    .select()
    .from(bookings)
    .where(eq(bookings.unitId, input.unitId));

  const conflict = existingBookings.some((b) => {
    if (b.bookingStatus === 'Cancelled' || b.bookingStatus === 'Rejected') return false;
    if (b.paymentStatus === 'Expired' || b.paymentStatus === 'Failed') return false;
    const bStart = new Date(b.checkIn).getTime();
    const bEnd = new Date(b.checkOut).getTime();
    return startMs < bEnd && endMs > bStart;
  });

  if (conflict) {
    return {
      success: false,
      error: 'Unit ini sudah terisi pada tanggal yang Anda pilih. Silakan pilih tanggal lain atau unit lainnya.',
    };
  }

  const [unitRow] = await db.select().from(units).where(eq(units.id, input.unitId)).limit(1);
  if (!unitRow) {
    return { success: false, error: 'Unit villa tidak ditemukan.' };
  }
  const [propRow] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, input.propertyId || unitRow.propertyId))
    .limit(1);

  const nights = Math.max(1, Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24)));
  const pricePerNight = unitRow.price;
  const subtotal = pricePerNight * nights;
  const discount = nights >= 3 ? Math.round(subtotal * 0.05) : 0;
  const additionalFee = 150000;
  const totalPrice = subtotal - discount + additionalFee;

  const bookingId =
    input.id || `VL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date();

  const [createdBooking] = await db
    .insert(bookings)
    .values({
      id: bookingId,
      guestId: input.guestId,
      guestName: input.guestName,
      guestEmail: input.guestEmail.trim().toLowerCase(),
      guestPhone: input.guestPhone,
      propertyId: propRow?.id || unitRow.propertyId,
      propertyName: propRow?.name || unitRow.propertyName,
      unitId: unitRow.id,
      unitName: unitRow.name,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      numberOfGuests: input.numberOfGuests,
      pricePerNight,
      totalNights: nights,
      subtotal,
      discount,
      additionalFee,
      totalPrice,
      bookingStatus: 'Pending',
      paymentStatus: 'Waiting Payment',
      notes: input.notes || null,
      reviewed: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const paymentId = input.paymentId || `pay-${Date.now()}`;
  const [createdPayment] = await db
    .insert(payments)
    .values({
      id: paymentId,
      bookingId: createdBooking.id,
      guestId: input.guestId,
      guestName: input.guestName,
      amount: totalPrice,
      method: 'QRIS',
      status: 'Waiting Payment',
      transactionTime: now,
    })
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'CREATE_BOOKING',
      entity: `Booking #${createdBooking.id}`,
      user: input.guestName,
      details: `Membuat pemesanan baru di ${createdBooking.unitName}`,
    },
    notif: {
      title: 'Pemesanan Baru Masuk',
      message: `${input.guestName} memesan ${createdBooking.unitName} (${createdBooking.checkIn} s/d ${createdBooking.checkOut})`,
      type: 'booking',
      link: '/owner/bookings',
    },
  });

  return {
    success: true,
    booking: mapBooking(createdBooking),
    payment: mapPayment(createdPayment),
  };
}

export async function updateBookingStatusRecord(
  id: string,
  status: BookingStatus,
  actorName = 'Owner'
): Promise<{ booking: Booking; payment?: Payment } | null> {
  await ensureSeedVillaData();
  const [target] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!target) return null;

  const [matchingPayment] = await db
    .select()
    .from(payments)
    .where(eq(payments.bookingId, id))
    .limit(1);

  const now = new Date();
  const isConfirmingStay = status === 'Confirmed' || status === 'CheckedIn' || status === 'CheckedOut';
  const isWaiting =
    target.paymentStatus === 'Waiting Payment' ||
    target.paymentStatus === 'Waiting Verification' ||
    target.paymentStatus === 'Pending';
  const shouldMarkPaid = Boolean(isConfirmingStay && isWaiting);

  const [updatedBooking] = await db
    .update(bookings)
    .set({
      bookingStatus: status,
      ...(shouldMarkPaid
        ? {
            paymentStatus: 'Paid',
            paymentMethod: target.paymentMethod || matchingPayment?.method || 'Bank Transfer',
          }
        : {}),
      updatedAt: now,
    })
    .where(eq(bookings.id, id))
    .returning();

  let updatedPayment: Payment | undefined;
  if (shouldMarkPaid) {
    if (matchingPayment) {
      const [upPay] = await db
        .update(payments)
        .set({
          status: 'Paid',
          verifiedAt: matchingPayment.verifiedAt || now,
          notes: matchingPayment.notes || 'Pembayaran dikonfirmasi oleh Owner',
        })
        .where(eq(payments.id, matchingPayment.id))
        .returning();
      updatedPayment = upPay ? mapPayment(upPay) : undefined;
    } else {
      const validMethods: Payment['method'][] = ['QRIS', 'Bank Transfer', 'Virtual Account', 'E-Wallet'];
      const method: Payment['method'] = validMethods.includes(
        target.paymentMethod as Payment['method']
      )
        ? (target.paymentMethod as Payment['method'])
        : 'Bank Transfer';

      const [newPay] = await db
        .insert(payments)
        .values({
          id: `pay-${Date.now()}`,
          bookingId: target.id,
          guestId: target.guestId,
          guestName: target.guestName,
          amount: target.totalPrice,
          method,
          provider:
            method === 'QRIS'
              ? 'Villaré QRIS Merchant #98721'
              : method === 'Bank Transfer'
              ? 'BCA Manual Transfer'
              : method,
          status: 'Paid',
          transactionTime: now,
          verifiedAt: now,
          notes: 'Pembayaran dikonfirmasi oleh Owner',
        })
        .returning();
      updatedPayment = newPay ? mapPayment(newPay) : undefined;
    }

    await writeAuditAndNotif({
      audit: {
        action: 'UPDATE_BOOKING_STATUS',
        entity: `Booking #${id}`,
        user: actorName,
        details: `Mengonfirmasi booking menjadi ${status} dan mengubah status pembayaran menjadi Paid`,
      },
      notif: {
        title: 'Booking Dikonfirmasi & Pembayaran Lunas',
        message: `Booking #${id} telah dikonfirmasi oleh ${actorName} dan status pembayaran diperbarui menjadi Paid.`,
        type: 'payment',
        link: `/invoices/${id}`,
      },
    });
  } else {
    await writeAuditAndNotif({
      audit: {
        action: 'UPDATE_BOOKING_STATUS',
        entity: `Booking #${id}`,
        user: actorName,
        details: `Mengubah status booking menjadi ${status}`,
      },
      notif: {
        title: 'Status Booking Diperbarui',
        message: `Booking #${id} diubah statusnya menjadi ${status}`,
        type: 'booking',
        link: '/owner/bookings',
      },
    });
  }

  return { booking: mapBooking(updatedBooking), payment: updatedPayment };
}

export async function cancelBookingRecord(
  id: string,
  reason = 'Tidak disebutkan',
  actorName = 'Guest / Owner'
): Promise<Booking | null> {
  await ensureSeedVillaData();
  const [target] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!target) return null;

  const nextPaymentStatus = target.paymentStatus === 'Paid' ? 'Refunded' : 'Expired';
  const [updated] = await db
    .update(bookings)
    .set({
      bookingStatus: 'Cancelled',
      paymentStatus: nextPaymentStatus,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, id))
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'CANCEL_BOOKING',
      entity: `Booking #${id}`,
      user: actorName,
      details: `Pembatalan booking. Alasan: ${reason}`,
    },
  });

  return updated ? mapBooking(updated) : null;
}

export async function submitPaymentRecord(input: {
  bookingId: string;
  method: 'QRIS' | 'Bank Transfer' | 'Virtual Account' | 'E-Wallet';
  provider?: string;
  proofUrl?: string;
}): Promise<{ booking: Booking; payment: Payment } | null> {
  await ensureSeedVillaData();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, input.bookingId))
    .limit(1);
  if (!booking) return null;

  const now = new Date();
  const provider =
    typeof input.provider === 'string' && input.provider.trim()
      ? input.provider.trim()
      : input.method === 'QRIS'
      ? 'Villaré QRIS Merchant #98721'
      : input.method === 'Bank Transfer'
      ? 'BCA Manual Transfer'
      : input.method;

  const [existingPay] = await db
    .select()
    .from(payments)
    .where(eq(payments.bookingId, input.bookingId))
    .limit(1);

  let savedPay: typeof payments.$inferSelect;
  if (existingPay) {
    const [updatedPay] = await db
      .update(payments)
      .set({
        amount: booking.totalPrice,
        method: input.method,
        provider,
        status: 'Waiting Verification',
        proofUrl: input.proofUrl || existingPay.proofUrl,
        transactionTime: now,
        verifiedAt: null,
      })
      .where(eq(payments.id, existingPay.id))
      .returning();
    savedPay = updatedPay;
  } else {
    const [insertedPay] = await db
      .insert(payments)
      .values({
        id: `pay-${Date.now()}`,
        bookingId: booking.id,
        guestId: booking.guestId,
        guestName: booking.guestName,
        amount: booking.totalPrice,
        method: input.method,
        provider,
        status: 'Waiting Verification',
        proofUrl: input.proofUrl || null,
        transactionTime: now,
      })
      .returning();
    savedPay = insertedPay;
  }

  const [updatedBooking] = await db
    .update(bookings)
    .set({
      paymentStatus: 'Waiting Verification',
      bookingStatus: 'Pending',
      paymentMethod: input.method,
      updatedAt: now,
    })
    .where(eq(bookings.id, booking.id))
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'PAYMENT_SUBMITTED',
      entity: `Payment #${savedPay.id}`,
      user: booking.guestName,
      details: `Bukti pembayaran ${input.method} dikirim, menunggu ACC Owner.`,
    },
    notif: {
      title: 'Pembayaran Masuk - Menunggu ACC Owner',
      message: `${booking.guestName} telah mengirim pembayaran ${input.method} untuk booking #${booking.id}. Silakan periksa dan ACC.`,
      type: 'payment',
      link: '/owner/payments',
    },
  });

  return { booking: mapBooking(updatedBooking), payment: mapPayment(savedPay) };
}

export async function verifyPaymentRecord(
  paymentId: string,
  actorName = 'Owner'
): Promise<{ payment: Payment; booking?: Booking } | null> {
  await ensureSeedVillaData();
  const [pay] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  if (!pay) return null;

  const now = new Date();
  const [updatedPay] = await db
    .update(payments)
    .set({ status: 'Paid', verifiedAt: now })
    .where(eq(payments.id, paymentId))
    .returning();

  const [bookingRow] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, pay.bookingId))
    .limit(1);

  let updatedBooking: Booking | undefined;
  if (bookingRow) {
    const [upBook] = await db
      .update(bookings)
      .set({
        paymentStatus: 'Paid',
        bookingStatus: bookingRow.bookingStatus === 'Pending' ? 'Confirmed' : bookingRow.bookingStatus,
        paymentMethod: bookingRow.paymentMethod || pay.method,
        updatedAt: now,
      })
      .where(eq(bookings.id, bookingRow.id))
      .returning();
    updatedBooking = upBook ? mapBooking(upBook) : undefined;
  }

  await writeAuditAndNotif({
    audit: {
      action: 'VERIFY_PAYMENT',
      entity: `Payment #${paymentId}`,
      user: actorName,
      details: 'Verifikasi dan ACC pembayaran berhasil. Tiket & invoice resmi telah diterbitkan.',
    },
    notif: {
      title: 'Pembayaran Disetujui (ACC) & Tiket Terbit!',
      message: `Pembayaran untuk booking #${pay.bookingId} telah disetujui oleh Owner. Tiket reservasi dan invoice resmi siap diunduh!`,
      type: 'payment',
      link: `/invoices/${pay.bookingId}`,
    },
  });

  return { payment: mapPayment(updatedPay), booking: updatedBooking };
}

export async function rejectPaymentRecord(
  paymentId: string,
  reason = 'Bukti tidak valid',
  actorName = 'Owner'
): Promise<{ payment: Payment; booking?: Booking } | null> {
  await ensureSeedVillaData();
  const [pay] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  if (!pay) return null;

  const [updatedPay] = await db
    .update(payments)
    .set({ status: 'Rejected', notes: reason })
    .where(eq(payments.id, paymentId))
    .returning();

  const [upBook] = await db
    .update(bookings)
    .set({ paymentStatus: 'Rejected', updatedAt: new Date() })
    .where(eq(bookings.id, pay.bookingId))
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'REJECT_PAYMENT',
      entity: `Payment #${paymentId}`,
      user: actorName,
      details: `Menolak pembayaran. Alasan: ${reason}`,
    },
  });

  return {
    payment: mapPayment(updatedPay),
    booking: upBook ? mapBooking(upBook) : undefined,
  };
}

export async function createReviewRecord(input: {
  id?: string;
  propertyId: string;
  propertyName: string;
  unitId?: string;
  unitName?: string;
  guestId: string;
  guestName: string;
  guestAvatar?: string;
  rating: number;
  comment: string;
  bookingId?: string;
}): Promise<{ review: Review; property?: Property }> {
  await ensureSeedVillaData();
  const now = new Date();
  const [created] = await db
    .insert(reviews)
    .values({
      id: input.id || `rev-${Date.now()}`,
      propertyId: input.propertyId,
      propertyName: input.propertyName,
      unitId: input.unitId || null,
      unitName: input.unitName || null,
      guestId: input.guestId,
      guestName: input.guestName,
      guestAvatar: input.guestAvatar?.trim() ? input.guestAvatar.trim() : null,
      rating: input.rating,
      comment: input.comment.trim(),
      stayDate: now.toISOString().split('T')[0],
      verifiedStay: true,
      bookingId: input.bookingId || null,
      createdAt: now,
    })
    .returning();

  if (input.bookingId) {
    await db
      .update(bookings)
      .set({ reviewed: true, updatedAt: now })
      .where(eq(bookings.id, input.bookingId));
  }

  const propReviews = await db
    .select({ rating: reviews.rating })
    .from(reviews)
    .where(eq(reviews.propertyId, input.propertyId));

  const totalScore = propReviews.reduce((sum, r) => sum + r.rating, 0);
  const newAvg = propReviews.length > 0 ? parseFloat((totalScore / propReviews.length).toFixed(2)) : 5.0;

  const [updatedProp] = await db
    .update(properties)
    .set({
      rating: newAvg,
      reviewCount: propReviews.length,
      updatedAt: now,
    })
    .where(eq(properties.id, input.propertyId))
    .returning();

  await writeAuditAndNotif({
    audit: {
      action: 'ADD_REVIEW',
      entity: `Review #${created.id}`,
      user: input.guestName,
      details: `Memberikan ulasan ${input.rating}★ untuk ${input.propertyName}`,
    },
    notif: {
      title: 'Ulasan Tamu Baru Diterima',
      message: `${input.guestName} memberikan ulasan ${input.rating}★ untuk ${input.propertyName}`,
      type: 'system',
      link: `/villas/${input.propertyId}`,
    },
  });

  return {
    review: mapReview(created),
    property: updatedProp ? mapProperty(updatedProp) : undefined,
  };
}

export async function markNotificationReadRecord(id: string): Promise<NotificationItem | null> {
  await ensureSeedVillaData();
  const [updated] = await db
    .update(notifications)
    .set({ read: true })
    .where(eq(notifications.id, id))
    .returning();
  return updated ? mapNotification(updated) : null;
}

export async function syncUserProfileToOperationalTables(opts: {
  uid: string;
  previousEmail: string;
  name?: string;
  email?: string;
  phone?: string;
}): Promise<void> {
  try {
    const cleanPrevEmail = opts.previousEmail.trim().toLowerCase();
    const bookingUpdate: Record<string, unknown> = {};
    if (typeof opts.name === 'string') bookingUpdate.guestName = opts.name.trim();
    if (typeof opts.email === 'string') bookingUpdate.guestEmail = opts.email.trim().toLowerCase();
    if (typeof opts.phone === 'string') bookingUpdate.guestPhone = opts.phone.trim();

    if (Object.keys(bookingUpdate).length > 0) {
      await db
        .update(bookings)
        .set({ ...bookingUpdate, updatedAt: new Date() })
        .where(
          or(
            eq(bookings.guestId, opts.uid),
            sql`lower(${bookings.guestEmail}) = ${cleanPrevEmail}`
          )
        );
    }

    if (typeof opts.name === 'string') {
      const cleanName = opts.name.trim();
      await Promise.all([
        db.update(payments).set({ guestName: cleanName }).where(eq(payments.guestId, opts.uid)),
        db.update(reviews).set({ guestName: cleanName }).where(eq(reviews.guestId, opts.uid)),
      ]);
    }
  } catch (err) {
    console.error('Failed syncing user profile to operational tables:', err);
  }
}

export async function deleteGuestOperationalData(opts: {
  guestId?: string;
  email?: string;
  actorName?: string;
}): Promise<{
  deletedBookings: number;
  deletedPayments: number;
  deletedReviews: number;
}> {
  await ensureSeedVillaData();
  const cleanGuestId =
    typeof opts.guestId === 'string' && opts.guestId.trim() && !opts.guestId.startsWith('booking-guest-')
      ? opts.guestId.trim()
      : '';
  const cleanEmail = typeof opts.email === 'string' ? opts.email.trim().toLowerCase() : '';

  const bookingConditions = [];
  if (cleanGuestId) bookingConditions.push(eq(bookings.guestId, cleanGuestId));
  if (cleanEmail) bookingConditions.push(sql`lower(${bookings.guestEmail}) = ${cleanEmail}`);

  const matchedBookings =
    bookingConditions.length > 0
      ? await db
          .select({ id: bookings.id })
          .from(bookings)
          .where(bookingConditions.length === 1 ? bookingConditions[0] : or(...bookingConditions))
      : [];

  const matchedBookingIds = matchedBookings.map((b) => b.id);

  // Find affected properties from reviews before deletion
  const reviewConditions = [];
  if (cleanGuestId) reviewConditions.push(eq(reviews.guestId, cleanGuestId));
  if (matchedBookingIds.length > 0) reviewConditions.push(inArray(reviews.bookingId, matchedBookingIds));

  const matchedReviews =
    reviewConditions.length > 0
      ? await db
          .select({ id: reviews.id, propertyId: reviews.propertyId })
          .from(reviews)
          .where(reviewConditions.length === 1 ? reviewConditions[0] : or(...reviewConditions))
      : [];

  const affectedPropertyIds = Array.from(new Set(matchedReviews.map((r) => r.propertyId)));

  let deletedPayments = 0;
  const paymentConditions = [];
  if (cleanGuestId) paymentConditions.push(eq(payments.guestId, cleanGuestId));
  if (matchedBookingIds.length > 0) paymentConditions.push(inArray(payments.bookingId, matchedBookingIds));

  if (paymentConditions.length > 0) {
    const delPay = await db
      .delete(payments)
      .where(paymentConditions.length === 1 ? paymentConditions[0] : or(...paymentConditions))
      .returning({ id: payments.id });
    deletedPayments = delPay.length;
  }

  let deletedReviews = 0;
  if (reviewConditions.length > 0) {
    const delRev = await db
      .delete(reviews)
      .where(reviewConditions.length === 1 ? reviewConditions[0] : or(...reviewConditions))
      .returning({ id: reviews.id });
    deletedReviews = delRev.length;
  }

  let deletedBookings = 0;
  if (bookingConditions.length > 0) {
    const delBook = await db
      .delete(bookings)
      .where(bookingConditions.length === 1 ? bookingConditions[0] : or(...bookingConditions))
      .returning({ id: bookings.id });
    deletedBookings = delBook.length;
  }

  const now = new Date();
  for (const propId of affectedPropertyIds) {
    const remaining = await db
      .select({ rating: reviews.rating })
      .from(reviews)
      .where(eq(reviews.propertyId, propId));
    const totalScore = remaining.reduce((sum, r) => sum + r.rating, 0);
    const avg = remaining.length > 0 ? parseFloat((totalScore / remaining.length).toFixed(2)) : 5.0;
    await db
      .update(properties)
      .set({ rating: avg, reviewCount: remaining.length, updatedAt: now })
      .where(eq(properties.id, propId));
  }

  if (deletedBookings > 0 || deletedPayments > 0 || deletedReviews > 0) {
    await writeAuditAndNotif({
      audit: {
        action: 'OWNER_DELETED_GUEST_DATA',
        entity: cleanEmail || cleanGuestId || 'Guest',
        user: opts.actorName || 'Owner',
        details: `Menghapus data tamu (${deletedBookings} reservasi, ${deletedPayments} pembayaran, ${deletedReviews} ulasan)`,
      },
    });
  }

  return { deletedBookings, deletedPayments, deletedReviews };
}
