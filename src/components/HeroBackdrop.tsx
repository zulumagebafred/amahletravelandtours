import {useEffect, useState} from 'react';
import {AnimatePresence, motion, MotionValue} from 'motion/react';
import {getResponsiveImageSources} from '../utils/imageOpt';

export interface HeroScene {
  id: string;
  label: string;
  image: string;
  alt: string;
  panFrom: {x: string; y: string; scale: number};
  panTo: {x: string; y: string; scale: number};
}

const HERO_SCENES: HeroScene[] = [
  {
    id: 'eswatini',
    label: 'Eswatini Highlands · Mbabane',
    image: '/src/assets/images/hero_eswatini_highlands_1796233818590.jpg',
    alt: 'Golden hour panoramic view over the Eswatini highlands and safari ridge trail',
    panFrom: {x: '0%', y: '0%', scale: 1.06},
    panTo: {x: '-2.5%', y: '-1.5%', scale: 1.15},
  },
  {
    id: 'malolotja',
    label: 'Malolotja Canopy Gorge · Hhohho',
    image: '/src/assets/images/tour_malolotja_hiking_1796233818712.jpg',
    alt: 'Suspension canopy bridge across misty waterfalls in Malolotja Nature Reserve',
    panFrom: {x: '-2%', y: '0%', scale: 1.14},
    panTo: {x: '1.5%', y: '-1.5%', scale: 1.06},
  },
  {
    id: 'kruger',
    label: 'Kruger Savanna · South Africa',
    image: '/src/assets/images/tour_kruger_safari_1796233820193.jpg',
    alt: 'Herd of African elephants walking across Kruger grasslands at sunrise',
    panFrom: {x: '1.5%', y: '0%', scale: 1.06},
    panTo: {x: '-2%', y: '-1%', scale: 1.15},
  },
  {
    id: 'mozambique',
    label: 'Indian Ocean Coast · Mozambique',
    image: '/src/assets/images/tour_maputo_coast_1796233819997.jpg',
    alt: 'Palm-lined Indian Ocean shoreline and dhow boat at sunset in Mozambique',
    panFrom: {x: '-1.5%', y: '-1%', scale: 1.14},
    panTo: {x: '2%', y: '0.5%', scale: 1.06},
  },
  {
    id: 'namibia',
    label: 'Sossusvlei Dunes · Namibia',
    image: '/src/assets/images/tour_namibia_dunes_1796233820658.jpg',
    alt: 'Sculpted burnt-sienna sand dunes of Sossusvlei Namibia at twilight',
    panFrom: {x: '0%', y: '-1.5%', scale: 1.06},
    panTo: {x: '-2%', y: '1%', scale: 1.15},
  },
];

const SCENE_DURATION_MS = 6500;

interface HeroBackdropProps {
  heroImageY: MotionValue<string>;
}

export function HeroBackdrop({heroImageY}: HeroBackdropProps) {
  const [sceneIndex, setSceneIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % HERO_SCENES.length);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Warm only the next upcoming hero slide after initial render so transitions stay instant
  useEffect(() => {
    const nextScene = HERO_SCENES[(sceneIndex + 1) % HERO_SCENES.length];
    const sources = getResponsiveImageSources(nextScene.image);
    const targetSrc =
      typeof window !== 'undefined' && window.innerWidth < 640
        ? sources?.webpSmallSrc || sources?.webpSrc || nextScene.image
        : sources?.webpSrc || nextScene.image;

    const preload = () => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = targetSrc;
    };

    const delayId = window.setTimeout(preload, 1200);
    return () => window.clearTimeout(delayId);
  }, [sceneIndex]);

  const currentScene = HERO_SCENES[sceneIndex];
  const currentSources = getResponsiveImageSources(currentScene.image);

  return (
    <>
      {/* Moving Ken Burns Crossfading Landscapes with full vertical bleed so no gap ever appears at top/bottom */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          style={{y: heroImageY}}
          className="absolute -top-[14%] -bottom-[14%] inset-x-0 will-change-transform"
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.picture
              key={currentScene.id}
              initial={{
                opacity: 0,
                scale: currentScene.panFrom.scale,
                x: currentScene.panFrom.x,
                y: currentScene.panFrom.y,
              }}
              animate={{
                opacity: 1,
                scale: currentScene.panTo.scale,
                x: currentScene.panTo.x,
                y: currentScene.panTo.y,
              }}
              exit={{opacity: 0}}
              transition={{
                opacity: {duration: 1.4, ease: 'easeInOut'},
                scale: {duration: 7.5, ease: 'linear'},
                x: {duration: 7.5, ease: 'linear'},
                y: {duration: 7.5, ease: 'linear'},
              }}
              className="absolute inset-0 block h-full w-full will-change-transform"
            >
              {currentSources?.webpSrcSet && (
                <source
                  type="image/webp"
                  srcSet={currentSources.webpSrcSet}
                  sizes="100vw"
                />
              )}
              <img
                src={currentSources?.fallbackSrc || currentScene.image}
                alt={currentScene.alt}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding={sceneIndex === 0 ? 'sync' : 'async'}
                fetchPriority={sceneIndex === 0 ? 'high' : 'auto'}
                className="h-full w-full object-cover object-center"
              />
            </motion.picture>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Measured High-Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11261B]/90 via-[#11261B]/52 to-[#11261B]/35"
      />

      {/* Ambient Golden-Hour Glow */}
      <motion.div
        aria-hidden="true"
        animate={{opacity: [0.14, 0.24, 0.14], scale: [1, 1.08, 1]}}
        transition={{duration: 9, repeat: Infinity, ease: 'easeInOut'}}
        className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#C86D3B]/20 blur-3xl"
      />

      {/* Subtle Interactive Scene Reel Controls overlaid cleanly at top-right */}
      <div className="pointer-events-none absolute top-3 right-0 left-0 z-20 mx-auto flex max-w-7xl justify-end px-4 sm:top-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto flex items-center gap-3">
          <AnimatePresence mode="wait">
            <motion.span
              key={currentScene.id}
              initial={{opacity: 0, y: 4}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.3}}
              className="hidden text-[11px] font-medium tracking-wide text-[#F8F5F0]/85 drop-shadow-xs sm:inline"
            >
              {currentScene.label}
            </motion.span>
          </AnimatePresence>
          <div className="flex items-center gap-1" aria-label="Hero landscape scenes">
            {HERO_SCENES.map((scene, idx) => {
              const active = idx === sceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setSceneIndex(idx)}
                  aria-label={`View ${scene.label}`}
                  className="group flex h-7 items-center px-0.5 focus-visible:outline-none"
                >
                  <span
                    className="relative block h-2 overflow-hidden rounded-full bg-[#F8F5F0]/35 transition-all group-hover:bg-[#F8F5F0]/55"
                    style={{width: active ? 28 : 10}}
                  >
                    {active && (
                      <motion.span
                        key={`progress-${scene.id}-${sceneIndex}`}
                        initial={{scaleX: 0}}
                        animate={{scaleX: 1}}
                        transition={{duration: SCENE_DURATION_MS / 1000, ease: 'linear'}}
                        className="absolute inset-0 origin-left rounded-full bg-[#E5A271]"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
