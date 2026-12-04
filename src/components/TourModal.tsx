import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  AMAHLE_BANKING,
  buildWhatsAppUrl,
  DEFAULT_PICKUP_POINTS,
  formatLilangeni,
  Reservation,
  TourPackage,
} from '../data/tours';
import {TourMedia} from './TourArtwork';

export type ModalInitialTab = 'book' | 'itinerary';

interface TourModalProps {
  tour: TourPackage | null;
  initialTab?: ModalInitialTab;
  onClose: () => void;
  onSaveReservation: (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'depositStatus'>,
  ) => Reservation;
}

export function TourModal({
  tour,
  initialTab = 'book',
  onClose,
  onSaveReservation,
}: TourModalProps) {
  const [activeTab, setActiveTab] = useState<ModalInitialTab>(initialTab);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [guestName, setGuestName] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [guests, setGuests] = useState<number>(1);
  const [pickupPoint, setPickupPoint] = useState<string>('');
  const [stepError, setStepError] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<Reservation | null>(null);

  useEffect(() => {
    if (!tour) return;
    setActiveTab(tour.isSoldOut ? 'itinerary' : initialTab);
    setStep(1);
    setGuests(1);
    setStepError('');
    setSavedRecord(null);
    setPickupPoint(tour.pickupPoints?.[0] || DEFAULT_PICKUP_POINTS[0]);
  }, [tour, initialTab]);

  useEffect(() => {
    if (!tour) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tour, onClose]);

  const pickupOptions = tour
    ? Array.from(new Set([...(tour.pickupPoints || []), ...DEFAULT_PICKUP_POINTS]))
    : DEFAULT_PICKUP_POINTS;

  const totalCost = tour ? tour.pricePerPerson * guests : 0;
  const depositDue = tour ? tour.depositPerPerson * guests : 0;
  const balanceDue = Math.max(0, totalCost - depositDue);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleStep1Next = () => {
    if (!guestName.trim()) {
      setStepError('Please enter your full name to continue.');
      return;
    }
    if (whatsappPhone.trim().length < 7) {
      setStepError('Please enter a valid WhatsApp phone number.');
      return;
    }
    setStepError('');
    setStep(2);
  };

  const buildBookingMessage = (resId?: string) => {
    if (!tour) return '';
    return [
      `Hello Amahle Travel & Tours, I am reserving seat(s) for "${tour.title}"${tour.dates ? ` (${tour.dates})` : ''}.`,
      resId ? `• Reference: ${resId}` : null,
      `• Guest Name: ${guestName.trim()}`,
      `• WhatsApp Phone: ${whatsappPhone.trim()}`,
      `• Number of Guests: ${guests}`,
      `• Pick-up Point: ${pickupPoint}`,
      `• Total Cost: ${formatLilangeni(totalCost)} (${formatLilangeni(tour.pricePerPerson)} pp)`,
      `• Non-Refundable Deposit Due: ${formatLilangeni(depositDue)}`,
      `• Remaining Balance: ${formatLilangeni(balanceDue)}`,
      '',
      'I am attaching my Proof of Payment (POP) screenshot below for registration. Thank you!',
    ]
      .filter((line) => line !== null)
      .join('\n');
  };

  const handleConfirmAndSave = () => {
    if (!tour) return;
    if (!savedRecord) {
      const created = onSaveReservation({
        tourId: tour.id,
        tourTitle: tour.title,
        guestName: guestName.trim(),
        whatsappPhone: whatsappPhone.trim(),
        guests,
        pickupPoint,
        pricePerPerson: tour.pricePerPerson,
        depositPerPerson: tour.depositPerPerson,
        totalCost,
        depositDue,
        balanceDue,
      });
      setSavedRecord(created);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(buildBookingMessage(savedRecord?.id));

  return (
    <AnimatePresence>
      {tour && (
        <motion.div
          key="tour-modal-backdrop"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.24, ease: 'easeOut'}}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#132A1E]/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-tour-title"
          onClick={onClose}
        >
          <motion.div
            key={tour.id}
            initial={{opacity: 0, scale: 0.96, y: 36}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.96, y: 24}}
            transition={{type: 'spring', stiffness: 320, damping: 28}}
            className="relative max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B] shadow-2xl sm:max-h-[92vh] sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.button
              type="button"
              onClick={onClose}
              whileHover={{scale: 1.08, rotate: 90}}
              whileTap={{scale: 0.92}}
              transition={{type: 'spring', stiffness: 400, damping: 24}}
              aria-label="Close booking modal"
              className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#F8F5F0]/95 text-[#1B3B2B] shadow-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] sm:top-4 sm:right-4"
            >
              <X className="h-5 w-5" />
            </motion.button>

            {/* Hero Header Image */}
            <div className="relative h-44 w-full overflow-hidden sm:h-60">
              <motion.div
                initial={{scale: 1.08}}
                animate={{scale: 1}}
                transition={{duration: 0.7, ease: [0.16, 1, 0.3, 1]}}
                className="h-full w-full"
              >
                <TourMedia
                  title={tour.title}
                  image={tour.image}
                  artworkVariant={tour.artworkVariant}
                  className="h-full w-full"
                />
              </motion.div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#132A1E]/92 via-[#132A1E]/45 to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 text-[#F8F5F0] sm:right-6 sm:bottom-5 sm:left-6">
                <p className="text-[11px] font-medium tracking-wide text-[#E5A271] sm:text-xs">
                  {tour.dates ? `${tour.dates} · ` : ''}
                  {tour.metadataLine}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    id="modal-tour-title"
                    className="font-serif text-lg font-semibold tracking-tight text-balance sm:text-2xl"
                  >
                    {tour.title}
                  </h3>
                  <span className="font-serif text-lg font-semibold text-[#F8F5F0] tabular-nums sm:text-xl">
                    {formatLilangeni(tour.pricePerPerson)}{' '}
                    <span className="font-sans text-xs font-normal text-[#F8F5F0]/80">pp</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Mode Switcher: Booking Flow vs Full Itinerary */}
            <div className="border-b border-[#1B3B2B]/10 bg-white px-4 py-3 sm:px-8">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                <div className="grid grid-cols-2 rounded-lg bg-[#EDE7DD] p-1 sm:inline-flex">
                  <button
                    type="button"
                    disabled={tour.isSoldOut}
                    onClick={() => setActiveTab('book')}
                    className={`relative min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                      activeTab === 'book'
                        ? 'text-[#F8F5F0]'
                        : 'text-[#1B3B2B]/75 hover:text-[#1B3B2B]'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {activeTab === 'book' && (
                      <motion.span
                        layoutId="modalTabBg"
                        transition={{type: 'spring', stiffness: 450, damping: 32}}
                        className="absolute inset-0 rounded-md bg-[#1B3B2B]"
                      />
                    )}
                    <span className="relative z-10">
                      {tour.isSoldOut ? 'Sold Out' : 'Book & Reserve Seat'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('itinerary')}
                    className={`relative min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                      activeTab === 'itinerary'
                        ? 'text-[#F8F5F0]'
                        : 'text-[#1B3B2B]/75 hover:text-[#1B3B2B]'
                    }`}
                  >
                    {activeTab === 'itinerary' && (
                      <motion.span
                        layoutId="modalTabBg"
                        transition={{type: 'spring', stiffness: 450, damping: 32}}
                        className="absolute inset-0 rounded-md bg-[#1B3B2B]"
                      />
                    )}
                    <span className="relative z-10">Itinerary &amp; Inclusions</span>
                  </button>
                </div>

                {activeTab === 'book' && !tour.isSoldOut && (
                  <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#1B3B2B]/70 tabular-nums sm:justify-start">
                    <span className={step === 1 ? 'text-[#C86D3B]' : ''}>1. Details</span>
                    <span aria-hidden="true">/</span>
                    <span className={step === 2 ? 'text-[#C86D3B]' : ''}>2. Payment</span>
                    <span aria-hidden="true">/</span>
                    <span className={step === 3 ? 'text-[#C86D3B]' : ''}>3. Send POP</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-8">
              <AnimatePresence mode="wait">
                {activeTab === 'itinerary' || tour.isSoldOut ? (
                  <motion.div
                    key="tab-itinerary"
                    initial={{opacity: 0, y: 12}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -12}}
                    transition={{duration: 0.25}}
                    className="space-y-6"
                  >
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#1B3B2B]/10 pb-4 text-sm text-[#1B3B2B]/80">
                      <span className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#C86D3B]" />
                        {tour.destination}
                      </span>
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#C86D3B]" />
                        {tour.departure}
                      </span>
                      <span className="font-semibold text-[#1B3B2B] tabular-nums">
                        Deposit: {formatLilangeni(tour.depositPerPerson)} pp
                      </span>
                    </div>

                    <p className="text-base leading-relaxed text-[#1B3B2B]/90">
                      {tour.recommendedFor}
                    </p>

                    <div className="grid gap-6 md:grid-cols-2">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#1B3B2B]">
                          Trip Highlights
                        </h4>
                        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#1B3B2B]/85">
                          {tour.highlights.map((highlight) => (
                            <li key={highlight} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C86D3B]" />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#1B3B2B]">
                          Tour Covers / Included
                        </h4>
                        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#1B3B2B]/85">
                          {tour.included.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B2B]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {tour.pickupPoints?.length > 0 && (
                      <div className="rounded-xl border border-[#1B3B2B]/10 bg-white p-4">
                        <h4 className="font-serif text-base font-semibold text-[#1B3B2B]">
                          Confirmed Pick-up Points
                        </h4>
                        <ul className="mt-2 grid gap-2 text-sm text-[#1B3B2B]/80 sm:grid-cols-2">
                          {tour.pickupPoints.map((pt) => (
                            <li key={pt} className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C86D3B]" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="border-t border-[#1B3B2B]/10 pt-5">
                      <h4 className="font-serif text-lg font-semibold text-[#1B3B2B]">
                        Route &amp; Itinerary Overview
                      </h4>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        {tour.itinerarySteps.map((itStep) => (
                          <div
                            key={itStep.phase}
                            className="rounded-xl border border-[#1B3B2B]/10 bg-white p-4"
                          >
                            <p className="text-xs font-semibold tracking-wide text-[#C86D3B]">
                              {itStep.phase}
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#1B3B2B]/80">
                              {itStep.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {!tour.isSoldOut && (
                      <div className="flex justify-end pt-2">
                        <motion.button
                          type="button"
                          whileHover={{scale: 1.02}}
                          whileTap={{scale: 0.97}}
                          onClick={() => setActiveTab('book')}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] sm:w-auto"
                        >
                          Proceed to Reserve Seat
                          <ArrowRight className="h-4 w-4" />
                        </motion.button>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`booking-step-${step}`}
                    initial={{opacity: 0, x: 18}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: -18}}
                    transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                    className="space-y-6"
                  >
                    {/* STEP 1: Guest Details & Auto-Calculated Cost */}
                    {step === 1 && (
                      <>
                        <div className="rounded-xl border border-[#1B3B2B]/10 bg-white p-4 sm:p-6">
                          <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                            Step 1: Guest Details &amp; Pick-up Point
                          </h4>
                          <p className="mt-1 text-sm text-[#1B3B2B]/70">
                            {tour.depositNote ||
                              `Secure your seat with a ${formatLilangeni(tour.depositPerPerson)} per person deposit.`}
                          </p>

                          <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="book-guest-name"
                                className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/80"
                              >
                                Guest Full Name *
                              </label>
                              <div className="relative mt-1.5">
                                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                                <input
                                  id="book-guest-name"
                                  type="text"
                                  value={guestName}
                                  onChange={(e) => {
                                    setGuestName(e.target.value);
                                    setStepError('');
                                  }}
                                  placeholder="e.g. Sipho Dlamini"
                                  className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/40 focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                                />
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="book-whatsapp-phone"
                                className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/80"
                              >
                                WhatsApp Phone Number *
                              </label>
                              <div className="relative mt-1.5">
                                <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                                <input
                                  id="book-whatsapp-phone"
                                  type="tel"
                                  value={whatsappPhone}
                                  onChange={(e) => {
                                    setWhatsappPhone(e.target.value);
                                    setStepError('');
                                  }}
                                  placeholder="e.g. +268 7600 0000"
                                  className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base text-[#1B3B2B] tabular-nums placeholder:text-[#1B3B2B]/40 focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/80">
                                Number of Guests
                              </label>
                              <div className="mt-1.5 flex h-11 items-center justify-between rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-1.5">
                                <motion.button
                                  type="button"
                                  whileTap={{scale: 0.88}}
                                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                                  aria-label="Decrease guests"
                                  className="flex h-9 w-10 items-center justify-center rounded-md text-[#1B3B2B] hover:bg-[#1B3B2B]/10"
                                >
                                  <Minus className="h-4 w-4" />
                                </motion.button>
                                <span className="text-sm font-semibold text-[#1B3B2B] tabular-nums">
                                  {guests} {guests === 1 ? 'Seat' : 'Seats'}
                                </span>
                                <motion.button
                                  type="button"
                                  whileTap={{scale: 0.88}}
                                  onClick={() => setGuests((g) => Math.min(24, g + 1))}
                                  aria-label="Increase guests"
                                  className="flex h-9 w-10 items-center justify-center rounded-md text-[#1B3B2B] hover:bg-[#1B3B2B]/10"
                                >
                                  <Plus className="h-4 w-4" />
                                </motion.button>
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="book-pickup"
                                className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/80"
                              >
                                Pick-up Point
                              </label>
                              <div className="relative mt-1.5">
                                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                                <select
                                  id="book-pickup"
                                  value={pickupPoint}
                                  onChange={(e) => setPickupPoint(e.target.value)}
                                  className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base font-medium text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                                >
                                  {pickupOptions.map((pt) => (
                                    <option key={pt} value={pt}>
                                      {pt}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          {/* Live Fee Breakdown */}
                          <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-[#1B3B2B]/12 bg-[#F8F5F0] p-3.5 sm:mt-6 sm:gap-3 sm:p-4">
                            <div>
                              <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
                                Total Cost
                              </p>
                              <p className="mt-0.5 font-serif text-base font-semibold text-[#1B3B2B] tabular-nums sm:text-lg">
                                {formatLilangeni(totalCost)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-medium text-[#C86D3B] sm:text-xs">
                                Deposit Due
                              </p>
                              <p className="mt-0.5 font-serif text-base font-semibold text-[#C86D3B] tabular-nums sm:text-lg">
                                {formatLilangeni(depositDue)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
                                Balance
                              </p>
                              <p className="mt-0.5 font-serif text-base font-semibold text-[#1B3B2B] tabular-nums sm:text-lg">
                                {formatLilangeni(balanceDue)}
                              </p>
                            </div>
                          </div>

                          {stepError && (
                            <p
                              role="alert"
                              className="mt-4 rounded-lg border border-[#C86D3B]/35 bg-[#C86D3B]/10 px-4 py-2.5 text-sm font-medium text-[#9A491E]"
                            >
                              {stepError}
                            </p>
                          )}

                          <div className="mt-6 flex justify-end">
                            <motion.button
                              type="button"
                              whileHover={{scale: 1.02}}
                              whileTap={{scale: 0.97}}
                              onClick={handleStep1Next}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] sm:w-auto"
                            >
                              Continue to Payment Instructions
                              <ArrowRight className="h-4 w-4" />
                            </motion.button>
                          </div>
                        </div>
                      </>
                    )}

                    {/* STEP 2: Real Payment Accounts & 1-Click Copy */}
                    {step === 2 && (
                      <div className="space-y-5">
                        <div className="rounded-xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                                Step 2: Payment Instructions
                              </h4>
                              <p className="mt-1 text-sm text-[#1B3B2B]/70">
                                Pay your deposit of{' '}
                                <strong className="text-[#C86D3B] tabular-nums">
                                  {formatLilangeni(depositDue)}
                                </strong>{' '}
                                (or full {formatLilangeni(totalCost)}) using either account below.
                              </p>
                            </div>
                            <CreditCard className="hidden h-6 w-6 text-[#C86D3B] sm:block" />
                          </div>

                          <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            {/* MTN MoMo Pay */}
                            <div className="flex flex-col justify-between rounded-xl border border-[#1B3B2B]/15 bg-[#F8F5F0] p-4">
                              <div>
                                <p className="text-xs font-semibold tracking-wide text-[#C86D3B]">
                                  MTN MoMo Pay Retail Code
                                </p>
                                <p className="mt-2 font-serif text-3xl font-semibold tracking-wide text-[#1B3B2B] tabular-nums">
                                  {AMAHLE_BANKING.momoCode}
                                </p>
                                <p className="mt-1 text-xs text-[#1B3B2B]/70">
                                  Merchant Name: {AMAHLE_BANKING.accountName}
                                </p>
                              </div>
                              <motion.button
                                type="button"
                                whileTap={{scale: 0.96}}
                                onClick={() => handleCopy('momo', AMAHLE_BANKING.momoCode)}
                                className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#1B3B2B]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B] hover:text-white"
                              >
                                {copiedKey === 'momo' ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    Copied MoMo Code
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy Code 304824
                                  </>
                                )}
                              </motion.button>
                            </div>

                            {/* FNB Eswatini */}
                            <div className="flex flex-col justify-between rounded-xl border border-[#1B3B2B]/15 bg-[#F8F5F0] p-4">
                              <div>
                                <p className="text-xs font-semibold tracking-wide text-[#C86D3B]">
                                  FNB Eswatini Bank Transfer
                                </p>
                                <p className="mt-2 font-serif text-2xl font-semibold text-[#1B3B2B] tabular-nums">
                                  {AMAHLE_BANKING.fnbAccount}
                                </p>
                                <p className="mt-1 text-xs text-[#1B3B2B]/75 tabular-nums">
                                  Branch Code: <strong>{AMAHLE_BANKING.branchCode}</strong> · Swift:{' '}
                                  <strong>{AMAHLE_BANKING.swiftCode}</strong>
                                </p>
                              </div>
                              <div className="mt-4 flex flex-wrap gap-2">
                                <motion.button
                                  type="button"
                                  whileTap={{scale: 0.96}}
                                  onClick={() => handleCopy('fnb', AMAHLE_BANKING.fnbAccount)}
                                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 bg-white px-3 py-2 text-xs font-semibold text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B] hover:text-white"
                                >
                                  {copiedKey === 'fnb' ? (
                                    <>
                                      <Check className="h-3.5 w-3.5" />
                                      Copied Account
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      Copy Account
                                    </>
                                  )}
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{scale: 0.96}}
                                  onClick={() =>
                                    handleCopy(
                                      'fnb-full',
                                      `FNB Eswatini | Acc: ${AMAHLE_BANKING.fnbAccount} | Branch: ${AMAHLE_BANKING.branchCode} | Swift: ${AMAHLE_BANKING.swiftCode} | ${AMAHLE_BANKING.accountName}`,
                                    )
                                  }
                                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 bg-white px-3 py-2 text-xs font-semibold text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B] hover:text-white"
                                >
                                  {copiedKey === 'fnb-full' ? 'Copied All' : 'Copy All'}
                                </motion.button>
                              </div>
                            </div>
                          </div>

                          <div className="mt-5 rounded-lg border border-[#1B3B2B]/12 bg-[#1B3B2B]/5 p-3.5 text-xs leading-relaxed text-[#1B3B2B]/85 sm:p-4">
                            <p className="flex items-start gap-2">
                              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B2B]" />
                              <span>{AMAHLE_BANKING.note}</span>
                            </p>
                          </div>

                          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD] sm:w-auto"
                            >
                              <ArrowLeft className="h-4 w-4" />
                              Back
                            </button>
                            <motion.button
                              type="button"
                              whileHover={{scale: 1.02}}
                              whileTap={{scale: 0.97}}
                              onClick={() => setStep(3)}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] sm:w-auto"
                            >
                              I Have Made Payment / Continue
                              <ArrowRight className="h-4 w-4" />
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 3: Confirm & Send POP on WhatsApp */}
                    {step === 3 && (
                      <div className="rounded-xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-6">
                        <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                          Step 3: Confirm Reservation &amp; Send Proof of Payment
                        </h4>
                        <p className="mt-1 text-sm text-[#1B3B2B]/75">
                          Clicking below logs your seat reservation with our Mbabane team and opens
                          WhatsApp so you can attach your Proof of Payment screenshot.
                        </p>

                        <div className="mt-5 space-y-2.5 rounded-xl border border-[#1B3B2B]/12 bg-[#F8F5F0] p-4 text-sm">
                          <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:gap-4">
                            <span className="text-xs text-[#1B3B2B]/65 sm:text-sm">Tour</span>
                            <span className="font-semibold text-[#1B3B2B] sm:text-right">
                              {tour.title}
                            </span>
                          </div>
                          <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:gap-4">
                            <span className="text-xs text-[#1B3B2B]/65 sm:text-sm">
                              Guest &amp; Phone
                            </span>
                            <span className="font-medium text-[#1B3B2B] tabular-nums sm:text-right">
                              {guestName} · {whatsappPhone}
                            </span>
                          </div>
                          <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:gap-4">
                            <span className="text-xs text-[#1B3B2B]/65 sm:text-sm">
                              Pick-up Point
                            </span>
                            <span className="font-medium text-[#1B3B2B] sm:text-right">
                              {pickupPoint}
                            </span>
                          </div>
                          <div className="flex flex-col justify-between gap-0.5 border-t border-[#1B3B2B]/10 pt-2.5 sm:flex-row sm:gap-4">
                            <span className="text-xs text-[#1B3B2B]/65 sm:text-sm">
                              Seats &amp; Deposit Due
                            </span>
                            <span className="font-semibold text-[#C86D3B] tabular-nums sm:text-right">
                              {guests} {guests === 1 ? 'Seat' : 'Seats'} ·{' '}
                              {formatLilangeni(depositDue)} (Balance {formatLilangeni(balanceDue)})
                            </span>
                          </div>
                        </div>

                        {savedRecord && (
                          <motion.div
                            initial={{opacity: 0, y: 6}}
                            animate={{opacity: 1, y: 0}}
                            className="mt-4 rounded-lg border border-[#1B3B2B]/20 bg-[#1B3B2B]/8 p-3.5 text-sm font-medium text-[#1B3B2B]"
                          >
                            Seat logged under reference{' '}
                            <strong className="tabular-nums">{savedRecord.id}</strong> (Status:
                            Awaiting POP). Attach your payment screenshot in WhatsApp to complete
                            verification.
                          </motion.div>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD] sm:w-auto"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Accounts
                          </button>

                          <motion.a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={handleConfirmAndSave}
                            whileHover={{scale: 1.02}}
                            whileTap={{scale: 0.97}}
                            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] sm:w-auto sm:whitespace-nowrap sm:px-6"
                          >
                            <MessageCircle className="h-4 w-4 shrink-0" />
                            Confirm &amp; Send POP on WhatsApp
                          </motion.a>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
