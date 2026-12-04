import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Smartphone,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  AMAHLE_BANKING,
  buildWhatsAppUrl,
  DEFAULT_PICKUP_POINTS,
  DepositStatus,
  formatLilangeni,
  PaymentMethodType,
  Reservation,
  TourPackage,
} from '../data/tours';
import {TourMedia} from './TourArtwork';

export type ModalInitialTab = 'book' | 'itinerary';
type PaymentRail = 'epaynet' | 'manual';
type EpaynetChannel = 'card' | 'momo' | 'emali' | 'unayo';
type PayAmountOption = 'deposit' | 'full';

interface EpaynetInitiateState {
  reference: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  checkoutUrl?: string;
  instructions?: string;
  channel: EpaynetChannel;
  chargeAmount: number;
}

interface TourModalProps {
  tour: TourPackage | null;
  initialTab?: ModalInitialTab;
  onClose: () => void;
  onSaveReservation: (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'depositStatus'>,
    initialStatus?: DepositStatus,
  ) => Reservation;
  onMarkPaidByReference?: (paymentReference: string) => void;
}

export function TourModal({
  tour,
  initialTab = 'book',
  onClose,
  onSaveReservation,
  onMarkPaidByReference,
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

  // Payment rail & ePayNet checkout state
  const [paymentRail, setPaymentRail] = useState<PaymentRail>('epaynet');
  const [epaynetChannel, setEpaynetChannel] = useState<EpaynetChannel>('card');
  const [payAmountOption, setPayAmountOption] = useState<PayAmountOption>('deposit');
  const [payerPhone, setPayerPhone] = useState('');
  const [epaynetConfigured, setEpaynetConfigured] = useState<boolean | null>(null);
  const [epaynetLoading, setEpaynetLoading] = useState(false);
  const [epaynetError, setEpaynetError] = useState('');
  const [epaynetSetupNotice, setEpaynetSetupNotice] = useState(false);
  const [epaynetTx, setEpaynetTx] = useState<EpaynetInitiateState | null>(null);
  const [pollingStatus, setPollingStatus] = useState(false);

  useEffect(() => {
    if (!tour) return;
    setActiveTab(tour.isSoldOut ? 'itinerary' : initialTab);
    setStep(1);
    setGuests(1);
    setStepError('');
    setSavedRecord(null);
    setPaymentRail('epaynet');
    setEpaynetChannel('card');
    setPayAmountOption('deposit');
    setEpaynetError('');
    setEpaynetSetupNotice(false);
    setEpaynetTx(null);
    setPickupPoint(tour.pickupPoints?.[0] || DEFAULT_PICKUP_POINTS[0]);

    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.epaynetConfigured === 'boolean') {
          setEpaynetConfigured(data.epaynetConfigured);
        }
      })
      .catch(() => {
        setEpaynetConfigured(false);
      });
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
  const epaynetChargeAmount = payAmountOption === 'full' ? totalCost : depositDue;

  // Poll ePayNet payment status while pending
  useEffect(() => {
    if (!epaynetTx || epaynetTx.status !== 'pending') return;

    let cancelled = false;
    const pollOnce = async () => {
      try {
        setPollingStatus(true);
        const res = await fetch(
          `/api/payments/epaynet/status/${encodeURIComponent(epaynetTx.reference)}`,
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {status?: EpaynetInitiateState['status']};
        if (!data.status || cancelled) return;

        if (data.status === 'paid') {
          setEpaynetTx((prev) => (prev ? {...prev, status: 'paid'} : prev));
          onMarkPaidByReference?.(epaynetTx.reference);
          setSavedRecord((prev) => (prev ? {...prev, depositStatus: 'Paid'} : prev));
          setStep(3);
        } else if (data.status === 'failed' || data.status === 'expired') {
          setEpaynetTx((prev) => (prev ? {...prev, status: data.status!} : prev));
          setEpaynetError(
            'The payment was declined or expired. Please try again or use MoMo Code 304824.',
          );
        }
      } catch {
        // Ignore transient poll errors
      } finally {
        if (!cancelled) setPollingStatus(false);
      }
    };

    const intervalId = window.setInterval(pollOnce, 3500);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [epaynetTx, onMarkPaidByReference]);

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
    if (!payerPhone.trim()) {
      setPayerPhone(whatsappPhone.trim());
    }
    setStep(2);
  };

  const mapChannelToPaymentMethod = (channel: EpaynetChannel): PaymentMethodType => {
    if (channel === 'card') return 'ePayNet Card';
    if (channel === 'momo') return 'ePayNet MoMo';
    return 'ePayNet Wallet';
  };

  const handleStartEpaynetPayment = async () => {
    if (!tour) return;
    if (epaynetChannel !== 'card' && payerPhone.replace(/\D/g, '').length < 8) {
      setEpaynetError('Please enter a valid mobile number for wallet payment.');
      return;
    }

    setEpaynetError('');
    setEpaynetSetupNotice(false);
    setEpaynetLoading(true);

    try {
      const res = await fetch('/api/payments/epaynet/initiate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          tourId: tour.id,
          tourTitle: tour.title,
          guestName: guestName.trim(),
          whatsappPhone: whatsappPhone.trim(),
          payerPhone: payerPhone.trim() || whatsappPhone.trim(),
          guests,
          pickupPoint,
          pricePerPerson: tour.pricePerPerson,
          depositPerPerson: tour.depositPerPerson,
          paymentOption: payAmountOption,
          channel: epaynetChannel,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        setupRequired?: boolean;
        error?: string;
        reference?: string;
        status?: EpaynetInitiateState['status'];
        checkoutUrl?: string;
        instructions?: string;
        chargeAmount?: number;
      };

      if (res.status === 503 && data.setupRequired) {
        setEpaynetSetupNotice(true);
        setEpaynetConfigured(false);
        return;
      }

      if (!res.ok || !data.reference) {
        setEpaynetError(
          data.error || 'Could not initiate ePayNet checkout. Try manual MoMo Code 304824.',
        );
        return;
      }

      const safeCheckoutUrl =
        typeof data.checkoutUrl === 'string' && data.checkoutUrl.startsWith('https://')
          ? data.checkoutUrl
          : undefined;

      const initialStatus: DepositStatus = data.status === 'paid' ? 'Paid' : 'Awaiting POP';
      const created = onSaveReservation(
        {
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
          balanceDue: payAmountOption === 'full' ? 0 : balanceDue,
          paymentMethod: mapChannelToPaymentMethod(epaynetChannel),
          paymentReference: data.reference,
        },
        initialStatus,
      );
      setSavedRecord(created);

      setEpaynetTx({
        reference: data.reference,
        status: data.status || 'pending',
        checkoutUrl: safeCheckoutUrl,
        instructions: data.instructions,
        channel: epaynetChannel,
        chargeAmount: data.chargeAmount || epaynetChargeAmount,
      });

      if (data.status === 'paid') {
        setStep(3);
      }
    } catch {
      setEpaynetError(
        'Network error reaching the payment server. Please check your connection or use manual MoMo Code 304824.',
      );
    } finally {
      setEpaynetLoading(false);
    }
  };

  const handleManualCheckStatus = async () => {
    if (!epaynetTx) return;
    setPollingStatus(true);
    try {
      const res = await fetch(
        `/api/payments/epaynet/status/${encodeURIComponent(epaynetTx.reference)}`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as {status?: EpaynetInitiateState['status']};
      if (data.status === 'paid') {
        setEpaynetTx((prev) => (prev ? {...prev, status: 'paid'} : prev));
        onMarkPaidByReference?.(epaynetTx.reference);
        setSavedRecord((prev) => (prev ? {...prev, depositStatus: 'Paid'} : prev));
        setStep(3);
      } else if (data.status === 'failed' || data.status === 'expired') {
        setEpaynetTx((prev) => (prev ? {...prev, status: data.status!} : prev));
        setEpaynetError('Payment was not completed. Please retry or use manual MoMo Code 304824.');
      }
    } finally {
      setPollingStatus(false);
    }
  };

  const buildBookingMessage = (resId?: string) => {
    if (!tour) return '';
    const isPaidOnline = savedRecord?.depositStatus === 'Paid';
    return [
      `Hello Amahle Travel & Tours, ${isPaidOnline ? 'I have completed payment' : 'I am reserving seat(s)'} for "${tour.title}"${tour.dates ? ` (${tour.dates})` : ''}.`,
      resId ? `• Reference: ${resId}` : null,
      savedRecord?.paymentReference ? `• Gateway Ref: ${savedRecord.paymentReference}` : null,
      `• Guest Name: ${guestName.trim()}`,
      `• WhatsApp Phone: ${whatsappPhone.trim()}`,
      `• Number of Guests: ${guests}`,
      `• Pick-up Point: ${pickupPoint}`,
      `• Total Cost: ${formatLilangeni(totalCost)} (${formatLilangeni(tour.pricePerPerson)} pp)`,
      `• Non-Refundable Deposit: ${formatLilangeni(depositDue)}`,
      `• Remaining Balance: ${formatLilangeni(savedRecord?.balanceDue ?? balanceDue)}`,
      '',
      isPaidOnline
        ? 'Paid online via ePayNet. Please confirm my pickup details. Thank you!'
        : 'I am attaching my Proof of Payment (POP) screenshot below for registration. Thank you!',
    ]
      .filter((line) => line !== null)
      .join('\n');
  };

  const handleConfirmAndSave = () => {
    if (!tour) return;
    if (!savedRecord) {
      const created = onSaveReservation(
        {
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
          paymentMethod: 'Manual MoMo / EFT',
        },
        'Awaiting POP',
      );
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
                    <span className={step === 3 ? 'text-[#C86D3B]' : ''}>3. Confirm</span>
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

                    {/* STEP 2: ePayNet Instant Pay (Visa/Mastercard + MoMo) OR Manual MoMo / FNB EFT */}
                    {step === 2 && (
                      <div className="space-y-5">
                        <div className="rounded-xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                                Step 2: Choose Payment Method
                              </h4>
                              <p className="mt-1 text-sm text-[#1B3B2B]/70">
                                Pay your deposit of{' '}
                                <strong className="text-[#C86D3B] tabular-nums">
                                  {formatLilangeni(depositDue)}
                                </strong>{' '}
                                or full{' '}
                                <strong className="text-[#1B3B2B] tabular-nums">
                                  {formatLilangeni(totalCost)}
                                </strong>
                                .
                              </p>
                            </div>
                            <CreditCard className="hidden h-6 w-6 text-[#C86D3B] sm:block" />
                          </div>

                          {/* Payment Rail Toggle */}
                          <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-[#EDE7DD] p-1.5 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentRail('epaynet');
                                setEpaynetError('');
                              }}
                              className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg px-3.5 py-2 text-left transition-colors ${
                                paymentRail === 'epaynet'
                                  ? 'bg-[#1B3B2B] text-[#F8F5F0] shadow-xs'
                                  : 'text-[#1B3B2B]/80 hover:bg-white/60'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 text-xs font-semibold">
                                <CreditCard className="h-3.5 w-3.5 text-[#E5A271]" />
                                Instant Card &amp; MoMo (ePayNet)
                              </span>
                              <span
                                className={`text-[11px] ${
                                  paymentRail === 'epaynet'
                                    ? 'text-[#F8F5F0]/75'
                                    : 'text-[#1B3B2B]/60'
                                }`}
                              >
                                Visa, Mastercard, MoMo Push, eMali
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPaymentRail('manual')}
                              className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg px-3.5 py-2 text-left transition-colors ${
                                paymentRail === 'manual'
                                  ? 'bg-[#1B3B2B] text-[#F8F5F0] shadow-xs'
                                  : 'text-[#1B3B2B]/80 hover:bg-white/60'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 text-xs font-semibold">
                                <Copy className="h-3.5 w-3.5 text-[#E5A271]" />
                                Manual MoMo Code &amp; FNB EFT
                              </span>
                              <span
                                className={`text-[11px] ${
                                  paymentRail === 'manual'
                                    ? 'text-[#F8F5F0]/75'
                                    : 'text-[#1B3B2B]/60'
                                }`}
                              >
                                0% fee · Send POP via WhatsApp
                              </span>
                            </button>
                          </div>

                          {paymentRail === 'epaynet' ? (
                            <div className="mt-5 space-y-4">
                              {/* Amount Selector: Deposit vs Full */}
                              <div>
                                <p className="text-xs font-semibold text-[#1B3B2B]/80">
                                  Amount to Pay Now
                                </p>
                                <div className="mt-2 grid grid-cols-2 gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setPayAmountOption('deposit')}
                                    className={`min-h-[46px] rounded-xl border p-3 text-left transition-colors ${
                                      payAmountOption === 'deposit'
                                        ? 'border-[#C86D3B] bg-[#C86D3B]/10 text-[#1B3B2B]'
                                        : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B]/75'
                                    }`}
                                  >
                                    <span className="block text-[11px] font-semibold text-[#C86D3B]">
                                      Secure Seat Deposit
                                    </span>
                                    <span className="mt-0.5 block font-serif text-base font-semibold tabular-nums">
                                      {formatLilangeni(depositDue)}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setPayAmountOption('full')}
                                    className={`min-h-[46px] rounded-xl border p-3 text-left transition-colors ${
                                      payAmountOption === 'full'
                                        ? 'border-[#C86D3B] bg-[#C86D3B]/10 text-[#1B3B2B]'
                                        : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B]/75'
                                    }`}
                                  >
                                    <span className="block text-[11px] font-semibold text-[#1B3B2B]/70">
                                      Pay Full Balance
                                    </span>
                                    <span className="mt-0.5 block font-serif text-base font-semibold tabular-nums">
                                      {formatLilangeni(totalCost)}
                                    </span>
                                  </button>
                                </div>
                              </div>

                              {/* ePayNet Channel Selector */}
                              <div>
                                <p className="text-xs font-semibold text-[#1B3B2B]/80">
                                  Select ePayNet Channel
                                </p>
                                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                                  {(
                                    [
                                      {
                                        id: 'card',
                                        label: 'Visa / Mastercard',
                                        sub: '3D Secure card checkout',
                                        icon: CreditCard,
                                      },
                                      {
                                        id: 'momo',
                                        label: 'MTN MoMo Push',
                                        sub: 'Direct PIN prompt on phone',
                                        icon: Smartphone,
                                      },
                                      {
                                        id: 'emali',
                                        label: 'eMali Wallet',
                                        sub: 'Eswatini Mobile Money',
                                        icon: Wallet,
                                      },
                                    ] as const
                                  ).map((item) => {
                                    const Icon = item.icon;
                                    const active = epaynetChannel === item.id;
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                          setEpaynetChannel(item.id);
                                          setEpaynetError('');
                                        }}
                                        className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                                          active
                                            ? 'border-[#1B3B2B] bg-[#1B3B2B] text-[#F8F5F0]'
                                            : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B] hover:border-[#C86D3B]'
                                        }`}
                                      >
                                        <Icon
                                          className={`h-4 w-4 shrink-0 ${
                                            active ? 'text-[#E5A271]' : 'text-[#C86D3B]'
                                          }`}
                                        />
                                        <span className="min-w-0">
                                          <span className="block text-xs font-semibold">
                                            {item.label}
                                          </span>
                                          <span
                                            className={`block truncate text-[11px] ${
                                              active ? 'text-[#F8F5F0]/75' : 'text-[#1B3B2B]/60'
                                            }`}
                                          >
                                            {item.sub}
                                          </span>
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Mobile wallet phone prompt when MoMo / eMali selected */}
                              {epaynetChannel !== 'card' && (
                                <div>
                                  <label
                                    htmlFor="epaynet-wallet-phone"
                                    className="block text-xs font-semibold text-[#1B3B2B]/80"
                                  >
                                    {epaynetChannel === 'momo'
                                      ? 'MTN MoMo Number for Payment Prompt'
                                      : 'eMali Mobile Number'}
                                  </label>
                                  <div className="relative mt-1.5">
                                    <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                                    <input
                                      id="epaynet-wallet-phone"
                                      type="tel"
                                      value={payerPhone}
                                      onChange={(e) => {
                                        setPayerPhone(e.target.value);
                                        setEpaynetError('');
                                      }}
                                      placeholder="+268 7600 0000"
                                      className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base text-[#1B3B2B] tabular-nums focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                                    />
                                  </div>
                                </div>
                              )}

                              {/* Active Pending Gateway Checkout Card */}
                              {epaynetTx && epaynetTx.status === 'pending' && (
                                <div className="rounded-xl border border-[#C86D3B]/35 bg-[#F8F5F0] p-4">
                                  <div className="flex items-start gap-3">
                                    <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#C86D3B]" />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-sm font-semibold text-[#1B3B2B]">
                                        Payment Pending · Ref{' '}
                                        <span className="tabular-nums">{epaynetTx.reference}</span>
                                      </p>
                                      <p className="mt-1 text-xs leading-relaxed text-[#1B3B2B]/75">
                                        {epaynetTx.instructions ||
                                          (epaynetTx.checkoutUrl
                                            ? 'Complete your Visa/Mastercard payment on the secure ePayNet page below. This window checks confirmation automatically.'
                                            : 'Approve the MoMo / wallet prompt sent to your phone. Status updates automatically once confirmed.')}
                                      </p>
                                      <div className="mt-3 flex flex-wrap gap-2">
                                        {epaynetTx.checkoutUrl && (
                                          <a
                                            href={epaynetTx.checkoutUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#C86D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#AE5A2B]"
                                          >
                                            Open ePayNet Card Checkout
                                            <ExternalLink className="h-3.5 w-3.5" />
                                          </a>
                                        )}
                                        <button
                                          type="button"
                                          disabled={pollingStatus}
                                          onClick={handleManualCheckStatus}
                                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD]"
                                        >
                                          {pollingStatus ? 'Checking…' : 'Check Payment Status'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Setup Required Notice when Merchant Secrets not yet configured */}
                              {(epaynetSetupNotice || epaynetConfigured === false) && !epaynetTx && (
                                <div className="rounded-xl border border-[#C86D3B]/35 bg-[#C86D3B]/10 p-4 text-xs leading-relaxed text-[#1B3B2B]">
                                  <p className="flex items-start gap-2 font-semibold text-[#9A491E]">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>
                                      ePayNet Gateway Ready for Merchant Keys
                                    </span>
                                  </p>
                                  <p className="mt-1.5 text-[#1B3B2B]/80">
                                    To accept live Visa/Mastercard and instant MoMo Push payments,
                                    add your <strong>EPAYNET_MERCHANT_ID</strong> and{' '}
                                    <strong>EPAYNET_API_KEY</strong> from{' '}
                                    <span className="font-medium">epaynetsz.com</span> into your
                                    server Secrets. In the meantime, you can pay right away with
                                    zero fees using our Manual MoMo Code or FNB EFT.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setPaymentRail('manual')}
                                    className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1B3B2B] px-3.5 py-2 text-xs font-semibold text-[#F8F5F0] hover:bg-[#132A1E]"
                                  >
                                    Switch to Fee-Free MoMo Code 304824 / FNB EFT
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}

                              {epaynetError && (
                                <p
                                  role="alert"
                                  className="rounded-lg border border-[#C86D3B]/35 bg-[#C86D3B]/10 px-4 py-2.5 text-xs font-medium text-[#9A491E]"
                                >
                                  {epaynetError}
                                </p>
                              )}

                              <div className="rounded-lg border border-[#1B3B2B]/12 bg-[#1B3B2B]/5 p-3 text-xs text-[#1B3B2B]/80">
                                <p className="flex items-start gap-2">
                                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B2B]" />
                                  <span>
                                    Processed via ePayNet Eswatini (SZL). Cards use 3D Secure and
                                    keys stay encrypted on our server.
                                  </span>
                                </p>
                              </div>

                              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                                <button
                                  type="button"
                                  onClick={() => setStep(1)}
                                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD] sm:w-auto"
                                >
                                  <ArrowLeft className="h-4 w-4" />
                                  Back
                                </button>
                                {!epaynetTx && (
                                  <motion.button
                                    type="button"
                                    disabled={epaynetLoading}
                                    whileHover={epaynetLoading ? undefined : {scale: 1.02}}
                                    whileTap={epaynetLoading ? undefined : {scale: 0.97}}
                                    onClick={handleStartEpaynetPayment}
                                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] disabled:opacity-60 sm:w-auto"
                                  >
                                    {epaynetLoading ? (
                                      <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Connecting to ePayNet…
                                      </>
                                    ) : (
                                      <>
                                        Pay {formatLilangeni(epaynetChargeAmount)} via ePayNet
                                        <ArrowRight className="h-4 w-4" />
                                      </>
                                    )}
                                  </motion.button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <>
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
                                      Branch Code: <strong>{AMAHLE_BANKING.branchCode}</strong> ·
                                      Swift: <strong>{AMAHLE_BANKING.swiftCode}</strong>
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
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STEP 3: Confirm & Send POP (or Confirmed via ePayNet) */}
                    {step === 3 && (
                      <div className="rounded-xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-6">
                        {savedRecord?.depositStatus === 'Paid' ? (
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#1B3B2B]" />
                            <div>
                              <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                                Payment Verified &amp; Seat Confirmed!
                              </h4>
                              <p className="mt-1 text-sm text-[#1B3B2B]/75">
                                Your ePayNet payment (Ref{' '}
                                <strong className="tabular-nums">
                                  {savedRecord.paymentReference}
                                </strong>
                                ) has been verified and your booking is logged with our Mbabane team.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <h4 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                              Step 3: Confirm Reservation &amp; Send Proof of Payment
                            </h4>
                            <p className="mt-1 text-sm text-[#1B3B2B]/75">
                              Clicking below logs your seat reservation with our Mbabane team and
                              opens WhatsApp so you can attach your Proof of Payment screenshot.
                            </p>
                          </>
                        )}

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
                              {formatLilangeni(depositDue)} (Balance{' '}
                              {formatLilangeni(savedRecord?.balanceDue ?? balanceDue)})
                            </span>
                          </div>
                        </div>

                        {savedRecord && savedRecord.depositStatus !== 'Paid' && (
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
                            Back to Payment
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
                            {savedRecord?.depositStatus === 'Paid'
                              ? 'Send Confirmed Booking to WhatsApp'
                              : 'Confirm & Send POP on WhatsApp'}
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
