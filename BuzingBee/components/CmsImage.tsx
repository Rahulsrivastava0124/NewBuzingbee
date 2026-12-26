"use client";

import { useState } from "react";
import Image from "next/image";

/**
 * A picture uploaded in the admin panel, filling its (relative, sized) parent. The uploads are
 * 1.5-3 MB PNGs, so visitors get a small WebP made to fit; if that can't be made, the original.
 */
export default function CmsImage({
  src,
  alt,
  sizes,
  className,
  priority,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const [original, setOriginal] = useState(false);
  // next/image refuses hosts that next.config.js doesn't list
  const known = /^https:\/\/(pub-c140e4fa124a41a6b58ef5638192bafc\.r2\.dev|(api\.)?buzingbee\.com)\//.test(src);
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={original || !known}
      onError={() => setOriginal(true)}
      className={className}
    />
  );
}
