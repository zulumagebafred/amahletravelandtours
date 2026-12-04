import {lazy, Suspense, useEffect, useMemo, useRef, useState} from 'react';
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  BedDouble,
  Calendar,
  Clock,
  Compass,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  PlaneLanding,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import {CustomPlanner} from './components/CustomPlanner';
import {ExpeditionMap} from './components/ExpeditionMap';
import {HeroBackdrop} from './components/HeroBackdrop';
import {TourMedia} from './components/TourArtwork';
import type {ModalInitialTab} from './components/TourModal';
import {
  CORE_SERVICES,
  CoreService,
  DestinationRegion,
  DurationFilter,
  FilterDestination,
  REGIONAL_DESTINATIONS,
  TourPackage,
  buildWhatsAppUrl,
  formatLilangeni,
} from './data/tours';
import {useAmahleStore} from './hooks/useAmahleStore';
import {getResponsiveImageSources} from './utils/imageOpt';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({default: m.AdminDashboard})),
);
const TourModal = lazy(() =>
  import('./components/TourModal').then((m) => ({default: m.TourModal})),
);
const PinModal = lazy(() =>
  import('./components/PinModal').then((m) => ({default: m.PinModal})),
);

const preloadTourModal = () => {
  void import('./components/TourModal');
};
const preloadPinModal = () => {
  void import('./components/PinModal');
};

const DESTINATION_FILTERS: FilterDestination[] = ['All', 'Eswatini', 'South Africa', 'Mozambique'];
const DURATION_FILTERS: DurationFilter[] = ['All', '1 Day', 'Multi-Day'];

const HERO_WORDS = ['Royal', 'Experiences', 'in', 'the', 'Heart', 'of', 'Southern', 'Africa'];

const EXPEDITION_WAYPOINTS = [
  {id: 'top', label: 'Basecamp'},
  {id: 'tours', label: 'Expeditions'},
  {id: 'destinations', label: 'Route Map'},
  {id: 'services', label: 'Logistics'},
  {id: 'planner', label: 'Build Route'},
];

function ServiceIcon({iconKey}: {iconKey: CoreService['iconKey']}) {
  switch (iconKey) {
    case 'tours':
      return <Users className="h-5 w-5 text-[#C86D3B]" />;
    case 'safari':
      return <Compass className="h-5 w-5 text-[#C86D3B]" />;
    case 'transfers':
      return <PlaneLanding className="h-5 w-5 text-[#C86D3B]" />;
    case 'accommodation':
      return <BedDouble className="h-5 w-5 text-[#C86D3B]" />;
  }
}

export default function App() {
  const {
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
  } = useAmahleStore();

  const [destinationFilter, setDestinationFilter] = useState<FilterDestination>('All');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTour, setSelectedTour] = useState<TourPackage | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<ModalInitialTab>('book');
  const [plannerDestination, setPlannerDestination] = useState<DestinationRegion | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paymentBanner, setPaymentBanner] = useState<{
    type: 'paid' | 'pending' | 'failed';
    message: string;
  } | null>(null);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [adminViewOpen, setAdminViewOpen] = useState(false);
  const [tourModalLoaded, setTourModalLoaded] = useState(false);
  const [pinModalLoaded, setPinModalLoaded] = useState(false);

  // Check if returning from hosted ePayNet Visa/Mastercard checkout (?epaynet_ref=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('epaynet_ref');
    if (!ref) return;

    params.delete('epaynet_ref');
    const cleanSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    fetch(`/api/payments/epaynet/status/${encodeURIComponent(ref)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.status === 'paid') {
          markReservationPaidByReference(ref);
          setPaymentBanner({
            type: 'paid',
            message: `ePayNet payment confirmed (Ref ${ref}). Your seat reservation is secured!`,
          });
        } else if (data.status === 'failed' || data.status === 'expired') {
          setPaymentBanner({
            type: 'failed',
            message: `ePayNet payment (${ref}) was not completed. You can retry or pay via MoMo Code 304824.`,
          });
        } else {
          setPaymentBanner({
            type: 'pending',
            message: `ePayNet payment (${ref}) is still processing. Send your reference on WhatsApp if needed.`,
          });
        }
      })
      .catch(() => {
        // Ignore network error on return check
      });
  }, [markReservationPaidByReference]);

  const heroRef = useRef<HTMLElement | null>(null);

  const {scrollYProgress: pageProgress} = useScroll();
  const smoothProgress = useSpring(pageProgress, {stiffness: 240, damping: 32, restDelta: 0.001});
  const compassRotate = useTransform(smoothProgress, [0, 1], [0, 360]);

  const {scrollYProgress: heroScrollProgress} = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], ['-6%', '8%']);
  const heroTextY = useTransform(heroScrollProgress, [0, 1], ['0%', '10%']);
  const heroTextOpacity = useTransform(heroScrollProgress, [0, 0.85], [1, 0.25]);

  const filteredTours = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tours.filter((tour) => {
      const matchesDest =
        destinationFilter === 'All' || tour.destination === destinationFilter;
      const matchesDuration =
        durationFilter === 'All' || tour.durationCategory === durationFilter;
      const matchesQuery =
        !q ||
        tour.title.toLowerCase().includes(q) ||
        tour.destination.toLowerCase().includes(q) ||
        tour.summary.toLowerCase().includes(q) ||
        tour.included.some((i) => i.toLowerCase().includes(q)) ||
        tour.highlights.some((h) => h.toLowerCase().includes(q));
      return matchesDest && matchesDuration && matchesQuery;
    });
  }, [tours, destinationFilter, durationFilter, searchQuery]);

  const crossoverTour = useMemo(
    () =>
      tours.find((t) => t.id === 'ponta-do-ouro-crossover') ||
      tours.find((t) => t.isSpecialEvent),
    [tours],
  );

  const generalWhatsAppUrl = buildWhatsAppUrl(
    'Hello Amahle Travel & Tours, I would like to inquire about booking a tour or transfer from Mbabane.',
  );

  const openTourModal = (tour: TourPackage, tab: ModalInitialTab) => {
    setTourModalLoaded(true);
    setModalInitialTab(tab);
    setSelectedTour(tour);
  };

  const openPinModal = () => {
    setPinModalLoaded(true);
    setPinModalOpen(true);
  };

  const handleDestinationCardSelect = (
    region: DestinationRegion,
    filterValue?: Exclude<FilterDestination, 'All'>,
  ) => {
    if (filterValue) {
      setDestinationFilter(filterValue);
      setDurationFilter('All');
      setSearchQuery('');
      document.getElementById('tours')?.scrollIntoView({behavior: 'smooth'});
    } else {
      setPlannerDestination(region);
      document.getElementById('planner')?.scrollIntoView({behavior: 'smooth'});
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {adminViewOpen ? (
          <Suspense
            key="admin-portal-suspense"
            fallback={
              <div className="flex min-h-screen items-center justify-center bg-[#F8F5F0] text-sm font-semibold text-[#1B3B2B]">
                Loading Staff Portal…
              </div>
            }
          >
            <AdminDashboard
              key="admin-portal-view"
              tours={tours}
              reservations={reservations}
              onBackToSite={() => setAdminViewOpen(false)}
              onAddTour={addTour}
              onUpdateTour={updateTour}
              onDuplicateTour={duplicateTour}
              onToggleSoldOut={toggleSoldOut}
              onToggleSpecialEvent={toggleSpecialEvent}
              onDeleteTour={deleteTour}
              onAddReservation={addReservation}
              onVerifyPop={verifyReservationPop}
              onDeleteReservation={deleteReservation}
              onResetDemo={resetDemoData}
            />
          </Suspense>
        ) : (
          <motion.div
            key="public-site-view"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.3}}
            className="min-h-screen bg-[#F8F5F0] text-[#1B3B2B]"
          >
            {/* Return Banner after hosted ePayNet Visa/Mastercard Checkout */}
            <AnimatePresence>
              {paymentBanner && (
                <motion.div
                  initial={{opacity: 0, y: -12}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -12}}
                  className={`border-b px-4 py-2.5 text-center text-xs font-semibold sm:text-sm ${
                    paymentBanner.type === 'paid'
                      ? 'border-[#1B3B2B]/15 bg-[#1B3B2B] text-[#F8F5F0]'
                      : 'border-[#C86D3B]/25 bg-[#C86D3B]/15 text-[#9A491E]'
                  }`}
                >
                  <div className="mx-auto flex max-w-5xl items-center justify-center gap-3">
                    <span>{paymentBanner.message}</span>
                    <button
                      type="button"
                      onClick={() => setPaymentBanner(null)}
                      aria-label="Dismiss payment notice"
                      className="rounded p-1 hover:bg-black/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Animated Top Special Event Announcement Banner */}
            {crossoverTour && (
              <motion.div
                initial={{y: -36, opacity: 0}}
                animate={{y: 0, opacity: 1}}
                transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                className="relative overflow-hidden bg-[#132A1E] px-3.5 py-2 text-[#F8F5F0] sm:px-4 sm:py-2.5"
              >
                <motion.div
                  aria-hidden="true"
                  animate={{x: ['-100%', '100%']}}
                  transition={{duration: 6, repeat: Infinity, ease: 'linear'}}
                  className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#C86D3B]/25 to-transparent"
                />
                <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs sm:gap-x-4 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#E5A271]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">New Year Crossover:</span>
                    <span className="hidden sm:inline">Special New Year Crossover:</span>
                  </span>
                  <span className="font-medium text-[#F8F5F0]/95 tabular-nums">
                    {crossoverTour.dates || '31 Dec 2026 – 1 Jan 2027'} ·{' '}
                    <strong>{formatLilangeni(crossoverTour.pricePerPerson)} pp</strong>
                    <span className="hidden md:inline">
                      {' '}
                      · {crossoverTour.title} (Deposit{' '}
                      {formatLilangeni(crossoverTour.depositPerPerson)})
                    </span>
                  </span>
                  <motion.button
                    type="button"
                    whileHover={{scale: 1.04}}
                    whileTap={{scale: 0.96}}
                    onClick={() => openTourModal(crossoverTour, 'book')}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 font-semibold whitespace-nowrap text-[#E5A271] underline decoration-[#E5A271]/60 underline-offset-4 transition-colors hover:text-white"
                  >
                    Reserve Seat
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* Sticky Navigation Bar — Strict 3-Zone Top Bar Contract */}
            <header className="sticky top-0 z-40 border-b border-[#1B3B2B]/10 bg-[#F8F5F0]/95 backdrop-blur-md">
              <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
                {/* Zone 1: Single-line Brand Wordmark */}
                <motion.a
                  href="#top"
                  whileHover={{x: 2}}
                  transition={{type: 'spring', stiffness: 400, damping: 28}}
                  className="font-serif text-lg font-semibold tracking-tight whitespace-nowrap text-[#1B3B2B] shrink-0 sm:text-xl"
                >
                  Amahle Travel &amp; Tours
                </motion.a>

                {/* Zone 2: Concise single-line navigation links */}
                <nav
                  aria-label="Primary Navigation"
                  className="hidden items-center gap-6 text-sm font-medium text-[#1B3B2B]/80 lg:flex"
                >
                  {[
                    {href: '#destinations', label: 'Destinations'},
                    {href: '#tours', label: 'Tour Packages'},
                    {href: '#services', label: 'Services'},
                    {href: '#planner', label: 'Custom Trip Planner'},
                    {href: '#contact', label: 'Contact'},
                  ].map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="group relative whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#1B3B2B]"
                    >
                      <span>{link.label}</span>
                      <span className="absolute right-0 bottom-0 left-0 h-[1.5px] origin-left scale-x-0 bg-[#C86D3B] transition-transform duration-200 ease-out group-hover:scale-x-100" />
                    </a>
                  ))}
                </nav>

                {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
                <div className="flex items-center gap-3 shrink-0">
                  <motion.a
                    href={generalWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{scale: 1.03}}
                    whileTap={{scale: 0.96}}
                    className="hidden items-center gap-2 rounded-lg bg-[#C86D3B] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 text-white transition-colors hover:bg-[#AE5A2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B2B] sm:inline-flex"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    Book via WhatsApp
                  </motion.a>
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.92}}
                    onClick={() => setMobileMenuOpen((prev) => !prev)}
                    aria-expanded={mobileMenuOpen}
                    aria-label="Toggle navigation menu"
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#1B3B2B]/15 text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B]/5 lg:hidden"
                  >
                    {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                  </motion.button>
                </div>
              </div>

              {/* Scroll Progress Hairline */}
              <motion.div
                style={{scaleX: smoothProgress}}
                className="h-[2px] w-full origin-left bg-[#C86D3B]"
                aria-hidden="true"
              />

              {/* Mobile Drawer */}
              <AnimatePresence>
                {mobileMenuOpen && (
                  <motion.div
                    initial={{opacity: 0, height: 0}}
                    animate={{opacity: 1, height: 'auto'}}
                    exit={{opacity: 0, height: 0}}
                    transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
                    className="overflow-hidden border-t border-[#1B3B2B]/10 bg-[#F8F5F0] lg:hidden"
                  >
                    <nav className="flex flex-col px-4 py-3 text-sm font-medium text-[#1B3B2B]">
                      {[
                        {href: '#destinations', label: 'Destinations'},
                        {href: '#tours', label: 'Tour Packages'},
                        {href: '#services', label: 'Services'},
                        {href: '#planner', label: 'Custom Trip Planner'},
                        {href: '#contact', label: 'Contact'},
                      ].map((item) => (
                        <a
                          key={`mob-${item.href}`}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex min-h-[44px] items-center border-b border-[#1B3B2B]/8 px-1"
                        >
                          {item.label}
                        </a>
                      ))}
                      <div className="mt-3 grid grid-cols-1 gap-2.5 pb-1 sm:grid-cols-2">
                        <a
                          href={generalWhatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-4 py-2.5 text-sm font-semibold text-white"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Book via WhatsApp
                        </a>
                        <button
                          type="button"
                          onMouseEnter={preloadPinModal}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            openPinModal();
                          }}
                          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#1B3B2B]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#1B3B2B]"
                        >
                          <Lock className="h-4 w-4 text-[#C86D3B]" />
                          Staff Admin Portal
                        </button>
                      </div>
                    </nav>
                  </motion.div>
                )}
              </AnimatePresence>
            </header>

            {/* Floating Expedition Compass Waypoint Rail (Wide Desktop) */}
            <aside
              aria-label="Expedition Waypoints"
              className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-2 xl:flex"
            >
              <div className="rounded-2xl border border-[#1B3B2B]/12 bg-[#F8F5F0]/90 p-2.5 shadow-lg backdrop-blur-md">
                <div className="mb-2 flex justify-center border-b border-[#1B3B2B]/10 pb-2">
                  <motion.div style={{rotate: compassRotate}} className="text-[#C86D3B]">
                    <Compass className="h-5 w-5" />
                  </motion.div>
                </div>
                <div className="flex flex-col gap-1">
                  {EXPEDITION_WAYPOINTS.map((wp) => (
                    <a
                      key={wp.id}
                      href={`#${wp.id}`}
                      className="rounded-md px-2 py-1 text-right text-[11px] font-semibold text-[#1B3B2B]/70 transition-colors hover:bg-[#1B3B2B] hover:text-[#F8F5F0]"
                    >
                      {wp.label}
                    </a>
                  ))}
                </div>
              </div>
            </aside>

            <main id="top">
              {/* Hero Section with Moving Ken Burns Backdrop & Staggered Editorial Reveal */}
              <section ref={heroRef} className="relative overflow-hidden bg-[#132A1E] text-[#F8F5F0]">
                <HeroBackdrop heroImageY={heroImageY} />

                <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 sm:pt-24 sm:pb-16 lg:px-8 lg:pt-28 lg:pb-16">
                  <motion.div
                    style={{y: heroTextY, opacity: heroTextOpacity}}
                    className="max-w-3xl will-change-transform"
                  >
                    <motion.p
                      initial={{opacity: 0, y: 12}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                      className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide text-[#F8F5F0]/85 sm:text-sm"
                    >
                      <span>Departing Mbabane, Eswatini</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#E5A271] text-[#E5A271]" />
                        4.7★ Rated Verified Operator on GetYourGuide
                      </span>
                    </motion.p>

                    <h1
                      className="mt-3 font-serif font-semibold tracking-tight text-balance text-[#F8F5F0] sm:mt-4"
                      style={{fontSize: 'clamp(2rem, 5vw, 3.85rem)', lineHeight: 1.08}}
                    >
                      {HERO_WORDS.map((word, index) => (
                        <span
                          key={`${word}-${index}`}
                          className="inline-block overflow-hidden align-bottom"
                        >
                          <motion.span
                            initial={{y: '110%', opacity: 0}}
                            animate={{y: '0%', opacity: 1}}
                            transition={{
                              duration: 0.65,
                              delay: 0.08 + index * 0.045,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="inline-block pr-[0.26em]"
                          >
                            {word}
                          </motion.span>
                        </span>
                      ))}
                    </h1>

                    <motion.p
                      initial={{opacity: 0, y: 18}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.65, delay: 0.48, ease: [0.16, 1, 0.3, 1]}}
                      className="mt-4 max-w-2xl text-sm leading-relaxed text-[#F8F5F0]/88 sm:mt-5 sm:text-lg"
                    >
                      Curated day tours, cross-border safaris, and seamless transfers departing
                      from Mbabane, Eswatini.
                    </motion.p>
                  </motion.div>

                  {/* Interactive Quick-Filter & Search Bar */}
                  <motion.div
                    initial={{opacity: 0, y: 28, scale: 0.98}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    transition={{duration: 0.7, delay: 0.56, ease: [0.16, 1, 0.3, 1]}}
                    className="mt-7 rounded-2xl border border-[#F8F5F0]/15 bg-[#F8F5F0]/95 p-4 text-[#1B3B2B] shadow-2xl backdrop-blur-md sm:mt-10 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
                        {/* Destination Filter */}
                        <div>
                          <span className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/65">
                            Destination
                          </span>
                          <div
                            role="group"
                            aria-label="Filter tours by destination"
                            className="mt-1.5 flex flex-wrap gap-1.5"
                          >
                            {DESTINATION_FILTERS.map((dest) => {
                              const active = destinationFilter === dest;
                              return (
                                <motion.button
                                  key={dest}
                                  type="button"
                                  whileTap={{scale: 0.95}}
                                  onClick={() => setDestinationFilter(dest)}
                                  aria-pressed={active}
                                  className={`relative min-h-[42px] rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] sm:min-h-[38px] sm:py-1.5 ${
                                    active
                                      ? 'text-[#F8F5F0]'
                                      : 'bg-[#EDE7DD]/80 text-[#1B3B2B]/80 hover:bg-[#EDE7DD] hover:text-[#1B3B2B]'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="heroDestFilter"
                                      transition={{type: 'spring', stiffness: 440, damping: 32}}
                                      className="absolute inset-0 rounded-md bg-[#1B3B2B]"
                                    />
                                  )}
                                  <span className="relative z-10">{dest}</span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Duration Filter */}
                        <div>
                          <span className="block text-xs font-semibold tracking-wide text-[#1B3B2B]/65">
                            Duration
                          </span>
                          <div
                            role="group"
                            aria-label="Filter tours by duration"
                            className="mt-1.5 flex flex-wrap gap-1.5"
                          >
                            {DURATION_FILTERS.map((dur) => {
                              const active = durationFilter === dur;
                              return (
                                <motion.button
                                  key={dur}
                                  type="button"
                                  whileTap={{scale: 0.95}}
                                  onClick={() => setDurationFilter(dur)}
                                  aria-pressed={active}
                                  className={`relative min-h-[42px] rounded-md px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] sm:min-h-[38px] sm:py-1.5 ${
                                    active
                                      ? 'text-white'
                                      : 'bg-[#EDE7DD]/80 text-[#1B3B2B]/80 hover:bg-[#EDE7DD] hover:text-[#1B3B2B]'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="heroDurFilter"
                                      transition={{type: 'spring', stiffness: 440, damping: 32}}
                                      className="absolute inset-0 rounded-md bg-[#C86D3B]"
                                    />
                                  )}
                                  <span className="relative z-10">{dur}</span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 border-t border-[#1B3B2B]/10 pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:border-t-0 lg:pt-0">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#1B3B2B]/70 tabular-nums">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={filteredTours.length}
                              initial={{opacity: 0, y: -8}}
                              animate={{opacity: 1, y: 0}}
                              exit={{opacity: 0, y: 8}}
                              transition={{type: 'spring', stiffness: 500, damping: 28}}
                              className="inline-block font-semibold text-[#1B3B2B]"
                            >
                              {filteredTours.length}
                            </motion.span>
                          </AnimatePresence>
                          <span>
                            {filteredTours.length === 1 ? 'package' : 'packages'} available
                          </span>
                        </div>
                        <motion.a
                          href="#tours"
                          whileHover={{scale: 1.03}}
                          whileTap={{scale: 0.97}}
                          className="group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1B3B2B] px-5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 text-[#F8F5F0] transition-colors hover:bg-[#132A1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] sm:min-h-[40px] sm:w-auto"
                        >
                          Explore Tours
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                        </motion.a>
                      </div>
                    </div>
                  </motion.div>

                  {/* Ambient Adventure Scroll Cue */}
                  <motion.div
                    initial={{opacity: 0}}
                    animate={{opacity: 1}}
                    transition={{delay: 0.9, duration: 0.6}}
                    className="mt-6 flex justify-center sm:mt-8"
                  >
                    <motion.a
                      href="#tours"
                      animate={{y: [0, 5, 0]}}
                      transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
                      className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium tracking-wide text-[#F8F5F0]/75 transition-colors hover:text-[#E5A271]"
                    >
                      <span>Scroll to begin your journey</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </motion.a>
                  </motion.div>
                </div>
              </section>

              {/* Featured Tour Packages Grid */}
              <section id="tours" className="scroll-mt-20 py-14 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <motion.div
                    initial={{opacity: 0, y: 20}}
                    whileInView={{opacity: 1, y: 0}}
                    viewport={{once: true, amount: 0.3}}
                    transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                    className="flex flex-col gap-5 border-b border-[#1B3B2B]/10 pb-6 lg:flex-row lg:items-end lg:justify-between"
                  >
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold tracking-wider text-[#C86D3B]">
                        Departing Mbabane &amp; Manzini
                      </p>
                      <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                        Featured Tour Packages
                      </h2>
                      <p className="mt-3 text-base leading-relaxed text-[#1B3B2B]/75">
                        Group escapes priced in Eswatini Lilangeni (E). Reserve seats with a
                        deposit via MTN MoMo Pay or FNB Eswatini and confirm on WhatsApp.
                      </p>
                    </div>

                    {/* Interactive Tour Search & Quick Reset */}
                    <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                      <div className="relative w-full min-w-0 sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search trails, Kruger, Maputo..."
                          aria-label="Search tour packages"
                          className="h-11 w-full rounded-lg border border-[#1B3B2B]/18 bg-white pr-9 pl-9 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:h-10 sm:text-sm"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#1B3B2B]/50 hover:text-[#1B3B2B]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <AnimatePresence>
                        {(destinationFilter !== 'All' ||
                          durationFilter !== 'All' ||
                          searchQuery.trim() !== '') && (
                          <motion.button
                            initial={{opacity: 0, scale: 0.9}}
                            animate={{opacity: 1, scale: 1}}
                            exit={{opacity: 0, scale: 0.9}}
                            whileTap={{scale: 0.95}}
                            type="button"
                            onClick={() => {
                              setDestinationFilter('All');
                              setDurationFilter('All');
                              setSearchQuery('');
                            }}
                            className="min-h-[42px] w-full rounded-lg border border-[#1B3B2B]/20 bg-white px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#1B3B2B] transition-colors hover:bg-[#EDE7DD] sm:w-auto"
                          >
                            Reset ({filteredTours.length}/{tours.length})
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>

                  {filteredTours.length === 0 ? (
                    <motion.div
                      initial={{opacity: 0, scale: 0.96, y: 12}}
                      animate={{opacity: 1, scale: 1, y: 0}}
                      transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
                      className="mt-8 rounded-2xl border border-[#1B3B2B]/12 bg-white p-6 text-center sm:mt-10 sm:p-10"
                    >
                      <h3 className="font-serif text-2xl font-semibold text-[#1B3B2B]">
                        No Matching Package Listed
                      </h3>
                      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#1B3B2B]/75">
                        We arrange custom itineraries from Mbabane for any border, date, or group
                        size. Reset your filters or send a custom request below.
                      </p>
                      <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        <motion.button
                          type="button"
                          whileTap={{scale: 0.96}}
                          onClick={() => {
                            setDestinationFilter('All');
                            setDurationFilter('All');
                            setSearchQuery('');
                          }}
                          className="min-h-[44px] rounded-lg border border-[#1B3B2B]/20 px-5 py-2.5 text-sm font-semibold text-[#1B3B2B] transition-colors hover:bg-[#EDE7DD]"
                        >
                          Show All Tours
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{scale: 0.96}}
                          onClick={() => {
                            if (destinationFilter !== 'All') {
                              setPlannerDestination(destinationFilter);
                            }
                            document
                              .getElementById('planner')
                              ?.scrollIntoView({behavior: 'smooth'});
                          }}
                          className="min-h-[44px] rounded-lg bg-[#C86D3B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B]"
                        >
                          Build Custom Itinerary
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div layout className="mt-8 grid gap-6 sm:mt-10 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
                      <AnimatePresence mode="popLayout">
                        {filteredTours.map((tour, index) => {
                          if (tour.isSpecialEvent) {
                            return (
                              <motion.article
                                key={tour.id}
                                layout
                                initial={{opacity: 0, y: 26, scale: 0.98}}
                                whileInView={{opacity: 1, y: 0, scale: 1}}
                                exit={{opacity: 0, scale: 0.95}}
                                viewport={{once: true, amount: 0.12}}
                                transition={{
                                  layout: {type: 'spring', stiffness: 300, damping: 28},
                                  duration: 0.55,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="group col-span-full grid overflow-hidden rounded-2xl border border-[#C86D3B]/35 bg-[#1B3B2B] text-[#F8F5F0] shadow-lg lg:grid-cols-12"
                              >
                                <div
                                  onMouseEnter={preloadTourModal}
                                  className="relative min-h-[220px] overflow-hidden sm:min-h-[260px] lg:col-span-5 lg:min-h-full"
                                >
                                  <TourMedia
                                    title={tour.title}
                                    image={tour.image}
                                    artworkVariant={tour.artworkVariant}
                                    priority
                                    sizes="(max-width: 1024px) 100vw, 45vw"
                                    className="h-full w-full"
                                  />
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#132A1E]/85 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#1B3B2B]/35"
                                  />
                                </div>

                                <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#E5A271]">
                                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                        {tour.specialBadgeLabel || 'Special New Year Crossover'}
                                      </p>
                                      {tour.isSoldOut && (
                                        <span className="text-xs font-semibold tracking-wide text-[#F0B284]">
                                          SOLD OUT
                                        </span>
                                      )}
                                    </div>

                                    <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                                      {tour.title}
                                    </h3>

                                    <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-sm text-[#F8F5F0]/90 tabular-nums">
                                      <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4 text-[#E5A271]" />
                                        {tour.dates || tour.durationLabel}
                                      </span>
                                      <span className="font-serif text-xl font-semibold text-[#E5A271]">
                                        {formatLilangeni(tour.pricePerPerson)} pp
                                      </span>
                                      <span className="text-xs font-medium text-[#F8F5F0]/80">
                                        Deposit:{' '}
                                        {tour.depositNote ||
                                          `${formatLilangeni(tour.depositPerPerson)} (Non-Refundable) to secure a seat`}
                                      </span>
                                    </div>

                                    <div className="mt-5 grid gap-4 border-t border-[#F8F5F0]/15 pt-4 sm:grid-cols-2">
                                      <div>
                                        <p className="text-xs font-semibold tracking-wide text-[#E5A271]">
                                          Tour Covers
                                        </p>
                                        <p className="mt-1.5 text-xs leading-relaxed text-[#F8F5F0]/85">
                                          {tour.included.join(' · ')}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs font-semibold tracking-wide text-[#E5A271]">
                                          Pick-up Points
                                        </p>
                                        <ul className="mt-1.5 space-y-1 text-xs text-[#F8F5F0]/85">
                                          {tour.pickupPoints.map((pt) => (
                                            <li key={pt} className="flex items-start gap-1.5">
                                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5A271]" />
                                              <span>{pt}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="mt-6 flex flex-col gap-2.5 border-t border-[#F8F5F0]/15 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                                    <motion.button
                                      type="button"
                                      disabled={tour.isSoldOut}
                                      whileHover={tour.isSoldOut ? undefined : {scale: 1.02}}
                                      whileTap={tour.isSoldOut ? undefined : {scale: 0.97}}
                                      onClick={() => openTourModal(tour, 'book')}
                                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-6 py-3 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#AE5A2B] disabled:cursor-not-allowed disabled:bg-[#F8F5F0]/20 sm:w-auto"
                                    >
                                      <span>
                                        {tour.isSoldOut
                                          ? 'Sold Out'
                                          : 'Book / Reserve Seat'}
                                      </span>
                                      {!tour.isSoldOut && <ArrowRight className="h-4 w-4" />}
                                    </motion.button>
                                    <button
                                      type="button"
                                      onClick={() => openTourModal(tour, 'itinerary')}
                                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#F8F5F0]/25 px-4 py-3 text-sm font-semibold whitespace-nowrap text-[#F8F5F0] transition-colors hover:bg-[#F8F5F0]/10 sm:w-auto"
                                    >
                                      View Full Itinerary
                                    </button>
                                  </div>
                                </div>
                              </motion.article>
                            );
                          }

                          return (
                            <motion.article
                              key={tour.id}
                              layout
                              initial={{opacity: 0, y: 26, scale: 0.96}}
                              whileInView={{opacity: 1, y: 0, scale: 1}}
                              exit={{opacity: 0, scale: 0.92}}
                              viewport={{once: true, amount: 0.12}}
                              whileHover={{y: -6}}
                              transition={{
                                layout: {type: 'spring', stiffness: 320, damping: 28},
                                opacity: {duration: 0.45, delay: Math.min(index * 0.05, 0.25)},
                                y: {
                                  duration: 0.5,
                                  delay: Math.min(index * 0.05, 0.25),
                                  ease: [0.16, 1, 0.3, 1],
                                },
                              }}
                              className="group flex flex-col overflow-hidden rounded-2xl border border-[#1B3B2B]/10 bg-white shadow-xs transition-shadow duration-300 hover:shadow-lg"
                            >
                              <div
                                onMouseEnter={preloadTourModal}
                                className="aspect-[4/3] w-full overflow-hidden"
                              >
                                <TourMedia
                                  title={tour.title}
                                  image={tour.image}
                                  artworkVariant={tour.artworkVariant}
                                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  className="h-full w-full"
                                />
                              </div>

                              <div className="flex flex-1 flex-col p-5 sm:p-6">
                                {/* Zero-pill metadata line */}
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-medium tracking-wide text-[#C86D3B]">
                                    {tour.metadataLine}
                                  </p>
                                  {tour.isSoldOut && (
                                    <span className="text-xs font-semibold text-[#9A491E]">
                                      Sold Out
                                    </span>
                                  )}
                                </div>

                                <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#1B3B2B]">
                                  {tour.title}
                                </h3>

                                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#1B3B2B]/75">
                                  {tour.summary}
                                </p>

                                <div className="mt-4 flex items-baseline justify-between border-t border-[#1B3B2B]/10 pt-3 text-sm tabular-nums">
                                  <span className="font-serif text-lg font-semibold text-[#1B3B2B]">
                                    {formatLilangeni(tour.pricePerPerson)}{' '}
                                    <span className="font-sans text-xs font-normal text-[#1B3B2B]/65">
                                      pp
                                    </span>
                                  </span>
                                  <span className="text-xs font-medium text-[#1B3B2B]/65">
                                    Deposit {formatLilangeni(tour.depositPerPerson)}
                                  </span>
                                </div>

                                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                                  <motion.button
                                    type="button"
                                    disabled={tour.isSoldOut}
                                    whileTap={tour.isSoldOut ? undefined : {scale: 0.97}}
                                    onClick={() => openTourModal(tour, 'book')}
                                    className="inline-flex min-h-[44px] flex-1 items-center justify-between rounded-lg bg-[#1B3B2B] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-[#F8F5F0] transition-colors hover:bg-[#C86D3B] disabled:cursor-not-allowed disabled:bg-[#1B3B2B]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B]"
                                  >
                                    <span>
                                      {tour.isSoldOut ? 'Sold Out' : 'Book / Reserve Seat'}
                                    </span>
                                    {!tour.isSoldOut && (
                                      <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                                    )}
                                  </motion.button>
                                  <button
                                    type="button"
                                    onClick={() => openTourModal(tour, 'itinerary')}
                                    className="min-h-[44px] rounded-lg border border-[#1B3B2B]/15 bg-[#F8F5F0] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-[#1B3B2B] transition-colors hover:bg-[#EDE7DD]"
                                  >
                                    Itinerary
                                  </button>
                                </div>
                              </div>
                            </motion.article>
                          );
                        })}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </div>
              </section>

              {/* Regional Destinations Showcase + Interactive Expedition Map */}
              <section
                id="destinations"
                className="scroll-mt-20 border-y border-[#1B3B2B]/10 bg-[#EDE7DD]/55 py-14 sm:py-20 lg:py-24"
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <motion.div
                    initial={{opacity: 0, y: 20}}
                    whileInView={{opacity: 1, y: 0}}
                    viewport={{once: true, amount: 0.3}}
                    transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                    className="max-w-2xl"
                  >
                    <p className="text-xs font-semibold tracking-wider text-[#C86D3B]">
                      Cross-Border Reach
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                      Four Signature Southern African Regions
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-[#1B3B2B]/75">
                      Rooted in the Kingdom of Eswatini with curated cross-border extensions across
                      South Africa, Mozambique, and Namibia.
                    </p>
                  </motion.div>

                  {/* Interactive Expedition Route Explorer */}
                  <ExpeditionMap onSelectRegion={handleDestinationCardSelect} />

                  <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {REGIONAL_DESTINATIONS.map((region, idx) => {
                      const regionSources = getResponsiveImageSources(region.image);
                      return (
                        <motion.article
                          key={region.id}
                          initial={{opacity: 0, y: 28}}
                          whileInView={{opacity: 1, y: 0}}
                          viewport={{once: true, amount: 0.15}}
                          whileHover={{y: -6}}
                          transition={{
                            duration: 0.55,
                            delay: idx * 0.08,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="group flex flex-col overflow-hidden rounded-2xl border border-[#1B3B2B]/10 bg-white shadow-xs transition-shadow duration-300 hover:shadow-lg"
                        >
                          <div className="relative aspect-[4/3] overflow-hidden bg-[#1B3B2B]/10">
                            <picture className="block h-full w-full">
                              {regionSources?.webpSrcSet && (
                                <source
                                  type="image/webp"
                                  srcSet={regionSources.webpSrcSet}
                                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                />
                              )}
                              <img
                                src={regionSources?.fallbackSrc || region.image}
                                alt={`${region.name} — ${region.tagline}`}
                                width={960}
                                height={717}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.08]"
                              />
                            </picture>
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#132A1E]/85 via-[#132A1E]/25 to-transparent"
                            />
                            <div className="absolute right-5 bottom-4 left-5 text-[#F8F5F0] transition-transform duration-300 group-hover:-translate-y-0.5">
                              <p className="text-xs font-medium text-[#E5A271]">{region.tagline}</p>
                              <h3 className="mt-0.5 font-serif text-2xl font-semibold">
                                {region.name}
                              </h3>
                            </div>
                          </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <p className="text-sm leading-relaxed text-[#1B3B2B]/80">
                            {region.description}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              handleDestinationCardSelect(region.name, region.filterValue)
                            }
                            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#C86D3B] transition-colors hover:text-[#1B3B2B]"
                          >
                            <span>{region.actionLabel}</span>
                            <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1.5" />
                          </button>
                        </div>
                      </motion.article>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Core Services Section (4-Column Icon Grid) */}
              <section id="services" className="scroll-mt-20 py-14 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <motion.div
                    initial={{opacity: 0, y: 20}}
                    whileInView={{opacity: 1, y: 0}}
                    viewport={{once: true, amount: 0.3}}
                    transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                    className="max-w-2xl"
                  >
                    <p className="text-xs font-semibold tracking-wider text-[#C86D3B]">
                      End-to-End Logistics
                    </p>
                    <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                      Core Travel &amp; Transfer Services
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-[#1B3B2B]/75">
                      Every journey is backed by reliable ground fleet coordination, border
                      documentation guidance, and trusted hospitality partners.
                    </p>
                  </motion.div>

                  <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                    {CORE_SERVICES.map((service, idx) => (
                      <motion.div
                        key={service.number}
                        initial={{opacity: 0, y: 24}}
                        whileInView={{opacity: 1, y: 0}}
                        viewport={{once: true, amount: 0.15}}
                        whileHover={{y: -5}}
                        transition={{
                          duration: 0.55,
                          delay: idx * 0.08,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="group flex flex-col justify-between rounded-2xl border border-[#1B3B2B]/12 bg-white p-5 shadow-xs transition-shadow duration-300 hover:shadow-md sm:p-6"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-serif text-sm font-semibold text-[#C86D3B] tabular-nums">
                              {service.number}
                            </span>
                            <motion.div
                              whileHover={{scale: 1.12, rotate: 6}}
                              transition={{type: 'spring', stiffness: 400, damping: 20}}
                              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F8F5F0] transition-colors group-hover:bg-[#EDE7DD]"
                            >
                              <ServiceIcon iconKey={service.iconKey} />
                            </motion.div>
                          </div>
                          <h3 className="mt-5 font-serif text-xl font-semibold leading-snug text-[#1B3B2B]">
                            {service.title}
                          </h3>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#1B3B2B]/75">
                            {service.description}
                          </p>
                        </div>
                        <p className="mt-5 border-t border-[#1B3B2B]/10 pt-3 text-xs font-medium text-[#1B3B2B]/65">
                          {service.detail}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Interactive Custom Trip Planner */}
              <CustomPlanner preselectedDestination={plannerDestination} />
            </main>

            {/* Social Proof & Footer */}
            <footer
              id="contact"
              className="scroll-mt-20 border-t border-[#1B3B2B]/15 bg-[#F8F5F0] pt-14 pb-24 sm:pt-16 sm:pb-12"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Verified Social Proof Banner */}
                <motion.div
                  initial={{opacity: 0, y: 20}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.25}}
                  transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                  className="mb-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-[#1B3B2B]/12 bg-white p-5 sm:mb-14 sm:flex-row sm:items-center sm:gap-6 sm:p-8"
                >
                  <div className="flex items-start gap-4">
                    <motion.div
                      whileHover={{rotate: [0, -8, 8, 0]}}
                      transition={{duration: 0.5}}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3B2B] text-[#E5A271]"
                    >
                      <ShieldCheck className="h-6 w-6" />
                    </motion.div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-serif text-lg font-semibold text-[#1B3B2B] tabular-nums">
                          <Star className="h-4 w-4 shrink-0 fill-[#C86D3B] text-[#C86D3B]" />
                          4.7★ Rated Verified Operator on GetYourGuide
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#1B3B2B]/75">
                        Trusted by international and regional guests departing from Mbabane,
                        Ezulwini, and King Mswati III International Airport.
                      </p>
                    </div>
                  </div>
                  <motion.a
                    href={generalWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{scale: 1.03}}
                    whileTap={{scale: 0.97}}
                    className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1B3B2B] px-5 py-3 text-sm font-semibold whitespace-nowrap text-[#F8F5F0] transition-colors hover:bg-[#132A1E] sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Message Our Mbabane Desk
                  </motion.a>
                </motion.div>

                {/* Contact & Links Grid */}
                <motion.div
                  initial={{opacity: 0, y: 16}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.2}}
                  transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                  className="grid gap-8 border-b border-[#1B3B2B]/12 pb-10 sm:gap-10 sm:pb-12 md:grid-cols-12"
                >
                  <div className="md:col-span-4">
                    <p className="font-serif text-2xl font-semibold text-[#1B3B2B]">
                      Amahle Travel &amp; Tours
                    </p>
                    <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#1B3B2B]/75">
                      Boutique tour operator and cross-border transfer specialist headquartered in
                      Mbabane, Kingdom of Eswatini.
                    </p>
                  </div>

                  <div className="space-y-3 text-sm text-[#1B3B2B]/85 md:col-span-5">
                    <h3 className="font-serif text-base font-semibold text-[#1B3B2B]">
                      Mbabane Office &amp; Reservations
                    </h3>
                    <p className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D3B]" />
                      <span>1 Betfusile St, Mbabane, Eswatini</span>
                    </p>
                    <p className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D3B]" />
                      <span>Mon–Fri: 8:00 AM – 5:00 PM</span>
                    </p>
                    <p className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D3B]" />
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                        <span>
                          Eswatini:{' '}
                          <a href="tel:+26878354151" className="font-medium hover:underline">
                            +268 7835 4151
                          </a>
                        </span>
                        <span className="hidden sm:inline" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          South Africa:{' '}
                          <a href="tel:+27630011864" className="font-medium hover:underline">
                            +27 63 001 1864
                          </a>
                        </span>
                      </span>
                    </p>
                    <p className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C86D3B]" />
                      <a
                        href="mailto:info@amahletravelandtours.co.sz"
                        className="break-all font-medium hover:underline sm:break-normal"
                      >
                        info@amahletravelandtours.co.sz
                      </a>
                    </p>
                  </div>

                  <div className="space-y-2.5 text-sm md:col-span-3">
                    <h3 className="font-serif text-base font-semibold text-[#1B3B2B]">Explore</h3>
                    <ul className="space-y-2 text-[#1B3B2B]/80">
                      <li>
                        <a
                          href="#tours"
                          className="inline-flex min-h-[36px] items-center hover:text-[#1B3B2B] hover:underline"
                        >
                          Tour Packages
                        </a>
                      </li>
                      <li>
                        <a
                          href="#destinations"
                          className="inline-flex min-h-[36px] items-center hover:text-[#1B3B2B] hover:underline"
                        >
                          Regional Destinations
                        </a>
                      </li>
                      <li>
                        <a
                          href="#services"
                          className="inline-flex min-h-[36px] items-center hover:text-[#1B3B2B] hover:underline"
                        >
                          Transfers &amp; Services
                        </a>
                      </li>
                      <li>
                        <a
                          href="#planner"
                          className="inline-flex min-h-[36px] items-center hover:text-[#1B3B2B] hover:underline"
                        >
                          Custom Trip Planner
                        </a>
                      </li>
                    </ul>
                  </div>
                </motion.div>

                <div className="mt-8 flex flex-col items-start justify-between gap-4 text-xs text-[#1B3B2B]/65 sm:flex-row sm:items-center">
                  <p>© {new Date().getFullYear()} Amahle Travel &amp; Tours. All rights reserved.</p>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <span>1 Betfusile St, Mbabane · Kingdom of Eswatini</span>
                    <button
                      type="button"
                      onMouseEnter={preloadPinModal}
                      onClick={openPinModal}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#1B3B2B]/15 bg-white px-3.5 py-2 font-semibold text-[#1B3B2B]/80 transition-colors hover:border-[#C86D3B] hover:text-[#1B3B2B]"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#C86D3B]" />
                      Admin Portal
                    </button>
                  </div>
                </div>
              </div>
            </footer>

            {/* Floating WhatsApp Chat Button */}
            <motion.a
              href={generalWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={{opacity: 0, scale: 0.7, y: 24}}
              animate={{opacity: 1, scale: 1, y: [0, -4, 0]}}
              transition={{
                opacity: {duration: 0.4, delay: 0.8},
                scale: {type: 'spring', stiffness: 360, damping: 22, delay: 0.8},
                y: {duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 1.4},
              }}
              whileHover={{scale: 1.08, y: -3}}
              whileTap={{scale: 0.94}}
              aria-label="Chat with Amahle Travel & Tours on WhatsApp"
              className="fixed right-4 bottom-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#1B3B2B] px-4 text-sm font-semibold text-[#F8F5F0] shadow-lg ring-1 ring-white/15 transition-colors hover:bg-[#C86D3B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] sm:right-5 sm:bottom-5"
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span className="hidden whitespace-nowrap sm:inline">WhatsApp</span>
            </motion.a>

            {/* 3-Step Booking & POP Modal */}
            {(tourModalLoaded || selectedTour) && (
              <Suspense fallback={null}>
                <TourModal
                  tour={selectedTour}
                  initialTab={modalInitialTab}
                  onClose={() => setSelectedTour(null)}
                  onSaveReservation={addReservation}
                  onMarkPaidByReference={markReservationPaidByReference}
                />
              </Suspense>
            )}

            {/* Staff PIN Modal */}
            {(pinModalLoaded || pinModalOpen) && (
              <Suspense fallback={null}>
                <PinModal
                  open={pinModalOpen}
                  onClose={() => setPinModalOpen(false)}
                  onSuccess={() => {
                    setPinModalOpen(false);
                    setAdminViewOpen(true);
                    window.scrollTo({top: 0, behavior: 'smooth'});
                  }}
                />
              </Suspense>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
