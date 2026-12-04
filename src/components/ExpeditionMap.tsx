import {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, Clock, Compass, MapPin, Navigation} from 'lucide-react';
import {DestinationRegion, FilterDestination} from '../data/tours';

export interface RouteStop {
  id: string;
  name: string;
  shortName: string;
  region: DestinationRegion;
  filterValue?: Exclude<FilterDestination, 'All'>;
  subtitle: string;
  driveTime: string;
  distance: string;
  elevation: string;
  highlight: string;
  x: number;
  y: number;
}

const ROUTE_STOPS: RouteStop[] = [
  {
    id: 'mbabane',
    name: 'Mbabane & Malolotja',
    shortName: 'Mbabane',
    region: 'Eswatini',
    filterValue: 'Eswatini',
    subtitle: 'Expedition Base · 1 Betfusile St',
    driveTime: '0h (Departure Hub)',
    distance: '0 km',
    elevation: '1,243 m',
    highlight: 'Highland canopy trails, Sibebe granite massif, and Ezulwini artisan valleys.',
    x: 42,
    y: 50,
  },
  {
    id: 'ponta',
    name: 'Maputo & Ponta Do Ouro',
    shortName: 'Ponta Do Ouro',
    region: 'Mozambique',
    filterValue: 'Mozambique',
    subtitle: 'Indian Ocean Crossover',
    driveTime: '3h 30m via Katembe Bridge',
    distance: '225 km',
    elevation: 'Sea Level',
    highlight:
      'Golden beaches, Maputo–Katembe Bridge, Iron Lady Statue, Tunduru Gardens & coastal nightlife.',
    x: 75,
    y: 42,
  },
  {
    id: 'kruger',
    name: 'Kruger & Panorama Route',
    shortName: 'Kruger',
    region: 'South Africa',
    filterValue: 'South Africa',
    subtitle: 'Big Five Safari Corridor',
    driveTime: '3h 15m via Jeppes Reef',
    distance: '210 km',
    elevation: '620 m',
    highlight: 'Big Five open-vehicle game drives, Blyde River Canyon, and God’s Window.',
    x: 48,
    y: 22,
  },
  {
    id: 'durban',
    name: 'Durban Golden Mile',
    shortName: 'Durban',
    region: 'South Africa',
    filterValue: 'South Africa',
    subtitle: 'Warm KwaZulu-Natal Coast',
    driveTime: '5h 45m via Pongola',
    distance: '485 km',
    elevation: 'Sea Level',
    highlight: 'Indian Ocean promenades, Umhlanga shoreline, and spice market heritage.',
    x: 52,
    y: 78,
  },
  {
    id: 'namibia',
    name: 'Sossusvlei & Etosha',
    shortName: 'Namibia',
    region: 'Namibia',
    subtitle: 'Fly-Drive Desert Luxury',
    driveTime: 'Custom Regional Extension',
    distance: '1,950 km',
    elevation: 'Desert Dunes',
    highlight: 'Towering burnt-sienna sand dunes, desert camps, and private wildlife tracking.',
    x: 18,
    y: 33,
  },
];

interface ExpeditionMapProps {
  onSelectRegion: (
    region: DestinationRegion,
    filterValue?: Exclude<FilterDestination, 'All'>,
  ) => void;
}

export function ExpeditionMap({onSelectRegion}: ExpeditionMapProps) {
  const [activeId, setActiveId] = useState<string>('ponta');
  const activeStop = ROUTE_STOPS.find((s) => s.id === activeId) || ROUTE_STOPS[0];
  const hub = ROUTE_STOPS[0];

  return (
    <motion.div
      initial={{opacity: 0, y: 24}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.2}}
      transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
      className="mt-12 overflow-hidden rounded-2xl border border-[#1B3B2B]/15 bg-[#1B3B2B] text-[#F8F5F0] shadow-xl"
    >
      <div className="grid lg:grid-cols-12">
        {/* Interactive Topographic SVG Map */}
        <div className="relative min-h-[290px] overflow-hidden border-b border-[#F8F5F0]/12 bg-[#132A1E] p-4 sm:min-h-[340px] sm:p-6 lg:col-span-7 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between text-xs text-[#F8F5F0]/75">
            <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-[#E5A271]">
              <Compass className="h-4 w-4 shrink-0 animate-[spin_18s_linear_infinite]" />
              Interactive Southern Africa Route Explorer
            </span>
            <span className="hidden sm:inline">Click any waypoint to trace route</span>
          </div>

          <div className="relative mt-3 h-[220px] w-full sm:mt-4 sm:h-[300px]">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full"
              aria-hidden="true"
            >
              {/* Topographic contour background rings */}
              <ellipse
                cx="45"
                cy="48"
                rx="38"
                ry="34"
                fill="none"
                stroke="#F8F5F0"
                strokeOpacity="0.06"
                strokeWidth="0.4"
              />
              <ellipse
                cx="45"
                cy="48"
                rx="26"
                ry="22"
                fill="none"
                stroke="#F8F5F0"
                strokeOpacity="0.08"
                strokeWidth="0.4"
              />
              <ellipse
                cx="45"
                cy="48"
                rx="14"
                ry="11"
                fill="none"
                stroke="#C86D3B"
                strokeOpacity="0.2"
                strokeWidth="0.4"
              />
              {/* Coastline curve */}
              <path
                d="M 88 8 Q 84 35, 78 52 T 60 95"
                fill="none"
                stroke="#E5A271"
                strokeOpacity="0.22"
                strokeWidth="0.7"
                strokeDasharray="1.5 1.5"
              />

              {/* Faint baseline routes from Mbabane */}
              {ROUTE_STOPS.slice(1).map((stop) => (
                <path
                  key={`base-${stop.id}`}
                  d={`M ${hub.x} ${hub.y} Q ${(hub.x + stop.x) / 2} ${
                    Math.min(hub.y, stop.y) - 6
                  } ${stop.x} ${stop.y}`}
                  fill="none"
                  stroke="#F8F5F0"
                  strokeOpacity="0.18"
                  strokeWidth="0.55"
                  strokeDasharray="1.2 1.2"
                />
              ))}

              {/* Active animated route line */}
              {activeStop.id !== hub.id && (
                <motion.path
                  key={`active-route-${activeStop.id}`}
                  d={`M ${hub.x} ${hub.y} Q ${(hub.x + activeStop.x) / 2} ${
                    Math.min(hub.y, activeStop.y) - 6
                  } ${activeStop.x} ${activeStop.y}`}
                  fill="none"
                  stroke="#C86D3B"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  initial={{pathLength: 0, opacity: 0.3}}
                  animate={{pathLength: 1, opacity: 1}}
                  transition={{duration: 0.75, ease: [0.16, 1, 0.3, 1]}}
                />
              )}
            </svg>

            {/* Interactive Waypoint Nodes */}
            {ROUTE_STOPS.map((stop) => {
              const isSelected = stop.id === activeStop.id;
              const isHub = stop.id === hub.id;
              return (
                <motion.button
                  key={stop.id}
                  type="button"
                  onClick={() => setActiveId(stop.id)}
                  style={{left: `${stop.x}%`, top: `${stop.y}%`}}
                  whileHover={{scale: 1.12}}
                  whileTap={{scale: 0.94}}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none"
                >
                  <span className="relative flex items-center justify-center">
                    {isSelected && (
                      <motion.span
                        layoutId="mapActiveRing"
                        transition={{type: 'spring', stiffness: 360, damping: 24}}
                        className="absolute h-8 w-8 rounded-full border border-[#E5A271] bg-[#C86D3B]/25"
                      />
                    )}
                    <span
                      className={`relative h-3.5 w-3.5 rounded-full border-2 border-[#F8F5F0] transition-colors ${
                        isSelected
                          ? 'bg-[#C86D3B]'
                          : isHub
                            ? 'bg-[#E5A271]'
                            : 'bg-[#1B3B2B] group-hover:bg-[#C86D3B]'
                      }`}
                    />
                  </span>
                  <span
                    className={`mt-1 block rounded px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap transition-colors sm:mt-1.5 sm:px-2 sm:text-[11px] ${
                      isSelected
                        ? 'bg-[#C86D3B] text-white shadow-md'
                        : 'bg-[#132A1E]/90 text-[#F8F5F0]/85 group-hover:text-white'
                    }`}
                  >
                    <span className="sm:hidden">{stop.shortName}</span>
                    <span className="hidden sm:inline">{stop.name}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Mobile Thumb-Friendly Waypoint Selector Strip */}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#F8F5F0]/10 pt-3 sm:hidden">
            {ROUTE_STOPS.map((stop) => {
              const selected = stop.id === activeStop.id;
              return (
                <button
                  key={`mob-wp-${stop.id}`}
                  type="button"
                  onClick={() => setActiveId(stop.id)}
                  className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#C86D3B] text-white'
                      : 'bg-[#1B3B2B] text-[#F8F5F0]/80 hover:text-white'
                  }`}
                >
                  {stop.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Waypoint Expedition Brief */}
        <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStop.id}
              initial={{opacity: 0, x: 14}}
              animate={{opacity: 1, x: 0}}
              exit={{opacity: 0, x: -14}}
              transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
            >
              <p className="text-xs font-semibold tracking-wider text-[#E5A271]">
                {activeStop.region} · {activeStop.subtitle}
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold text-[#F8F5F0] sm:text-3xl">
                {activeStop.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#F8F5F0]/82">
                {activeStop.highlight}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#F8F5F0]/15 py-4 text-xs tabular-nums sm:mt-6 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1">
                  <span className="flex items-center gap-1 text-[#F8F5F0]/60">
                    <Clock className="h-3.5 w-3.5 text-[#E5A271]" />
                    Transit
                  </span>
                  <p className="mt-1 font-semibold text-[#F8F5F0]">{activeStop.driveTime}</p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[#F8F5F0]/60">
                    <Navigation className="h-3.5 w-3.5 text-[#E5A271]" />
                    Distance
                  </span>
                  <p className="mt-1 font-semibold text-[#F8F5F0]">{activeStop.distance}</p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[#F8F5F0]/60">
                    <MapPin className="h-3.5 w-3.5 text-[#E5A271]" />
                    Terrain
                  </span>
                  <p className="mt-1 font-semibold text-[#F8F5F0]">{activeStop.elevation}</p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div className="hidden gap-1.5 sm:flex">
              {ROUTE_STOPS.map((stop) => (
                <button
                  key={`dot-${stop.id}`}
                  type="button"
                  aria-label={`Focus ${stop.name}`}
                  onClick={() => setActiveId(stop.id)}
                  className={`h-2 rounded-full transition-all ${
                    stop.id === activeStop.id
                      ? 'w-6 bg-[#C86D3B]'
                      : 'w-2 bg-[#F8F5F0]/25 hover:bg-[#F8F5F0]/50'
                  }`}
                />
              ))}
            </div>

            <motion.button
              type="button"
              whileHover={{scale: 1.03}}
              whileTap={{scale: 0.96}}
              onClick={() => onSelectRegion(activeStop.region, activeStop.filterValue)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C86D3B] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#AE5A2B] sm:w-auto"
            >
              <span>
                {activeStop.filterValue
                  ? `Explore ${activeStop.region} Packages`
                  : `Plan ${activeStop.region} Expedition`}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
