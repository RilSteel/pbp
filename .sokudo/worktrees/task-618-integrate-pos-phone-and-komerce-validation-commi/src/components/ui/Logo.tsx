function FullLogoImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- logo lokal statis di public/, tanpa optimasi dibutuhkan
  return <img src={src} alt={alt} className={className} />;
}

export function LogoFull({ className = "" }: { className?: string }) {
  return (
    <>
      <FullLogoImage
        src="/fhreiz_fragrance_logo_light.webp"
        alt="Fragrance de la Vie"
        className={`${className} dark:hidden`}
      />
      <FullLogoImage
        src="/fhreiz_fragrance_logo_dark.webp"
        alt="Fragrance de la Vie"
        className={`${className} hidden dark:block`}
      />
    </>
  );
}

export function LogoIcon({ className = "" }: { className?: string }) {
  return (
    <>
      <FullLogoImage
        src="/fhreiz_fragrance_icon_light.webp"
        alt="Fragrance de la Vie"
        className={`${className} dark:hidden`}
      />
      <FullLogoImage
        src="/fhreiz_fragrance_icon_dark.webp"
        alt="Fragrance de la Vie"
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
