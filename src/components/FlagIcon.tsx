import {
  AE,
  AU,
  BR,
  CA,
  CH,
  CL,
  CN,
  CO,
  CZ,
  DK,
  EU,
  GB,
  HK,
  HU,
  ID,
  IL,
  IN,
  JP,
  KR,
  MO,
  MX,
  MY,
  NO,
  NZ,
  PH,
  PL,
  RU,
  SA,
  SE,
  SG,
  TH,
  TR,
  TW,
  US,
  VN,
  ZA,
} from 'country-flag-icons/react/3x2';

type FlagSvg = typeof CN;

const FLAG_COMPONENTS: Record<string, FlagSvg> = {
  AE,
  AU,
  BR,
  CA,
  CH,
  CL,
  CN,
  CO,
  CZ,
  DK,
  EU,
  GB,
  HK,
  HU,
  ID,
  IL,
  IN,
  JP,
  KR,
  MO,
  MX,
  MY,
  NO,
  NZ,
  PH,
  PL,
  RU,
  SA,
  SE,
  SG,
  TH,
  TR,
  TW,
  US,
  VN,
  ZA,
};

interface FlagIconProps {
  flagCode: string;
  title?: string;
  size?: 'md' | 'sm';
}

export function FlagIcon({ flagCode, title, size = 'md' }: FlagIconProps) {
  const SvgFlag = FLAG_COMPONENTS[flagCode];
  return (
    <span
      className={`flag-frame flag-frame--${size}`}
      aria-hidden="true"
      title={title}
    >
      {SvgFlag ? (
        <SvgFlag className="flag-svg" />
      ) : (
        <span className="flag-fallback">{flagCode}</span>
      )}
    </span>
  );
}
