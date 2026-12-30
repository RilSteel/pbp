export function cldUrl(url: string | null | undefined, width = 400): string {
  if (!url) return "";
  if (!url.includes("res.cloudinary.com")) return url;

  const marker = "/image/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const after = url.slice(idx + marker.length);
  const [head, ...rest] = after.split("/");

  const isVersion = /^v\d+/.test(head);
  const params = `w_${width},q_auto,f_auto`;
  const merged = !isVersion && head ? `${head},${params}` : params;

  const tail = isVersion ? `${head}${rest.length ? "/" + rest.join("/") : ""}` : rest.join("/");
  return `${url.slice(0, idx + marker.length)}${merged}/${tail}`;
}
