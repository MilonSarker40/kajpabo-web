"use client";

import { useState } from "react";
import { BriefcaseBusiness, ImageOff } from "lucide-react";

interface SkillServiceThumbnailProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

interface ThumbnailImageProps {
  src: string;
  alt: string;
  className: string;
  loading: "lazy" | "eager";
}

function ThumbnailFallback({
  alt,
  failed = false,
}: {
  alt: string;
  failed?: boolean;
}) {
  const Icon = failed ? ImageOff : BriefcaseBusiness;

  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt ? `${alt} — image unavailable` : undefined}
      aria-hidden={!alt || undefined}
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 via-violet-100 to-blue-100"
    >
      <Icon
        aria-hidden="true"
        className="size-12 text-indigo-300 sm:size-14"
        strokeWidth={1.5}
      />
    </div>
  );
}

// Local error state belongs to a single image URL.
// Changing the key remounts only the image, resetting any previous error.
function ThumbnailImage({ src, alt, className, loading }: ThumbnailImageProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {!src || imageError ? (
        <ThumbnailFallback alt={alt} failed={imageError} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          onError={() => setImageError(true)}
        />
      )}
    </div>
  );
}

export default function SkillServiceThumbnail({
  src,
  alt,
  className = "",
  loading = "lazy",
}: SkillServiceThumbnailProps) {
  const imageUrl = src?.trim() || "";

  return (
    <ThumbnailImage
      key={imageUrl}
      src={imageUrl}
      alt={alt}
      className={className}
      loading={loading}
    />
  );
}
