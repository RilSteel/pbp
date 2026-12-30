export const PROFILE_IMAGE_PUBLIC_ID = "avatar";

export function getProfileImageFolder(userId: string): string {
  return `vie-fragrance/profiles/${encodeURIComponent(userId)}`;
}

export function isOwnProfileImageUrl(raw: string, userId: string, cloudName: string | undefined): boolean {
  if (!cloudName || raw.length > 2048) return false;
  try {
    const url = new URL(raw);
    if (url.origin !== "https://res.cloudinary.com" || url.username || url.password || url.search || url.hash) {
      return false;
    }
    const prefix = `/${cloudName}/image/upload/`;
    if (!url.pathname.startsWith(prefix)) return false;
    const path = url.pathname.slice(prefix.length);
    const version = /^v[0-9]+\//.exec(path);
    if (!version) return false;
    const asset = path.slice(version[0].length);
    const ownAsset = `${getProfileImageFolder(userId)}/${PROFILE_IMAGE_PUBLIC_ID}.`;
    return asset.startsWith(ownAsset) && /^(jpg|jpeg|png|webp)$/.test(asset.slice(ownAsset.length));
  } catch {
    return false;
  }
}
