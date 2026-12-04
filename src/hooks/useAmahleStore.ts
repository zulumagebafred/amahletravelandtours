import {useEffect, useState} from 'react';
import {
  DepositStatus,
  INITIAL_RESERVATIONS,
  INITIAL_TOUR_PACKAGES,
  Reservation,
  TourPackage,
} from '../data/tours';

const TOURS_STORAGE_KEY = 'amahle_tours_v1';
const RESERVATIONS_STORAGE_KEY = 'amahle_reservations_v1';

function readStoredList<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function useAmahleStore() {
  const [tours, setTours] = useState<TourPackage[]>(() =>
    readStoredList<TourPackage>(TOURS_STORAGE_KEY, INITIAL_TOUR_PACKAGES),
  );
  const [reservations, setReservations] = useState<Reservation[]>(() =>
    readStoredList<Reservation>(RESERVATIONS_STORAGE_KEY, INITIAL_RESERVATIONS),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(TOURS_STORAGE_KEY, JSON.stringify(tours));
    } catch {
      // Ignore storage quota errors
    }
  }, [tours]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(reservations));
    } catch {
      // Ignore storage quota errors
    }
  }, [reservations]);

  const addTour = (newTour: TourPackage) => {
    setTours((prev) => [newTour, ...prev]);
  };

  const updateTour = (updated: TourPackage) => {
    setTours((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const duplicateTour = (tourId: string): TourPackage | null => {
    const source = tours.find((t) => t.id === tourId);
    if (!source) return null;
    const copy: TourPackage = {
      ...source,
      id: `tour-${Date.now()}`,
      title: `${source.title} (Copy)`,
      isSoldOut: false,
    };
    setTours((prev) => [copy, ...prev]);
    return copy;
  };

  const toggleSoldOut = (tourId: string) => {
    setTours((prev) =>
      prev.map((t) => (t.id === tourId ? {...t, isSoldOut: !t.isSoldOut} : t)),
    );
  };

  const toggleSpecialEvent = (tourId: string) => {
    setTours((prev) =>
      prev.map((t) =>
        t.id === tourId
          ? {
              ...t,
              isSpecialEvent: !t.isSpecialEvent,
              specialBadgeLabel: !t.isSpecialEvent
                ? t.specialBadgeLabel || 'Featured Special Event'
                : undefined,
            }
          : t,
      ),
    );
  };

  const deleteTour = (tourId: string) => {
    setTours((prev) => prev.filter((t) => t.id !== tourId));
  };

  const addReservation = (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'depositStatus'>,
    initialStatus: DepositStatus = 'Awaiting POP',
  ): Reservation => {
    const existing = payload.paymentReference
      ? reservations.find((r) => r.paymentReference === payload.paymentReference)
      : undefined;
    if (existing) {
      return existing;
    }
    const record: Reservation = {
      ...payload,
      id: `RES-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      depositStatus: initialStatus,
      createdAt: new Date().toISOString(),
    };
    setReservations((prev) => [record, ...prev]);
    return record;
  };

  const markReservationPaidByReference = (paymentReference: string) => {
    setReservations((prev) =>
      prev.map((r) =>
        r.paymentReference === paymentReference
          ? {...r, depositStatus: 'Paid'}
          : r,
      ),
    );
  };

  const verifyReservationPop = (reservationId: string) => {
    setReservations((prev) =>
      prev.map((r) =>
        r.id === reservationId
          ? {
              ...r,
              depositStatus: r.depositStatus === 'Paid' ? 'Awaiting POP' : 'Paid',
            }
          : r,
      ),
    );
  };

  const deleteReservation = (reservationId: string) => {
    setReservations((prev) => prev.filter((r) => r.id !== reservationId));
  };

  const resetDemoData = () => {
    setTours(INITIAL_TOUR_PACKAGES);
    setReservations(INITIAL_RESERVATIONS);
  };

  return {
    tours,
    reservations,
    addTour,
    updateTour,
    duplicateTour,
    toggleSoldOut,
    toggleSpecialEvent,
    deleteTour,
    addReservation,
    markReservationPaidByReference,
    verifyReservationPop,
    deleteReservation,
    resetDemoData,
  };
}
