export function getImageUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;

  // Absolute URL হলে সরাসরি return
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    return imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;
  }

  // API URL থেকে /api/v1 বাদ দেওয়া
  const origin = apiUrl.replace(/\/api\/v\d*\/?$/i, "").replace(/\/$/, "");

  const normalizedPath = imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;

  return `${origin}${normalizedPath}`;
}
