import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Calendar, Check, MapPin, MessageCircle, Minus, Plus, Star} from 'lucide-react';
import {buildWhatsAppUrl, DestinationRegion} from '../data/tours';

const DESTINATIONS: DestinationRegion[] = ['Eswatini', 'South Africa', 'Mozambique', 'Namibia'];
const TRIP_TYPES = ['Safari', 'Culture', 'Hiking', 'Beach', 'Airport Transfer'] as const;
const PICKUP_LOCATIONS = [
  'Mbabane',
  'Ezulwini',
  'Manzini',
  'KMIII Airport (Sikhuphe)',
  'Cross-Border / Other',
] as const;

type TripType = (typeof TRIP_TYPES)[number];
type PickupLocation = (typeof PICKUP_LOCATIONS)[number];

interface CustomPlannerProps {
  preselectedDestination?: DestinationRegion | null;
}

export function CustomPlanner({preselectedDestination}: CustomPlannerProps) {
  const [selectedDestinations, setSelectedDestinations] = useState<DestinationRegion[]>(['Eswatini']);
  const [tripType, setTripType] = useState<TripType>('Safari');
  const [guests, setGuests] = useState<number>(2);
  const [travelDates, setTravelDates] = useState<string>('');
  const [pickupLocation, setPickupLocation] = useState<PickupLocation>('Mbabane');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  const [submittedNotice, setSubmittedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (preselectedDestination) {
      setSelectedDestinations((prev) =>
        prev.includes(preselectedDestination) ? prev : [...prev, preselectedDestination],
      );
    }
  }, [preselectedDestination]);

  const toggleDestination = (dest: DestinationRegion) => {
    setValidationError('');
    setSubmittedNotice(false);
    setSelectedDestinations((prev) =>
      prev.includes(dest) ? prev.filter((item) => item !== dest) : [...prev, dest],
    );
  };

  const formattedMessage = [
    'Hello Amahle Travel & Tours, I would like to request a custom itinerary:',
    `• Destination(s): ${selectedDestinations.length > 0 ? selectedDestinations.join(', ') : 'Not specified'}`,
    `• Trip Type: ${tripType}`,
    `• Guests: ${guests}`,
    `• Preferred Travel Dates: ${travelDates.trim() || 'Flexible'}`,
    `• Pickup Location: ${pickupLocation}`,
    notes.trim() ? `• Additional Notes: ${notes.trim()}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = buildWhatsAppUrl(formattedMessage);

  const handleSendClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (selectedDestinations.length === 0) {
      event.preventDefault();
      setValidationError('Please select at least one destination before sending your request.');
      return;
    }
    setValidationError('');
    setSubmittedNotice(true);
  };

  return (
    <section id="planner" className="scroll-mt-20 overflow-hidden bg-[#1B3B2B] py-14 text-[#F8F5F0] sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-x-12 lg:gap-y-8">
          {/* Left editorial intro */}
          <motion.div
            initial={{opacity: 0, x: -24}}
            whileInView={{opacity: 1, x: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
            className="lg:col-span-5"
          >
            <p className="text-xs font-semibold tracking-wider text-[#E5A271]">
              Tailored Southern African Journeys
            </p>
            <h2 className="mt-2.5 font-serif text-3xl font-semibold tracking-tight text-balance sm:mt-3 sm:text-4xl">
              Build Your Custom Itinerary
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#F8F5F0]/80 sm:mt-4">
              Combining multiple borders, coordinating a Sikhuphe airport arrival, or planning a
              private family safari? Configure your preferences and send your brief directly to
              our Mbabane travel desk.
            </p>
          </motion.div>

          {/* Right interactive planner card (appears right below heading on mobile) */}
          <motion.div
            initial={{opacity: 0, y: 28}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1]}}
            className="rounded-2xl border border-[#1B3B2B]/10 bg-white p-5 text-[#1B3B2B] shadow-xl sm:p-8 lg:col-span-7 lg:row-span-2"
          >
            <div className="space-y-6">
              {/* Destinations */}
              <div>
                <label className="block text-sm font-semibold text-[#1B3B2B]">
                  1. Select Destination(s)
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {DESTINATIONS.map((dest) => {
                    const active = selectedDestinations.includes(dest);
                    return (
                      <motion.button
                        key={dest}
                        type="button"
                        onClick={() => toggleDestination(dest)}
                        whileHover={{scale: 1.02}}
                        whileTap={{scale: 0.96}}
                        aria-pressed={active}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] ${
                          active
                            ? 'border-[#1B3B2B] bg-[#1B3B2B] text-[#F8F5F0]'
                            : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B] hover:border-[#1B3B2B]/35'
                        }`}
                      >
                        <AnimatePresence initial={false}>
                          {active && (
                            <motion.span
                              initial={{scale: 0, width: 0}}
                              animate={{scale: 1, width: 'auto'}}
                              exit={{scale: 0, width: 0}}
                              transition={{type: 'spring', stiffness: 500, damping: 30}}
                              className="inline-flex overflow-hidden"
                            >
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                        <span>{dest}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Trip Type with shared layoutId indicator */}
              <div>
                <label className="block text-sm font-semibold text-[#1B3B2B]">
                  2. Primary Trip Style
                </label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {TRIP_TYPES.map((type) => {
                    const active = tripType === type;
                    return (
                      <motion.button
                        key={type}
                        type="button"
                        onClick={() => {
                          setTripType(type);
                          setSubmittedNotice(false);
                        }}
                        whileTap={{scale: 0.96}}
                        aria-pressed={active}
                        className={`relative min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] ${
                          active
                            ? 'border-[#C86D3B] text-white'
                            : 'border-[#1B3B2B]/15 bg-[#F8F5F0] text-[#1B3B2B] hover:border-[#1B3B2B]/35'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="plannerTripType"
                            transition={{type: 'spring', stiffness: 450, damping: 34}}
                            className="absolute inset-0 rounded-[7px] bg-[#C86D3B]"
                          />
                        )}
                        <span className="relative z-10">{type}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Guests & Dates */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-[#1B3B2B]">
                    3. Number of Guests
                  </label>
                  <div className="mt-2 flex h-11 items-center justify-between overflow-hidden rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-1.5">
                    <motion.button
                      type="button"
                      whileTap={{scale: 0.86}}
                      onClick={() => setGuests((g) => Math.max(1, g - 1))}
                      aria-label="Decrease guests"
                      className="flex h-9 w-10 items-center justify-center rounded-md text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B]/10"
                    >
                      <Minus className="h-4 w-4" />
                    </motion.button>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={guests}
                        initial={{opacity: 0, y: -8}}
                        animate={{opacity: 1, y: 0}}
                        exit={{opacity: 0, y: 8}}
                        transition={{type: 'spring', stiffness: 500, damping: 30}}
                        className="text-sm font-semibold text-[#1B3B2B] tabular-nums"
                      >
                        {guests} {guests === 1 ? 'Guest' : 'Guests'}
                      </motion.span>
                    </AnimatePresence>
                    <motion.button
                      type="button"
                      whileTap={{scale: 0.86}}
                      onClick={() => setGuests((g) => Math.min(30, g + 1))}
                      aria-label="Increase guests"
                      className="flex h-9 w-10 items-center justify-center rounded-md text-[#1B3B2B] transition-colors hover:bg-[#1B3B2B]/10"
                    >
                      <Plus className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="planner-dates"
                    className="block text-sm font-semibold text-[#1B3B2B]"
                  >
                    4. Preferred Travel Dates
                  </label>
                  <div className="relative mt-2">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                    <input
                      id="planner-dates"
                      type="text"
                      value={travelDates}
                      onChange={(e) => setTravelDates(e.target.value)}
                      placeholder="e.g. 14–18 July 2026 or Flexible"
                      className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-3 pl-9 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Pickup Location */}
              <div>
                <label
                  htmlFor="planner-pickup"
                  className="block text-sm font-semibold text-[#1B3B2B]"
                >
                  5. Pickup Location
                </label>
                <div className="relative mt-2">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#C86D3B]" />
                  <select
                    id="planner-pickup"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value as PickupLocation)}
                    className="h-11 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] pr-4 pl-9 text-base font-medium text-[#1B3B2B] focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                  >
                    {PICKUP_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label
                  htmlFor="planner-notes"
                  className="block text-sm font-semibold text-[#1B3B2B]"
                >
                  6. Lodge Preferences or Special Requests (Optional)
                </label>
                <textarea
                  id="planner-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share flight arrival times, accommodation tier, or dietary requirements..."
                  className="mt-2 w-full rounded-lg border border-[#1B3B2B]/20 bg-[#F8F5F0] px-3.5 py-2.5 text-base text-[#1B3B2B] placeholder:text-[#1B3B2B]/45 focus:border-[#C86D3B] focus:outline-none sm:text-sm"
                />
              </div>

              <AnimatePresence>
                {validationError && (
                  <motion.p
                    initial={{opacity: 0, y: -6}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    role="alert"
                    className="rounded-lg border border-[#C86D3B]/35 bg-[#C86D3B]/10 px-4 py-2.5 text-sm font-medium text-[#9A491E]"
                  >
                    {validationError}
                  </motion.p>
                )}

                {submittedNotice && (
                  <motion.p
                    initial={{opacity: 0, y: -6}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: -6}}
                    role="status"
                    className="rounded-lg border border-[#1B3B2B]/20 bg-[#1B3B2B]/8 px-4 py-2.5 text-sm font-medium text-[#1B3B2B]"
                  >
                    WhatsApp inquiry prepared for {selectedDestinations.join(', ')}. Complete
                    sending in WhatsApp or adjust your selections anytime.
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="pt-1">
                <motion.a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSendClick}
                  whileHover={{scale: 1.015}}
                  whileTap={{scale: 0.985}}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-[#C86D3B] px-5 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#AE5A2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B2B]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>Send Custom Request via WhatsApp</span>
                </motion.a>
              </div>
            </div>
          </motion.div>

          {/* Operator Verification + Message Preview (below form on mobile, bottom-left on desktop) */}
          <div className="space-y-5 lg:col-span-5">
            <motion.div
              whileHover={{y: -3}}
              transition={{type: 'spring', stiffness: 320, damping: 24}}
              className="rounded-xl border border-[#F8F5F0]/15 bg-[#132A1E]/70 p-5 sm:p-6"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8F5F0]">
                <Star className="h-4 w-4 shrink-0 fill-[#E5A271] text-[#E5A271]" />
                <span className="tabular-nums">4.7★ Rated Verified Operator on GetYourGuide</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#F8F5F0]/75">
                Direct WhatsApp consultation with our local dispatch team at 1 Betfusile St,
                Mbabane. Mon–Fri: 8:00 AM – 5:00 PM.
              </p>
            </motion.div>

            <div className="rounded-xl border border-[#F8F5F0]/12 bg-[#132A1E]/45 p-5">
              <p className="text-xs font-semibold tracking-wide text-[#F8F5F0]/70">
                WhatsApp Message Preview
              </p>
              <motion.pre
                key={formattedMessage}
                initial={{opacity: 0.55}}
                animate={{opacity: 1}}
                transition={{duration: 0.25}}
                className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#F8F5F0]/90"
              >
                {formattedMessage}
              </motion.pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
