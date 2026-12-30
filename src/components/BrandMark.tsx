interface BrandMarkProps {
  size?: 'sm' | 'md';
  showText?: boolean;
}

export function BrandMark({ size = 'md', showText = true }: BrandMarkProps) {
  if (!showText) {
    const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
    return (
      <img
        src={import.meta.env.BASE_URL + 'assets/hynnedu-icon.png'}
        alt="HYNNEDU"
        className={`${iconSize} object-contain shrink-0 select-none`}
      />
    );
  }

  const logoHeight = size === 'sm' ? 'h-7' : 'h-8';
  return (
    <span className="inline-flex items-center shrink-0 select-none">
      <img
        src={import.meta.env.BASE_URL + 'assets/hynnedu-logo.png'}
        alt="HYNNEDU"
        className={`${logoHeight} w-auto object-contain shrink-0`}
      />
    </span>
  );
}
