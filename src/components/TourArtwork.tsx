import {useState} from 'react';
import {motion} from 'motion/react';
import {Compass, Mountain, Sun, Waves} from 'lucide-react';
import {getResponsiveImageSources} from '../utils/imageOpt';

interface TourMediaProps {
  title: string;
  image?: string;
  artworkVariant?: 'eswatini-highlands' | 'durban-coast';
  className?: string;
  priority?: boolean;
  sizes?: string;
}

export function TourMedia({
  title,
  image,
  artworkVariant,
  className = '',
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px',
}: TourMediaProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const sources = getResponsiveImageSources(image);

  if (artworkVariant === 'eswatini-highlands' || (imgFailed && !artworkVariant)) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#1B3B2B] via-[#264E3A] to-[#132A1E] ${className}`}
        role="img"
        aria-label={title}
      >
        <svg
          viewBox="0 0 800 600"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="skyHighland" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3B2B" />
              <stop offset="55%" stopColor="#2D5A43" />
              <stop offset="100%" stopColor="#C86D3B" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="ridgeBack" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#224533" />
              <stop offset="100%" stopColor="#163022" />
            </linearGradient>
            <linearGradient id="ridgeFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#132A1E" />
              <stop offset="100%" stopColor="#0C1C14" />
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#skyHighland)" />
          <motion.circle
            cx="620"
            cy="145"
            r="54"
            fill="#F8F5F0"
            fillOpacity="0.16"
            animate={{scale: [1, 1.12, 1], opacity: [0.16, 0.26, 0.16]}}
            transition={{duration: 6, repeat: Infinity, ease: 'easeInOut'}}
          />
          <motion.circle
            cx="620"
            cy="145"
            r="30"
            fill="#E5A271"
            fillOpacity="0.45"
            animate={{scale: [1, 1.06, 1]}}
            transition={{duration: 6, repeat: Infinity, ease: 'easeInOut'}}
          />
          {/* Drifting highland mist contours */}
          <motion.path
            d="M0 180 Q 190 120 390 170 T 800 135"
            fill="none"
            stroke="#F8F5F0"
            strokeOpacity="0.16"
            strokeWidth="1.5"
            animate={{x: [-14, 14, -14]}}
            transition={{duration: 9, repeat: Infinity, ease: 'easeInOut'}}
          />
          <motion.path
            d="M0 220 Q 220 155 430 205 T 800 175"
            fill="none"
            stroke="#F8F5F0"
            strokeOpacity="0.12"
            strokeWidth="1.5"
            animate={{x: [14, -14, 14]}}
            transition={{duration: 11, repeat: Infinity, ease: 'easeInOut'}}
          />
          {/* Distant highland peaks */}
          <path
            d="M0 390 L140 270 L280 330 L450 215 L615 305 L800 240 L800 600 L0 600 Z"
            fill="url(#ridgeBack)"
          />
          {/* Foreground Sibebe & Malolotja granite ridge */}
          <path
            d="M0 460 L190 365 L350 425 L520 330 L690 405 L800 355 L800 600 L0 600 Z"
            fill="url(#ridgeFront)"
          />
          {/* Animated hiking trail */}
          <motion.path
            d="M110 560 C 230 495, 310 475, 425 435 C 510 405, 595 400, 675 375"
            fill="none"
            stroke="#C86D3B"
            strokeWidth="3.5"
            strokeDasharray="10 8"
            strokeLinecap="round"
            initial={{pathLength: 0, opacity: 0}}
            whileInView={{pathLength: 1, opacity: 1}}
            viewport={{once: true, amount: 0.3}}
            transition={{duration: 1.6, ease: 'easeOut'}}
          />
          <motion.circle
            cx="675"
            cy="375"
            r="6"
            fill="#E5A271"
            animate={{scale: [1, 1.45, 1], opacity: [0.85, 0.35, 0.85]}}
            transition={{duration: 2.8, repeat: Infinity, ease: 'easeInOut'}}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 text-[#F8F5F0]">
          <div className="flex items-center justify-between text-xs font-medium tracking-wide text-[#F8F5F0]/80">
            <span className="flex items-center gap-1.5">
              <Mountain className="h-3.5 w-3.5 text-[#E5A271]" />
              Hhohho &amp; Sibebe Trails
            </span>
            <span className="tabular-nums">1,800m Elev.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#F8F5F0]/75">
            <Compass className="h-4 w-4 text-[#C86D3B]" />
            <span>3-Day Guided Highland Circuit</span>
          </div>
        </div>
      </div>
    );
  }

  if (artworkVariant === 'durban-coast') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#214B42] via-[#2B5D52] to-[#C86D3B] ${className}`}
        role="img"
        aria-label={title}
      >
        <svg
          viewBox="0 0 800 600"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="durbanSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3B2B" />
              <stop offset="50%" stopColor="#3B6257" />
              <stop offset="100%" stopColor="#E09464" />
            </linearGradient>
            <linearGradient id="indianOcean" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B4D4B" />
              <stop offset="100%" stopColor="#123432" />
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#durbanSky)" />
          {/* Rising Indian Ocean sun */}
          <motion.circle
            cx="560"
            cy="255"
            r="78"
            fill="#F8F5F0"
            fillOpacity="0.2"
            animate={{scale: [1, 1.1, 1], opacity: [0.18, 0.28, 0.18]}}
            transition={{duration: 5.5, repeat: Infinity, ease: 'easeInOut'}}
          />
          <motion.circle
            cx="560"
            cy="255"
            r="48"
            fill="#E89D6C"
            fillOpacity="0.65"
            animate={{y: [0, -6, 0]}}
            transition={{duration: 5.5, repeat: Infinity, ease: 'easeInOut'}}
          />
          {/* Golden Mile skyline silhouette */}
          <path
            d="M40 340 L40 275 L75 275 L75 340 L92 340 L92 245 L135 245 L135 340 L152 340 L152 285 L195 285 L195 340 L215 340 L215 260 L255 260 L255 340 Z"
            fill="#132A1E"
            fillOpacity="0.55"
          />
          {/* Ocean horizon & animated surf bands */}
          <rect x="0" y="340" width="800" height="260" fill="url(#indianOcean)" />
          <motion.path
            d="M-30 390 Q 190 365 400 395 T 830 385"
            fill="none"
            stroke="#F8F5F0"
            strokeOpacity="0.34"
            strokeWidth="2.5"
            animate={{x: [-18, 18, -18]}}
            transition={{duration: 5, repeat: Infinity, ease: 'easeInOut'}}
          />
          <motion.path
            d="M-30 445 Q 220 420 460 455 T 830 440"
            fill="none"
            stroke="#F8F5F0"
            strokeOpacity="0.24"
            strokeWidth="2"
            animate={{x: [18, -18, 18]}}
            transition={{duration: 6.5, repeat: Infinity, ease: 'easeInOut'}}
          />
          {/* Warm sandy curve */}
          <path
            d="M0 510 Q 260 470 540 520 T 800 495 L800 600 L0 600 Z"
            fill="#C86D3B"
            fillOpacity="0.55"
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 text-[#F8F5F0]">
          <div className="flex items-center justify-between text-xs font-medium tracking-wide text-[#F8F5F0]/85">
            <span className="flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-[#F0B284]" />
              Golden Mile &amp; Umhlanga
            </span>
            <span>Indian Ocean</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#F8F5F0]/80">
            <Waves className="h-4 w-4 text-[#F0B284]" />
            <span>3-Day Coastal Escape</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#1B3B2B]/12 ${className}`}>
      {sources ? (
        <picture className="block h-full w-full">
          {sources.webpSrcSet && (
            <source type="image/webp" srcSet={sources.webpSrcSet} sizes={sizes} />
          )}
          <img
            src={sources.fallbackSrc}
            alt={title}
            width={960}
            height={717}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.07] ${
              imgLoaded || priority ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </picture>
      ) : null}
    </div>
  );
}
