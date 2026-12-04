const LOCAL_ASSET_RE = /^(\/src\/assets\/images\/.+)\.jpg$/i;

export interface ResponsiveImageSources {
  fallbackSrc: string;
  webpSrcSet?: string;
  webpSmallSrc?: string;
  webpSrc?: string;
}

/**
 * Resolves local bundled tour/hero JPEG paths to optimized WebP + small WebP
 * responsive variants while leaving external URLs and uploaded data URIs untouched.
 */
export function getResponsiveImageSources(src?: string): ResponsiveImageSources | null {
  if (!src) return null;
  const match = src.match(LOCAL_ASSET_RE);
  if (!match) {
    return {fallbackSrc: src};
  }
  const base = match[1];
  const webpSmallSrc = `${base}-sm.webp`;
  const webpSrc = `${base}.webp`;
  return {
    fallbackSrc: src,
    webpSmallSrc,
    webpSrc,
    webpSrcSet: `${webpSmallSrc} 600w, ${webpSrc} 960w`,
  };
}
