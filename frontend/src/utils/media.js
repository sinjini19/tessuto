export function getProductMedia(product) {
  if (!product) return [];

  if (Array.isArray(product.media) && product.media.length > 0) {
    return product.media
      .map((item) => ({
        type: item.type === "video" ? "video" : "image",
        url: item.url,
        alt: item.alt || product.name
      }))
      .filter((item) => item.url);
  }

  if (Array.isArray(product.images)) {
    return product.images
      .filter(Boolean)
      .map((url) => ({ type: "image", url, alt: product.name }));
  }

  return [];
}

export function getPrimaryMedia(product) {
  const media = getProductMedia(product);
  return media[0] || null;
}

export function getPrimaryImage(product) {
  const media = getProductMedia(product);
  const image = media.find((item) => item.type === "image");
  return image?.url || "https://placehold.co/900x1200?text=Tessuto";
}

export function isVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || String(url).startsWith("data:video/");
}