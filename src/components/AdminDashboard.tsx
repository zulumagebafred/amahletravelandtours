import {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  Download,
  Edit3,
  Filter,
  ImagePlus,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AMAHLE_BANKING,
  buildWhatsAppUrl,
  DEFAULT_PICKUP_POINTS,
  DepositStatus,
  DurationFilter,
  FilterDestination,
  formatLilangeni,
  Reservation,
  TourPackage,
} from '../data/tours';
import {getResponsiveImageSources} from '../utils/imageOpt';

type AdminTab = 'tours' | 'reservations' | 'social';
type TourStatusFilter = 'all' | 'special' | 'available' | 'sold-out';
type TourSort = 'default' | 'price-asc' | 'price-desc';
type PromoFormat = 'facebook' | 'whatsapp' | 'instagram';

interface AdminDashboardProps {
  tours: TourPackage[];
  reservations: Reservation[];
  onBackToSite: () => void;
  onAddTour: (tour: TourPackage) => void;
  onUpdateTour: (tour: TourPackage) => void;
  onDuplicateTour: (tourId: string) => TourPackage | null;
  onToggleSoldOut: (tourId: string) => void;
  onToggleSpecialEvent: (tourId: string) => void;
  onDeleteTour: (tourId: string) => void;
  onAddReservation: (
    payload: Omit<Reservation, 'id' | 'createdAt' | 'depositStatus'>,
    initialStatus?: DepositStatus,
  ) => Reservation;
  onVerifyPop: (reservationId: string) => void;
  onDeleteReservation: (reservationId: string) => void;
  onResetDemo: () => void;
}

const IMAGE_PRESETS = [
  {label: 'Mozambique Coast', value: '/src/assets/images/tour_maputo_coast_1796233819997.jpg'},
  {
    label: 'Eswatini Highlands',
    value: '/src/assets/images/hero_eswatini_highlands_1796233818590.jpg',
  },
  {
    label: 'Eswatini Craft & Culture',
    value: '/src/assets/images/tour_eswatini_highlights_1796233820148.jpg',
  },
  {label: 'Malolotja Hiking', value: '/src/assets/images/tour_malolotja_hiking_1796233818712.jpg'},
  {label: 'Kruger Safari', value: '/src/assets/images/tour_kruger_safari_1796233820193.jpg'},
  {label: 'Namibia Dunes', value: '/src/assets/images/tour_namibia_dunes_1796233820658.jpg'},
];

const QUICK_PICKUP_PRESETS = [
  'Mbabane: Nandos behind Hilton (9:00 AM)',
  'Manzini: The George Hotel (10:00 AM)',
  'Ezulwini Valley Hotel Pickup (8:30 AM)',
  'KMIII Airport (Sikhuphe)',
];

const QUICK_ACTIVITY_PRESETS = [
  'Transport',
  'Tour Guide',
  'Photoshoot',
  'Swimming',
  'Game Drive',
  'Lunch Included',
  'Border Assistance',
];

export function AdminDashboard({
  tours,
  reservations,
  onBackToSite,
  onAddTour,
  onUpdateTour,
  onDuplicateTour,
  onToggleSoldOut,
  onToggleSpecialEvent,
  onDeleteTour,
  onAddReservation,
  onVerifyPop,
  onDeleteReservation,
  onResetDemo,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('tours');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Tab 1: Tour search, filter & editor drawer
  const [tourQuery, setTourQuery] = useState('');
  const [tourStatusFilter, setTourStatusFilter] = useState<TourStatusFilter>('all');
  const [tourSort, setTourSort] = useState<TourSort>('default');
  const [editorOpen, setEditorOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState<Exclude<FilterDestination, 'All'> | 'Namibia'>(
    'Mozambique',
  );
  const [durationCategory, setDurationCategory] =
    useState<Exclude<DurationFilter, 'All'>>('Multi-Day');
  const [dates, setDates] = useState('');
  const [price, setPrice] = useState('750');
  const [deposit, setDeposit] = useState('200');
  const [pickupText, setPickupText] = useState(
    'Mbabane: Nandos behind Hilton (9:00 AM)\nManzini: The George Hotel (10:00 AM)',
  );
  const [activitiesText, setActivitiesText] = useState('Transport, Tour Guide, Photoshoot');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].value);
  const [isSpecialEvent, setIsSpecialEvent] = useState(false);
  const [imageError, setImageError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Tab 2: Reservations search, filters & manual walk-in booking
  const [resQuery, setResQuery] = useState('');
  const [resStatusFilter, setResStatusFilter] = useState<'all' | DepositStatus>('all');
  const [resPickupFilter, setResPickupFilter] = useState<'all' | 'Mbabane' | 'Manzini' | 'other'>(
    'all',
  );
  const [resTourFilter, setResTourFilter] = useState<string>('all');
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInTourId, setWalkInTourId] = useState<string>(tours[0]?.id || '');
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('+268 ');
  const [walkInGuests, setWalkInGuests] = useState(1);
  const [walkInPickup, setWalkInPickup] = useState(DEFAULT_PICKUP_POINTS[0]);
  const [walkInPaid, setWalkInPaid] = useState<DepositStatus>('Paid');

  // Tab 3: Social Post Generator state
  const [selectedPromoTourId, setSelectedPromoTourId] = useState<string>(tours[0]?.id || '');
  const [promoFormat, setPromoFormat] = useState<PromoFormat>('facebook');
  const [promoHook, setPromoHook] = useState('LIMITED SEATS AVAILABLE — RESERVE TODAY!');
  const [includeBanking, setIncludeBanking] = useState(true);
  const [captionCopied, setCaptionCopied] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDestination('Mozambique');
    setDurationCategory('Multi-Day');
    setDates('');
    setPrice('750');
    setDeposit('200');
    setPickupText(
      'Mbabane: Nandos behind Hilton (9:00 AM)\nManzini: The George Hotel (10:00 AM)',
    );
    setActivitiesText('Transport, Tour Guide, Photoshoot');
    setImageUrl(IMAGE_PRESETS[0].value);
    setImageError('');
    setIsSpecialEvent(false);
  };

  const handleLoadForEdit = (tour: TourPackage) => {
    setEditingId(tour.id);
    setTitle(tour.title);
    setDestination(tour.destination);
    setDurationCategory(tour.durationCategory);
    setDates(tour.dates || '');
    setPrice(String(tour.pricePerPerson));
    setDeposit(String(tour.depositPerPerson));
    setPickupText(tour.pickupPoints.join('\n'));
    setActivitiesText(tour.included.join(', '));
    setImageUrl(tour.image || '');
    setImageError('');
    setIsSpecialEvent(Boolean(tour.isSpecialEvent));
    setEditorOpen(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleImageFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setImageError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const webpData = canvas.toDataURL('image/webp', 0.78);
          const compressed = webpData.startsWith('data:image/webp')
            ? webpData
            : canvas.toDataURL('image/jpeg', 0.78);
          setImageUrl(compressed);
          showToast('Cover picture optimized and ready!');
        } else {
          setImageUrl(result);
        }
      };
      img.onerror = () => setImageError('Could not read the selected image.');
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const appendPickupChip = (preset: string) => {
    const lines = pickupText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.includes(preset)) {
      setPickupText([...lines, preset].join('\n'));
    }
  };

  const appendActivityChip = (preset: string) => {
    const items = activitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!items.includes(preset)) {
      setActivitiesText([...items, preset].join(', '));
    }
  };

  const handleSaveTour = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const numericPrice = Math.max(0, Number(price) || 0);
    const numericDeposit = Math.max(0, Number(deposit) || 0);
    const pickups = pickupText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const activities = activitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = editingId ? tours.find((t) => t.id === editingId) : undefined;
    const trimmedImage = imageUrl.trim();

    const payload: TourPackage = {
      id: existing ? existing.id : `tour-${Date.now()}`,
      title: title.trim(),
      destination,
      durationCategory,
      durationLabel: dates.trim() ? dates.trim() : durationCategory,
      dates: dates.trim() || undefined,
      pricePerPerson: numericPrice,
      depositPerPerson: numericDeposit,
      depositNote: `${formatLilangeni(numericDeposit)} (Non-Refundable) to secure a seat`,
      metadataLine: `${dates.trim() || durationCategory} · ${destination} · ${
        isSpecialEvent ? 'Special Event' : 'Guided Tour'
      }`,
      summary:
        activities.length > 0
          ? `Includes ${activities.slice(0, 4).join(', ')}${activities.length > 4 ? ', and more.' : '.'}`
          : existing?.summary || 'Curated tour departing from Mbabane and Manzini.',
      departure: pickups[0] || 'Mbabane & Manzini Pickup',
      pickupPoints: pickups.length > 0 ? pickups : ['Mbabane: Nandos behind Hilton (9:00 AM)'],
      image: trimmedImage || undefined,
      artworkVariant: trimmedImage ? undefined : existing?.artworkVariant,
      highlights:
        activities.length > 0
          ? activities
          : existing?.highlights || ['Guided transport & curated regional stops'],
      itinerarySteps: existing?.itinerarySteps || [
        {
          phase: 'Departure & Pick-up',
          detail: pickups.join(' · ') || 'Mbabane & Manzini pickup.',
        },
        {
          phase: 'Tour Experience',
          detail: activities.join(', ') || 'Full guided sightseeing and group activities.',
        },
        {
          phase: 'Return Transfer',
          detail: 'Safe return drop-off at designated Eswatini pick-up points.',
        },
      ],
      included:
        activities.length > 0
          ? activities
          : existing?.included || ['Return transport', 'Tour Guide'],
      recommendedFor:
        existing?.recommendedFor ||
        'Groups, couples, and travellers departing from Mbabane and Manzini.',
      isSpecialEvent,
      specialBadgeLabel: isSpecialEvent ? 'Featured Special Event' : undefined,
      isSoldOut: existing?.isSoldOut || false,
    };

    if (existing) {
      onUpdateTour(payload);
      showToast(`Updated "${payload.title}" on the live website.`);
    } else {
      onAddTour(payload);
      showToast(`Published "${payload.title}" to the live storefront!`);
    }
    resetForm();
    setEditorOpen(false);
  };

  // Filtered & sorted tours for Tab 1
  const filteredAdminTours = useMemo(() => {
    const q = tourQuery.trim().toLowerCase();
    const list = tours.filter((t) => {
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.included.some((i) => i.toLowerCase().includes(q));
      const matchesStatus =
        tourStatusFilter === 'all' ||
        (tourStatusFilter === 'special' && Boolean(t.isSpecialEvent)) ||
        (tourStatusFilter === 'available' && !t.isSoldOut) ||
        (tourStatusFilter === 'sold-out' && Boolean(t.isSoldOut));
      return matchesQuery && matchesStatus;
    });

    if (tourSort === 'price-asc') {
      return [...list].sort((a, b) => a.pricePerPerson - b.pricePerPerson);
    }
    if (tourSort === 'price-desc') {
      return [...list].sort((a, b) => b.pricePerPerson - a.pricePerPerson);
    }
    return list;
  }, [tours, tourQuery, tourStatusFilter, tourSort]);

  // Global KPI metrics
  const globalMetrics = useMemo(() => {
    return reservations.reduce(
      (acc, r) => {
        acc.totalSeats += r.guests;
        if (r.depositStatus === 'Paid') {
          acc.depositsVerified += r.depositDue;
        } else {
          acc.pendingCount += 1;
        }
        acc.totalBalanceDue += r.balanceDue;
        if (r.pickupPoint.toLowerCase().includes('mbabane')) {
          acc.mbabaneSeats += r.guests;
        } else if (r.pickupPoint.toLowerCase().includes('manzini')) {
          acc.manziniSeats += r.guests;
        } else {
          acc.otherSeats += r.guests;
        }
        return acc;
      },
      {
        totalSeats: 0,
        depositsVerified: 0,
        totalBalanceDue: 0,
        pendingCount: 0,
        mbabaneSeats: 0,
        manziniSeats: 0,
        otherSeats: 0,
      },
    );
  }, [reservations]);

  // Filtered reservations for Tab 2
  const filteredReservations = useMemo(() => {
    const q = resQuery.trim().toLowerCase();
    return reservations.filter((r) => {
      const matchesQuery =
        !q ||
        r.guestName.toLowerCase().includes(q) ||
        r.whatsappPhone.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.tourTitle.toLowerCase().includes(q) ||
        r.pickupPoint.toLowerCase().includes(q);
      const matchesStatus = resStatusFilter === 'all' || r.depositStatus === resStatusFilter;
      const matchesTour = resTourFilter === 'all' || r.tourId === resTourFilter;
      const lowerPickup = r.pickupPoint.toLowerCase();
      const matchesPickup =
        resPickupFilter === 'all' ||
        (resPickupFilter === 'Mbabane' && lowerPickup.includes('mbabane')) ||
        (resPickupFilter === 'Manzini' && lowerPickup.includes('manzini')) ||
        (resPickupFilter === 'other' &&
          !lowerPickup.includes('mbabane') &&
          !lowerPickup.includes('manzini'));
      return matchesQuery && matchesStatus && matchesTour && matchesPickup;
    });
  }, [reservations, resQuery, resStatusFilter, resPickupFilter, resTourFilter]);

  const handleAddWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTour = tours.find((t) => t.id === walkInTourId) || tours[0];
    if (!targetTour || !walkInName.trim()) return;
    const totalCost = targetTour.pricePerPerson * walkInGuests;
    const depositDue = targetTour.depositPerPerson * walkInGuests;
    const balanceDue = Math.max(0, totalCost - depositDue);

    const created = onAddReservation(
      {
        tourId: targetTour.id,
        tourTitle: targetTour.title,
        guestName: walkInName.trim(),
        whatsappPhone: walkInPhone.trim() || '+268',
        guests: walkInGuests,
        pickupPoint: walkInPickup,
        pricePerPerson: targetTour.pricePerPerson,
        depositPerPerson: targetTour.depositPerPerson,
        totalCost,
        depositDue,
        balanceDue,
      },
      walkInPaid,
    );
    showToast(`Added ${created.guestName} (${created.guests} seats) to manifest!`);
    setWalkInName('');
    setWalkInPhone('+268 ');
    setWalkInGuests(1);
    setWalkInOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'Reservation ID',
      'Tour Title',
      'Guest Name',
      'WhatsApp Phone',
      'Pick-up Point',
      'Seats',
      'Total Cost (E)',
      'Deposit Due (E)',
      'Deposit Status',
      'Balance Due (E)',
    ];
    const rows = filteredReservations.map((r) => [
      r.id,
      r.tourTitle,
      r.guestName,
      r.whatsappPhone,
      r.pickupPoint,
      String(r.guests),
      r.totalCost.toFixed(2),
      r.depositDue.toFixed(2),
      r.depositStatus === 'Paid' ? `Paid E${r.depositDue.toFixed(0)}` : 'Awaiting POP',
      r.balanceDue.toFixed(2),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'amahle-passenger-manifest.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredReservations.length} passenger records to CSV!`);
  };

  // Tab 3 Social Media Caption Generator
  const promoTour = tours.find((t) => t.id === selectedPromoTourId) || tours[0];
  const promoCaption = useMemo(() => {
    if (!promoTour) return '';
    const bankingLines = includeBanking
      ? [
          '',
          'PAYMENT DETAILS (All platforms reflect as Amahle Travel & Tours):',
          `♤ MTN MoMo Pay Retail Code: ${AMAHLE_BANKING.momoCode}`,
          `♤ FNB Eswatini Account: ${AMAHLE_BANKING.fnbAccount}`,
          `♤ Branch Code: ${AMAHLE_BANKING.branchCode} | Swift Code: ${AMAHLE_BANKING.swiftCode}`,
        ]
      : [];

    if (promoFormat === 'whatsapp') {
      return [
        `*${promoTour.title}*`,
        promoHook ? `_${promoHook}_` : '',
        `${promoTour.dates ? `📅 ${promoTour.dates}` : `📅 ${promoTour.durationLabel}`} | 💰 *${formatLilangeni(promoTour.pricePerPerson)} pp* (Deposit ${formatLilangeni(promoTour.depositPerPerson)})`,
        '',
        '*Includes:*',
        ...promoTour.included.map((i) => `♤ ${i}`),
        '',
        '*Pick-ups:*',
        ...promoTour.pickupPoints.map((pt) => `♤ ${pt}`),
        ...bankingLines,
        '',
        'Send POP via WhatsApp to +268 7835 4151 to lock your seat! T&Cs apply.',
      ]
        .filter((l) => l !== '')
        .join('\n');
    }

    if (promoFormat === 'instagram') {
      return [
        `🌍 ${promoTour.title}`,
        promoHook,
        '',
        `${promoTour.dates || promoTour.durationLabel} · ${formatLilangeni(promoTour.pricePerPerson)} pp · Secure your seat with ${formatLilangeni(promoTour.depositPerPerson)} deposit`,
        '',
        ...promoTour.included.slice(0, 6).map((item) => `♤ ${item}`),
        '',
        `Departing: ${promoTour.pickupPoints.join(' & ')}`,
        includeBanking
          ? `MoMo Code: ${AMAHLE_BANKING.momoCode} · FNB: ${AMAHLE_BANKING.fnbAccount}`
          : '',
        'DM or WhatsApp +268 7835 4151 to reserve · #AmahleTravel #EswatiniTours #SouthernAfrica',
      ]
        .filter((l) => l !== '')
        .join('\n');
    }

    return [
      `✨ ${promoTour.title.toUpperCase()} ✨`,
      promoHook,
      promoTour.dates ? `📅 Dates: ${promoTour.dates}` : `📅 Duration: ${promoTour.durationLabel}`,
      `💰 Price: ${formatLilangeni(promoTour.pricePerPerson)} pp`,
      `🔒 Deposit: ${formatLilangeni(promoTour.depositPerPerson)} (Non-Refundable to secure your seat)`,
      '',
      'WHAT THE TOUR COVERS:',
      ...promoTour.included.map((item) => `♤ ${item}`),
      '',
      'PICK-UP POINTS & DEPARTURE TIMES:',
      ...promoTour.pickupPoints.map((pt) => `♤ ${pt}`),
      ...bankingLines,
      '',
      '📲 Send your Proof of Payment (POP) via WhatsApp to +268 7835 4151 for registration.',
      'Office: 1 Betfusile St, Mbabane | Mon–Fri 8:00 AM – 5:00 PM | Terms & Conditions apply.',
    ]
      .filter((l) => l !== undefined)
      .join('\n');
  }, [promoTour, promoFormat, promoHook, includeBanking]);

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(promoCaption);
    } catch {
      // ignore clipboard errors
    }
    setCaptionCopied(true);
    showToast('Promo caption copied to clipboard!');
    window.setTimeout(() => setCaptionCopied(false), 2200);
  };

  return (
    <motion.div
      initial={{opacity: 0, y: 16}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: -16}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      className="min-h-screen bg-[#F8F5F0] pb-16 text-[#1B3B2B]"
    >
      {/* Top Staff Header */}
      <header className="sticky top-0 z-40 border-b border-[#1B3B2B]/12 bg-[#1B3B2B] text-[#F8F5F0]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate font-serif text-base font-semibold whitespace-nowrap sm:text-xl">
              Amahle Operations Hub
            </span>
            <span className="hidden text-xs whitespace-nowrap text-[#E5A271] md:inline">
              · 1 Betfusile St, Mbabane
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                showToast('Demo tours and sample reservations restored.');
              }}
              aria-label="Restore default demo data"
              title="Restore default tours & sample bookings"
              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-lg border border-[#F8F5F0]/20 text-xs font-medium text-[#F8F5F0]/85 transition-colors hover:bg-[#132A1E] hover:text-white sm:w-auto sm:px-3"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>

            <motion.button
              type="button"
              whileHover={{x: -2}}
              whileTap={{scale: 0.96}}
              onClick={onBackToSite}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#C86D3B] px-3 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#AE5A2B] sm:gap-2 sm:px-4"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Public Site</span>
              <span className="hidden sm:inline">View Public Site</span>
            </motion.button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
        {/* Global KPI Overview Strip (2x2 compact grid on mobile, 4-col on desktop) */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <motion.div
            whileHover={{y: -2}}
            className="rounded-xl border border-[#1B3B2B]/12 bg-white p-3.5 sm:p-4"
          >
            <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
              Live Tours &amp; Events
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
              <p className="font-serif text-xl font-semibold text-[#1B3B2B] tabular-nums sm:text-2xl">
                {tours.length}
              </p>
              <span className="text-[11px] font-medium text-[#C86D3B] tabular-nums sm:text-xs">
                {tours.filter((t) => t.isSoldOut).length} Sold Out
              </span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{y: -2}}
            className="rounded-xl border border-[#1B3B2B]/12 bg-white p-3.5 sm:p-4"
          >
            <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
              Total Seats Reserved
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
              <p className="font-serif text-xl font-semibold text-[#1B3B2B] tabular-nums sm:text-2xl">
                {globalMetrics.totalSeats}
              </p>
              <span className="text-[11px] text-[#1B3B2B]/65 tabular-nums sm:text-xs">
                Mba {globalMetrics.mbabaneSeats} · Mzn {globalMetrics.manziniSeats}
              </span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{y: -2}}
            className="rounded-xl border border-[#1B3B2B]/12 bg-white p-3.5 sm:p-4"
          >
            <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
              Verified Deposits
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
              <p className="font-serif text-xl font-semibold text-[#1B3B2B] tabular-nums sm:text-2xl">
                {formatLilangeni(globalMetrics.depositsVerified)}
              </p>
              <span className="text-[11px] font-medium text-[#1B3B2B]/70 tabular-nums sm:text-xs">
                {reservations.filter((r) => r.depositStatus === 'Paid').length} Verified
              </span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{y: -2}}
            className="rounded-xl border border-[#1B3B2B]/12 bg-white p-3.5 sm:p-4"
          >
            <p className="text-[11px] font-medium text-[#1B3B2B]/65 sm:text-xs">
              Pending Balance Due
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
              <p className="font-serif text-xl font-semibold text-[#C86D3B] tabular-nums sm:text-2xl">
                {formatLilangeni(globalMetrics.totalBalanceDue)}
              </p>
              <span className="text-[11px] font-semibold text-[#C86D3B] tabular-nums sm:text-xs">
                {globalMetrics.pendingCount} Awaiting POP
              </span>
            </div>
          </motion.div>
        </div>

        {/* 3-Tab Switcher (3 equal touch tabs on mobile, auto-width bar on sm+) */}
        <div className="mt-5 grid grid-cols-3 gap-1.5 border-b border-[#1B3B2B]/12 pb-4 sm:mt-7 sm:flex sm:flex-wrap sm:gap-2">
          {[
            {
              id: 'tours',
              shortLabel: 'Tours',
              label: 'Manage Tours & Events',
              count: tours.length,
              icon: Tag,
            },
            {
              id: 'reservations',
              shortLabel: 'Bookings',
              label: 'Seat Reservations & Deposit Tracker',
              count: reservations.length,
              icon: Users,
            },
            {
              id: 'social',
              shortLabel: 'Social',
              label: 'Social Media Post Generator',
              icon: Share2,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`relative inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:justify-start sm:gap-2 sm:px-4 sm:text-sm ${
                  active
                    ? 'text-[#F8F5F0]'
                    : 'bg-white text-[#1B3B2B]/80 hover:bg-[#EDE7DD] hover:text-[#1B3B2B]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="adminTabPill"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-lg bg-[#1B3B2B]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="relative z-10 sm:hidden">{tab.shortLabel}</span>
                <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`relative z-10 rounded px-1.5 py-0.5 text-[10px] tabular-nums sm:text-[11px] ${
                      active ? 'bg-[#C86D3B] text-white' : 'bg-[#EDE7DD] text-[#1B3B2B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* TAB 1: MANAGE TOURS & EVENTS */}
          {activeTab === 'tours' && (
            <motion.div
              key="admin-tab-tours"
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -12}}
              transition={{duration: 0.25}}
              className="mt-6 space-y-6"
            >
              {/* Search, Filter & Add Tour Toolbar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-[#1B3B2B]/12 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                    <input
                      type="text"
                      value={tourQuery}
                      onChange={(e) => setTourQuery(e.target.value)}
                      placeholder="Search tours, destinations, activities..."
                      className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-9 pl-9 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                    />
                    {tourQuery && (
                      <button
                        type="button"
                        aria-label="Clear tour search"
                        onClick={() => setTourQuery('')}
                        className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#1B3B2B]/50 hover:text-[#1B3B2B]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        {id: 'all', label: 'All'},
                        {id: 'special', label: 'Special Events'},
                        {id: 'available', label: 'Open'},
                        {id: 'sold-out', label: 'Sold Out'},
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTourStatusFilter(f.id)}
                        className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          tourStatusFilter === f.id
                            ? 'bg-[#1B3B2B] text-white'
                            : 'bg-[#F8F5F0] text-[#1B3B2B]/75 hover:bg-[#EDE7DD]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Sort tours"
                    value={tourSort}
                    onChange={(e) => setTourSort(e.target.value as TourSort)}
                    className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base font-semibold text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:h-9 sm:w-auto sm:text-xs"
                  >
                    <option value="default">Sort: Featured Order</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>

                <motion.button
                  type="button"
                  whileHover={{scale: 1.02}}
                  whileTap={{scale: 0.97}}
                  onClick={() => {
                    if (editorOpen && editingId) {
                      resetForm();
                    } else {
                      resetForm();
                      setEditorOpen((prev) => !prev);
                    }
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#AE5A2B] sm:text-xs lg:w-auto"
                >
                  {editorOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {editorOpen ? 'Close Tour Builder' : 'Create New Tour / Event'}
                </motion.button>
              </div>

              {/* Expandable Tour Builder Form */}
              <AnimatePresence>
                {editorOpen && (
                  <motion.div
                    initial={{opacity: 0, height: 0}}
                    animate={{opacity: 1, height: 'auto'}}
                    exit={{opacity: 0, height: 0}}
                    transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
                    className="overflow-hidden"
                  >
                    <form
                      onSubmit={handleSaveTour}
                      className="rounded-2xl border border-[#C86D3B]/30 bg-white p-4 shadow-md sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-[#1B3B2B]/10 pb-4">
                        <div>
                          <h2 className="font-serif text-lg font-semibold text-[#1B3B2B] sm:text-xl">
                            {editingId ? 'Edit Tour / Event' : 'Create New Tour or Special Event'}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#1B3B2B]/65">
                            Tap quick-add chips below to populate pick-ups and activities fast.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            resetForm();
                            setEditorOpen(false);
                          }}
                          className="min-h-[36px] px-2 text-xs font-semibold text-[#C86D3B] hover:underline"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="mt-5 grid gap-5 lg:grid-cols-12">
                        <div className="space-y-4 lg:col-span-6">
                          <div>
                            <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                              Tour / Event Title *
                            </label>
                            <input
                              type="text"
                              required
                              value={title}
                              onChange={(e) => setTitle(e.target.value)}
                              placeholder="e.g. Ponta Do Ouro Easter Escape"
                              className="mt-1 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                                Destination
                              </label>
                              <select
                                value={destination}
                                onChange={(e) =>
                                  setDestination(
                                    e.target.value as
                                      | Exclude<FilterDestination, 'All'>
                                      | 'Namibia',
                                  )
                                }
                                className="mt-1 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                              >
                                <option value="Eswatini">Eswatini</option>
                                <option value="South Africa">South Africa</option>
                                <option value="Mozambique">Mozambique</option>
                                <option value="Namibia">Namibia</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                                Duration Category
                              </label>
                              <select
                                value={durationCategory}
                                onChange={(e) =>
                                  setDurationCategory(
                                    e.target.value as Exclude<DurationFilter, 'All'>,
                                  )
                                }
                                className="mt-1 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                              >
                                <option value="1 Day">1 Day</option>
                                <option value="Multi-Day">Multi-Day</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                                Price (E)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step="10"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                className="mt-1 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base tabular-nums focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                                Deposit (E)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step="10"
                                value={deposit}
                                onChange={(e) => setDeposit(e.target.value)}
                                className="mt-1 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base tabular-nums focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                              Dates / Schedule
                            </label>
                            <div className="relative mt-1">
                              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                              <input
                                type="text"
                                value={dates}
                                onChange={(e) => setDates(e.target.value)}
                                placeholder="e.g. 31 Dec 2026 – 1 Jan 2027"
                                className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                              />
                            </div>
                          </div>

                          {/* Cover Picture Manager: Upload, Paste URL, or Pick Preset */}
                          <div className="rounded-xl border border-[#1B3B2B]/15 bg-[#F8F5F0] p-3.5 sm:p-4">
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1B3B2B]">
                                <ImagePlus className="h-4 w-4 text-[#C86D3B]" />
                                Tour Cover Picture
                              </label>
                              {imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setImageUrl('');
                                    setImageError('');
                                  }}
                                  className="min-h-[32px] px-1 text-xs font-semibold text-[#9A491E] hover:underline"
                                >
                                  Clear Picture
                                </button>
                              )}
                            </div>

                            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                              <div className="h-36 w-full shrink-0 overflow-hidden rounded-lg border border-[#1B3B2B]/15 bg-[#EDE7DD] sm:h-24 sm:w-36">
                                {imageUrl ? (
                                  <img
                                    src={
                                      getResponsiveImageSources(imageUrl)?.webpSmallSrc || imageUrl
                                    }
                                    alt="Tour cover preview"
                                    referrerPolicy="no-referrer"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs font-medium text-[#1B3B2B]/55">
                                    No picture selected
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 space-y-2.5">
                                <label className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1B3B2B] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#C86D3B] sm:min-h-[40px] sm:w-auto">
                                  <Upload className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                                  <span>Upload Photo from Device</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      handleImageFileUpload(e.target.files?.[0]);
                                      e.target.value = '';
                                    }}
                                    className="sr-only"
                                  />
                                </label>

                                <div className="relative">
                                  <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#C86D3B]" />
                                  <input
                                    type="text"
                                    value={imageUrl}
                                    onChange={(e) => {
                                      setImageUrl(e.target.value);
                                      setImageError('');
                                    }}
                                    placeholder="Or paste an image URL (https://...)"
                                    aria-label="Cover image URL"
                                    className="h-10 w-full rounded-lg border border-[#1B3B2B]/20 bg-white pr-3 pl-8 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:h-9 sm:text-xs"
                                  />
                                </div>
                              </div>
                            </div>

                            {imageError && (
                              <p className="mt-2 text-xs font-medium text-[#9A491E]">
                                {imageError}
                              </p>
                            )}

                            <p className="mt-3 text-[11px] font-semibold text-[#1B3B2B]/65">
                              Or choose a Southern Africa gallery photo:
                            </p>
                            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                              {IMAGE_PRESETS.map((preset) => {
                                const selected = imageUrl === preset.value;
                                return (
                                  <button
                                    key={preset.value}
                                    type="button"
                                    onClick={() => {
                                      setImageUrl(preset.value);
                                      setImageError('');
                                    }}
                                    title={preset.label}
                                    className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                                      selected
                                        ? 'border-[#C86D3B] ring-2 ring-[#C86D3B]/30'
                                        : 'border-transparent hover:border-[#1B3B2B]/35'
                                    }`}
                                  >
                                    <img
                                      src={
                                        getResponsiveImageSources(preset.value)?.webpSmallSrc ||
                                        preset.value
                                      }
                                      alt={preset.label}
                                      referrerPolicy="no-referrer"
                                      loading="lazy"
                                      decoding="async"
                                      className="h-14 w-full object-cover sm:h-12"
                                    />
                                    <span className="block truncate bg-white px-1.5 py-1 text-[10px] font-semibold text-[#1B3B2B]">
                                      {preset.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4 lg:col-span-6">
                          <div>
                            <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                              Pick-up Points &amp; Times (one per line)
                            </label>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {QUICK_PICKUP_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => appendPickupChip(preset)}
                                  className="min-h-[36px] rounded-md border border-[#1B3B2B]/15 bg-[#F8F5F0] px-2.5 py-1.5 text-xs font-medium text-[#1B3B2B]/80 hover:border-[#C86D3B] hover:text-[#C86D3B]"
                                >
                                  + {preset.split('(')[0].trim()}
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              value={pickupText}
                              onChange={(e) => setPickupText(e.target.value)}
                              className="mt-2 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 py-2.5 text-base focus:border-[#C86D3B] focus:outline-none sm:text-xs"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#1B3B2B]/75">
                              Included Activities (comma-separated)
                            </label>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {QUICK_ACTIVITY_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => appendActivityChip(preset)}
                                  className="min-h-[36px] rounded-md border border-[#1B3B2B]/15 bg-[#F8F5F0] px-2.5 py-1.5 text-xs font-medium text-[#1B3B2B]/80 hover:border-[#C86D3B] hover:text-[#C86D3B]"
                                >
                                  + {preset}
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              value={activitiesText}
                              onChange={(e) => setActivitiesText(e.target.value)}
                              className="mt-2 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 py-2.5 text-base focus:border-[#C86D3B] focus:outline-none sm:text-xs"
                            />
                          </div>

                          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium">
                              <input
                                type="checkbox"
                                checked={isSpecialEvent}
                                onChange={(e) => setIsSpecialEvent(e.target.checked)}
                                className="h-4 w-4 accent-[#C86D3B]"
                              />
                              <Sparkles className="h-4 w-4 text-[#C86D3B]" />
                              <span>Feature as Special Event</span>
                            </label>

                            <motion.button
                              type="submit"
                              whileTap={{scale: 0.97}}
                              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1B3B2B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#C86D3B] sm:w-auto"
                            >
                              <Check className="h-4 w-4" />
                              {editingId ? 'Save Changes' : 'Publish to Live Site'}
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Filtered Tours List */}
              {filteredAdminTours.length === 0 ? (
                <div className="rounded-2xl border border-[#1B3B2B]/12 bg-white p-10 text-center">
                  <p className="font-serif text-xl font-semibold text-[#1B3B2B]">
                    No tours match &ldquo;{tourQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTourQuery('');
                      setTourStatusFilter('all');
                    }}
                    className="mt-3 text-sm font-semibold text-[#C86D3B] hover:underline"
                  >
                    Clear Search &amp; Filters
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <AnimatePresence mode="popLayout">
                    {filteredAdminTours.map((tour) => (
                      <motion.div
                        key={tour.id}
                        layout
                        initial={{opacity: 0, scale: 0.97}}
                        animate={{opacity: 1, scale: 1}}
                        exit={{opacity: 0, scale: 0.94}}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-[#1B3B2B]/12 bg-white p-4 shadow-xs sm:p-5"
                      >
                        <div className="flex gap-3.5 sm:gap-4">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EDE7DD] sm:w-24">
                            {tour.image ? (
                              <img
                                src={
                                  getResponsiveImageSources(tour.image)?.webpSmallSrc || tour.image
                                }
                                alt={tour.title}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[#1B3B2B] px-1 text-center text-xs font-semibold text-[#E5A271]">
                                {tour.destination}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                              <span className="text-[#C86D3B]">
                                {tour.destination} · {tour.dates || tour.durationLabel}
                              </span>
                              {tour.isSpecialEvent && (
                                <span className="text-[#1B3B2B]">· ★ Featured</span>
                              )}
                              {tour.isSoldOut && (
                                <span className="text-[#9A491E]">· SOLD OUT</span>
                              )}
                            </div>
                            <h3 className="mt-1 line-clamp-2 font-serif text-base font-semibold text-[#1B3B2B] sm:truncate sm:text-lg">
                              {tour.title}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#1B3B2B]/75 tabular-nums">
                              {formatLilangeni(tour.pricePerPerson)} pp · Deposit{' '}
                              {formatLilangeni(tour.depositPerPerson)} ·{' '}
                              {tour.pickupPoints.length} pick-ups
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1B3B2B]/10 pt-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLoadForEdit(tour)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#1B3B2B]/20 px-3 py-1.5 text-xs font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const copied = onDuplicateTour(tour.id);
                                if (copied) showToast(`Duplicated "${tour.title}".`);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#1B3B2B]/20 px-3 py-1.5 text-xs font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onToggleSpecialEvent(tour.id);
                                showToast(`Updated Featured status for "${tour.title}".`);
                              }}
                              className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                tour.isSpecialEvent
                                  ? 'border-[#C86D3B] bg-[#C86D3B]/10 text-[#C86D3B]'
                                  : 'border-[#1B3B2B]/20 text-[#1B3B2B]/75 hover:bg-[#EDE7DD]'
                              }`}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Feature
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onToggleSoldOut(tour.id);
                                showToast(
                                  tour.isSoldOut
                                    ? `Re-opened "${tour.title}" for bookings.`
                                    : `Marked "${tour.title}" Sold Out.`,
                                );
                              }}
                              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                tour.isSoldOut
                                  ? 'border-[#1B3B2B] bg-[#1B3B2B] text-white'
                                  : 'border-[#C86D3B]/35 text-[#C86D3B] hover:bg-[#C86D3B]/10'
                              }`}
                            >
                              {tour.isSoldOut ? 'Re-open' : 'Sold Out'}
                            </button>

                            {deleteConfirmId === tour.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteTour(tour.id);
                                  setDeleteConfirmId(null);
                                  showToast(`Deleted "${tour.title}".`);
                                }}
                                className="min-h-[38px] rounded-lg bg-[#9A491E] px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(tour.id)}
                                aria-label={`Delete ${tour.title}`}
                                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#1B3B2B]/15 p-2 text-[#1B3B2B]/65 hover:border-[#9A491E] hover:text-[#9A491E]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 2: SEAT RESERVATIONS & DEPOSIT TRACKER */}
          {activeTab === 'reservations' && (
            <motion.div
              key="admin-tab-reservations"
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -12}}
              transition={{duration: 0.25}}
              className="mt-6 space-y-6"
            >
              {/* Search, Pick-up, Status & Export Toolbar */}
              <div className="space-y-4 rounded-2xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="relative w-full sm:min-w-[230px] sm:flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                      <input
                        type="text"
                        value={resQuery}
                        onChange={(e) => setResQuery(e.target.value)}
                        placeholder="Search guest, phone, ref ID..."
                        className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-9 pl-9 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                      />
                      {resQuery && (
                        <button
                          type="button"
                          onClick={() => setResQuery('')}
                          aria-label="Clear passenger search"
                          className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#1B3B2B]/50 hover:text-[#1B3B2B]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <select
                      aria-label="Filter by tour"
                      value={resTourFilter}
                      onChange={(e) => setResTourFilter(e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base font-semibold text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:w-auto sm:max-w-[230px] sm:text-xs"
                    >
                      <option value="all">All Tours</option>
                      {tours.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => setWalkInOpen((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[#1B3B2B] transition-colors hover:bg-[#EDE7DD]"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#C86D3B]" />
                      {walkInOpen ? 'Close Walk-in Form' : 'Add Walk-in Booking'}
                    </button>

                    <motion.button
                      type="button"
                      whileHover={{scale: 1.02}}
                      whileTap={{scale: 0.97}}
                      onClick={handleExportCsv}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1B3B2B] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#F8F5F0] hover:bg-[#132A1E]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export Manifest CSV ({filteredReservations.length})
                    </motion.button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#1B3B2B]/10 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B2B]/65">
                      <Filter className="h-3.5 w-3.5" />
                      Status:
                    </span>
                    {(['all', 'Paid', 'Awaiting POP'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setResStatusFilter(status)}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          resStatusFilter === status
                            ? 'bg-[#1B3B2B] text-white'
                            : 'bg-[#F8F5F0] text-[#1B3B2B]/75 hover:bg-[#EDE7DD]'
                        }`}
                      >
                        {status === 'all' ? 'All Statuses' : status}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B2B]/65">
                      <MapPin className="h-3.5 w-3.5" />
                      Pick-up:
                    </span>
                    {(
                      [
                        {id: 'all', label: 'All Hubs'},
                        {id: 'Mbabane', label: 'Mbabane'},
                        {id: 'Manzini', label: 'Manzini'},
                        {id: 'other', label: 'Other'},
                      ] as const
                    ).map((hub) => (
                      <button
                        key={hub.id}
                        type="button"
                        onClick={() => setResPickupFilter(hub.id)}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          resPickupFilter === hub.id
                            ? 'bg-[#C86D3B] text-white'
                            : 'bg-[#F8F5F0] text-[#1B3B2B]/75 hover:bg-[#EDE7DD]'
                        }`}
                      >
                        {hub.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Walk-in Booking Drawer */}
              <AnimatePresence>
                {walkInOpen && (
                  <motion.form
                    initial={{opacity: 0, height: 0}}
                    animate={{opacity: 1, height: 'auto'}}
                    exit={{opacity: 0, height: 0}}
                    onSubmit={handleAddWalkIn}
                    className="overflow-hidden rounded-2xl border border-[#C86D3B]/30 bg-white p-4 sm:p-5"
                  >
                    <h3 className="font-serif text-lg font-semibold text-[#1B3B2B]">
                      Log Walk-in or Phone Reservation
                    </h3>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                      <select
                        value={walkInTourId}
                        onChange={(e) => setWalkInTourId(e.target.value)}
                        className="h-11 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-2.5 text-base font-medium sm:h-10 sm:text-xs lg:col-span-2"
                      >
                        {tours.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title} ({formatLilangeni(t.pricePerPerson)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={walkInName}
                        onChange={(e) => setWalkInName(e.target.value)}
                        placeholder="Guest Full Name *"
                        className="h-11 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base sm:h-10 sm:text-xs"
                      />
                      <input
                        type="tel"
                        value={walkInPhone}
                        onChange={(e) => setWalkInPhone(e.target.value)}
                        placeholder="WhatsApp Phone"
                        className="h-11 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base tabular-nums sm:h-10 sm:text-xs"
                      />
                      <select
                        value={walkInPickup}
                        onChange={(e) => setWalkInPickup(e.target.value)}
                        className="h-11 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-2.5 text-base sm:h-10 sm:text-xs"
                      >
                        {DEFAULT_PICKUP_POINTS.map((pt) => (
                          <option key={pt} value={pt}>
                            {pt}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={walkInGuests}
                          onChange={(e) => setWalkInGuests(Math.max(1, Number(e.target.value)))}
                          aria-label="Seats"
                          className="h-11 w-20 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-2 text-center text-base font-semibold tabular-nums sm:h-10 sm:w-16 sm:text-xs"
                        />
                        <select
                          value={walkInPaid}
                          onChange={(e) => setWalkInPaid(e.target.value as DepositStatus)}
                          className="h-11 flex-1 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-2 text-base font-semibold sm:h-10 sm:text-xs"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Awaiting POP">Awaiting POP</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setWalkInOpen(false)}
                        className="min-h-[44px] rounded-lg border border-[#1B3B2B]/20 px-4 py-2 text-xs font-semibold sm:min-h-[38px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-lg bg-[#C86D3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#AE5A2B] sm:min-h-[38px]"
                      >
                        Save to Manifest
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Reservations Mobile Cards (< md) & Desktop Table (>= md) */}
              {filteredReservations.length === 0 ? (
                <div className="rounded-2xl border border-[#1B3B2B]/12 bg-white p-8 text-center sm:p-10">
                  <p className="font-serif text-xl font-semibold text-[#1B3B2B]">
                    No matching guest reservations found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setResQuery('');
                      setResStatusFilter('all');
                      setResPickupFilter('all');
                      setResTourFilter('all');
                    }}
                    className="mt-3 min-h-[40px] text-sm font-semibold text-[#C86D3B] hover:underline"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile-first Stacked Cards */}
                  <div className="space-y-3 md:hidden">
                    <AnimatePresence initial={false}>
                      {filteredReservations.map((res) => {
                        const cleanPhone = res.whatsappPhone.replace(/[^\d]/g, '');
                        const reminderUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                          `Hello ${res.guestName}, this is Amahle Travel & Tours regarding your reservation (${res.id}) for "${res.tourTitle}". Kindly send your Proof of Payment screenshot for your ${formatLilangeni(res.depositDue)} deposit so we can confirm your seat(s). Thank you!`,
                        )}`;

                        return (
                          <motion.div
                            key={`mobile-res-${res.id}`}
                            layout
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            exit={{opacity: 0, y: -10}}
                            className="rounded-2xl border border-[#1B3B2B]/12 bg-white p-4 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="font-serif text-lg font-semibold text-[#1B3B2B]">
                                  {res.guestName}
                                </p>
                                <p className="mt-0.5 text-xs text-[#1B3B2B]/65 tabular-nums">
                                  {res.whatsappPhone} · {res.id}
                                </p>
                                <p className="mt-1 text-xs font-semibold text-[#C86D3B]">
                                  {res.tourTitle}
                                </p>
                                {(res.paymentMethod || res.paymentReference) && (
                                  <p className="mt-0.5 text-[11px] font-medium text-[#1B3B2B]/65 tabular-nums">
                                    {res.paymentMethod || 'Manual MoMo / EFT'}
                                    {res.paymentReference ? ` · ${res.paymentReference}` : ''}
                                  </p>
                                )}
                              </div>

                              <span className="shrink-0 rounded-lg bg-[#F8F5F0] px-2.5 py-1 text-xs font-semibold text-[#1B3B2B] tabular-nums">
                                {res.guests} {res.guests === 1 ? 'Seat' : 'Seats'}
                              </span>
                            </div>

                            <div className="mt-3 space-y-2 border-y border-[#1B3B2B]/10 py-3 text-xs">
                              <div className="flex items-start gap-2 text-[#1B3B2B]/85">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C86D3B]" />
                                <span>{res.pickupPoint}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3 pt-1 tabular-nums">
                                <div>
                                  <span className="block text-[11px] text-[#1B3B2B]/60">
                                    Deposit Status
                                  </span>
                                  {res.depositStatus === 'Paid' ? (
                                    <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#1B3B2B]">
                                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1B3B2B]" />
                                      Paid {formatLilangeni(res.depositDue)}
                                    </span>
                                  ) : (
                                    <span className="mt-0.5 block font-semibold text-[#C86D3B]">
                                      Awaiting POP ({formatLilangeni(res.depositDue)})
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <span className="block text-[11px] text-[#1B3B2B]/60">
                                    Balance Due
                                  </span>
                                  <span className="mt-0.5 block font-semibold text-[#1B3B2B]">
                                    {formatLilangeni(res.balanceDue)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onVerifyPop(res.id);
                                  showToast(
                                    res.depositStatus === 'Paid'
                                      ? `Marked ${res.guestName} as Awaiting POP.`
                                      : `Verified POP for ${res.guestName}! Seat confirmed.`,
                                  );
                                }}
                                className={`min-h-[44px] flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                                  res.depositStatus === 'Paid'
                                    ? 'border border-[#1B3B2B]/20 text-[#1B3B2B]/80 hover:bg-[#EDE7DD]'
                                    : 'bg-[#C86D3B] text-white hover:bg-[#AE5A2B]'
                                }`}
                              >
                                {res.depositStatus === 'Paid'
                                  ? 'Undo Paid'
                                  : 'Verify POP (Mark Paid)'}
                              </button>

                              {res.depositStatus === 'Awaiting POP' && cleanPhone.length >= 7 && (
                                <a
                                  href={reminderUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#1B3B2B]/20 px-3.5 py-2 text-xs font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD]"
                                >
                                  <MessageCircle className="h-4 w-4 text-[#C86D3B]" />
                                  Remind
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteReservation(res.id);
                                  showToast(`Removed reservation ${res.id}.`);
                                }}
                                aria-label={`Delete reservation ${res.id}`}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#1B3B2B]/15 text-[#1B3B2B]/65 hover:border-[#9A491E] hover:text-[#9A491E]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-[#1B3B2B]/12 bg-white md:block">
                    <table className="w-full min-w-[840px] text-left text-sm">
                      <thead className="border-b border-[#1B3B2B]/10 bg-[#F8F5F0] text-xs font-semibold tracking-wide text-[#1B3B2B]/70">
                        <tr>
                          <th className="px-5 py-3.5">Guest &amp; Tour</th>
                          <th className="px-5 py-3.5">Pick-up Point</th>
                          <th className="px-5 py-3.5">Seats</th>
                          <th className="px-5 py-3.5">Deposit Status</th>
                          <th className="px-5 py-3.5">Balance Due</th>
                          <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B3B2B]/10">
                        <AnimatePresence initial={false}>
                          {filteredReservations.map((res) => {
                            const cleanPhone = res.whatsappPhone.replace(/[^\d]/g, '');
                            const reminderUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                              `Hello ${res.guestName}, this is Amahle Travel & Tours regarding your reservation (${res.id}) for "${res.tourTitle}". Kindly send your Proof of Payment screenshot for your ${formatLilangeni(res.depositDue)} deposit so we can confirm your seat(s). Thank you!`,
                            )}`;

                            return (
                              <motion.tr
                                key={res.id}
                                layout
                                initial={{opacity: 0}}
                                animate={{opacity: 1}}
                                exit={{opacity: 0}}
                                className="hover:bg-[#F8F5F0]/55"
                              >
                                <td className="px-5 py-4">
                                  <p className="font-semibold text-[#1B3B2B]">{res.guestName}</p>
                                  <p className="text-xs text-[#1B3B2B]/65 tabular-nums">
                                    {res.whatsappPhone} · {res.id}
                                  </p>
                                  <p className="mt-0.5 text-xs font-medium text-[#C86D3B]">
                                    {res.tourTitle}
                                  </p>
                                  {(res.paymentMethod || res.paymentReference) && (
                                    <p className="mt-0.5 text-[11px] font-medium text-[#1B3B2B]/60 tabular-nums">
                                      {res.paymentMethod || 'Manual MoMo / EFT'}
                                      {res.paymentReference ? ` · ${res.paymentReference}` : ''}
                                    </p>
                                  )}
                                </td>
                                <td className="px-5 py-4 text-xs font-medium text-[#1B3B2B]/85">
                                  {res.pickupPoint}
                                </td>
                                <td className="px-5 py-4 font-semibold text-[#1B3B2B] tabular-nums">
                                  {res.guests} {res.guests === 1 ? 'Seat' : 'Seats'}
                                </td>
                                <td className="px-5 py-4 tabular-nums">
                                  {res.depositStatus === 'Paid' ? (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3B2B]">
                                      <CheckCircle2 className="h-4 w-4 text-[#1B3B2B]" />
                                      Paid {formatLilangeni(res.depositDue)}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C86D3B]">
                                      Awaiting POP ({formatLilangeni(res.depositDue)})
                                    </span>
                                  )}
                                </td>
                                <td className="px-5 py-4 font-semibold text-[#1B3B2B] tabular-nums">
                                  {formatLilangeni(res.balanceDue)}
                                  <span className="block text-xs font-normal text-[#1B3B2B]/60">
                                    ({formatLilangeni(res.pricePerPerson - res.depositPerPerson)} pp)
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <div className="inline-flex items-center justify-end gap-2">
                                    {res.depositStatus === 'Awaiting POP' &&
                                      cleanPhone.length >= 7 && (
                                        <a
                                          href={reminderUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Send POP reminder via WhatsApp"
                                          className="inline-flex items-center gap-1 rounded-lg border border-[#1B3B2B]/20 px-2.5 py-1.5 text-xs font-semibold text-[#1B3B2B] hover:bg-[#EDE7DD]"
                                        >
                                          <MessageCircle className="h-3.5 w-3.5 text-[#C86D3B]" />
                                          Remind
                                        </a>
                                      )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onVerifyPop(res.id);
                                        showToast(
                                          res.depositStatus === 'Paid'
                                            ? `Marked ${res.guestName} as Awaiting POP.`
                                            : `Verified POP for ${res.guestName}! Seat confirmed.`,
                                        );
                                      }}
                                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                        res.depositStatus === 'Paid'
                                          ? 'border border-[#1B3B2B]/20 text-[#1B3B2B]/75 hover:bg-[#EDE7DD]'
                                          : 'bg-[#C86D3B] text-white hover:bg-[#AE5A2B]'
                                      }`}
                                    >
                                      {res.depositStatus === 'Paid'
                                        ? 'Undo Paid'
                                        : 'Verify POP (Mark Paid)'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteReservation(res.id);
                                        showToast(`Removed reservation ${res.id}.`);
                                      }}
                                      aria-label={`Delete reservation ${res.id}`}
                                      className="rounded-lg border border-[#1B3B2B]/15 p-1.5 text-[#1B3B2B]/55 hover:border-[#9A491E] hover:text-[#9A491E]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </motion.tr>
                            );
                          })}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* TAB 3: SOCIAL MEDIA POST GENERATOR */}
          {activeTab === 'social' && (
            <motion.div
              key="admin-tab-social"
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -12}}
              transition={{duration: 0.25}}
              className="mt-6 grid gap-8 lg:grid-cols-12"
            >
              <div className="space-y-5 rounded-2xl border border-[#1B3B2B]/12 bg-white p-4 sm:p-6 lg:col-span-5">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B3B2B]">
                    Social Media Post Studio
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1B3B2B]/75">
                    Pick a tour, choose a platform style, and copy a ready-to-publish caption with
                    ♤ bullets, pick-up schedules, and Amahle&apos;s payment codes.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="social-tour-select"
                    className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/75"
                  >
                    1. Select Tour / Event
                  </label>
                  <select
                    id="social-tour-select"
                    value={promoTour?.id || ''}
                    onChange={(e) => {
                      setSelectedPromoTourId(e.target.value);
                      setCaptionCopied(false);
                    }}
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base font-medium text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                  >
                    {tours.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({formatLilangeni(t.pricePerPerson)} pp)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/75">
                    2. Channel Style
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        {id: 'facebook', label: 'Facebook'},
                        {id: 'whatsapp', label: 'WhatsApp'},
                        {id: 'instagram', label: 'Instagram'},
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setPromoFormat(fmt.id)}
                        className={`min-h-[42px] rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          promoFormat === fmt.id
                            ? 'border-[#1B3B2B] bg-[#1B3B2B] text-white'
                            : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B] hover:bg-[#EDE7DD]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="social-hook-input"
                    className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/75"
                  >
                    3. Custom Opening Hook
                  </label>
                  <input
                    id="social-hook-input"
                    type="text"
                    value={promoHook}
                    onChange={(e) => setPromoHook(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3 text-base font-medium text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-xs"
                  />
                </div>

                <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#1B3B2B]">
                  <input
                    type="checkbox"
                    checked={includeBanking}
                    onChange={(e) => setIncludeBanking(e.target.checked)}
                    className="h-4 w-4 accent-[#C86D3B]"
                  />
                  Include MoMo Retail Code (304824) &amp; FNB Details
                </label>

                <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
                  <motion.button
                    type="button"
                    whileHover={{scale: 1.02}}
                    whileTap={{scale: 0.97}}
                    onClick={handleCopyCaption}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B]"
                  >
                    {captionCopied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-4 w-4" />
                        Copy Caption
                      </>
                    )}
                  </motion.button>

                  <a
                    href={buildWhatsAppUrl(promoCaption)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-4 py-3 text-sm font-semibold text-[#1B3B2B] transition-colors hover:bg-[#EDE7DD]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#1B3B2B]" />
                    Open in WhatsApp
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-[#1B3B2B]/12 bg-[#1B3B2B] p-4 text-[#F8F5F0] sm:p-6 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[#F8F5F0]/15 pb-3">
                  <span className="text-xs font-semibold tracking-wide text-[#E5A271]">
                    Live Caption Preview ({promoFormat.toUpperCase()})
                  </span>
                  <span className="text-xs text-[#F8F5F0]/65 tabular-nums">
                    {promoCaption.length} characters
                  </span>
                </div>
                <motion.pre
                  key={`${promoTour?.id}-${promoFormat}-${promoHook}-${includeBanking}`}
                  initial={{opacity: 0.5}}
                  animate={{opacity: 1}}
                  transition={{duration: 0.25}}
                  className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#F8F5F0]/92"
                >
                  {promoCaption}
                </motion.pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{opacity: 0, y: 20, scale: 0.95}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.95}}
            className="fixed inset-x-4 bottom-4 z-50 flex items-center gap-2.5 rounded-xl bg-[#132A1E] px-4 py-3 text-sm font-medium text-[#F8F5F0] shadow-xl ring-1 ring-[#E5A271]/35 sm:inset-x-auto sm:right-5 sm:bottom-5"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E5A271]" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
