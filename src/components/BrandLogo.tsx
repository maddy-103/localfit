import { useI18n } from '@/i18n';
import { cx } from '@/lib/cx';
import styles from './BrandLogo.module.css';

interface BrandLogoProps {
  /** Size tuned for page eyebrows, chrome headers and auth panels. */
  size?: 'sm' | 'md' | 'lg';
  /** High-contrast version for dark surfaces such as the footer. */
  onDark?: boolean;
  className?: string;
}

/** The DressNow mark and wordmark, used in every brand slot. */
export function BrandLogo({ size = 'md', onDark = false, className }: BrandLogoProps) {
  const { t } = useI18n();

  return (
    <img
      className={cx(styles.logo, styles[size], className)}
      src={`${import.meta.env.BASE_URL}dressnow-logo${onDark ? '-light' : ''}.svg`}
      alt={t('app.name')}
      width={size === 'sm' ? 87 : size === 'md' ? 147 : 165}
      height={size === 'sm' ? 38 : size === 'md' ? 64 : 72}
      decoding="async"
    />
  );
}
