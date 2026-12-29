import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/BrandLogo';
import { getReturnPath } from '@/lib/returnTo';
import { DEMO_OTP } from '@/domain/config';
import styles from './login.module.css';

/**
 * One sign-in / sign-up entry for every role (buyer, shopkeeper, delivery
 * partner). The role comes from the phone number after OTP, never from a
 * role picker. Admin staff use /admin/login.
 */
export default function LoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const signup = searchParams.get('mode') === 'signup';
  const returnTo = getReturnPath(location.state, location.search);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const modeHref = (nextSignup: boolean) => {
    const next = new URLSearchParams(location.search);
    if (nextSignup) next.set('mode', 'signup');
    else next.delete('mode');
    const query = next.toString();
    return { pathname: '/login', search: query ? `?${query}` : '', state: location.state };
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const digits = phone.replace(/\s/g, '');
    if (signup && !name.trim()) {
      setError(t('auth.nameError'));
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      setError(t('auth.phoneError'));
      return;
    }
    setError('');
    navigate('/login/otp', {
      state: {
        phone: digits,
        returnTo,
        ...(signup ? { name: name.trim(), isNew: true } : {}),
      },
    });
  };

  return (
    <main className={`u-container ${styles.page}`}>
      <div className={styles.hero}>
        <div className={styles.copy}>
          <span className={styles.brand}><BrandLogo size="sm" /></span>
          <h1 className={styles.title}>
            {signup ? t('auth.signupHeading') : t('route.login')}
          </h1>
          <p className={styles.intro}>
            {signup ? t('auth.signupIntro') : t('auth.signinIntro')}
          </p>
          {signup ? <p className={styles.offer}>{t('auth.offerNote')}</p> : null}
          <p className={styles.note}>{t('auth.oneAccountNote')}</p>
        </div>

        <div className={styles.tile}>
          <div className={styles.card}>
            <nav className={styles.tabs} aria-label={t('route.login')}>
              <Link
                to={modeHref(false)}
                aria-current={!signup ? 'page' : undefined}
                className={`${styles.tab} ${!signup ? styles.tabActive : ''}`}
              >
                {t('auth.tabSignIn')}
              </Link>
              <Link
                to={modeHref(true)}
                aria-current={signup ? 'page' : undefined}
                className={`${styles.tab} ${signup ? styles.tabActive : ''}`}
              >
                {t('auth.tabSignUp')}
              </Link>
            </nav>

            <form onSubmit={submit} className={styles.form} noValidate>
              {signup ? (
                <Input
                  label={t('auth.nameLabel')}
                  autoComplete="name"
                  value={name}
                  error={error === t('auth.nameError') ? error : undefined}
                  onChange={(event) => { setName(event.target.value); setError(''); }}
                />
              ) : null}

              <div className={styles.phoneRow}>
                <span className={styles.prefix} aria-hidden="true">+91</span>
                <Input
                  label={t('auth.phoneLabel')}
                  hint={t('auth.phoneHint')}
                  error={error === t('auth.phoneError') ? error : undefined}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value.replace(/[^\d\s]/g, ''));
                    setError('');
                  }}
                />
              </div>

              <Button type="submit" size="lg" fullWidth>
                {signup ? t('auth.createAccount') : t('auth.sendCode')}
              </Button>
            </form>

            {import.meta.env.VITE_DEMO === 'true' ? (
              <p className={styles.note}>{t('auth.demoCode', { code: DEMO_OTP })}</p>
            ) : null}

            <p className={styles.switch}>
              <Link className={styles.link} to={modeHref(!signup)}>
                {signup ? t('auth.switchToSignin') : t('auth.switchToSignup')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
