import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useIsLoggedIn } from '@/entities/user';
import { LoginForm, SignUpForm } from '@/features/auth';
import { postToParent } from '@/shared/lib';
import { toast } from '@/shared/ui';

/** 로그인 / 회원가입 (T1-14). 로그인 후 ?redirect= 경로로 돌아간다 (딥링크 유지, C-22). */
export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isLoggedIn = useIsLoggedIn();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [lastLoginId, setLastLoginId] = useState('');

  const redirect = safeRedirect(searchParams.get('redirect'));

  // iframe(embed)에서 로그인이 필요하면 부모(IDE 익스텐션)에게 알린다 → 부모가 setToken으로 토큰을 줄 수 있음
  useEffect(() => {
    if (!isLoggedIn) postToParent({ type: 'loginRequired' });
  }, [isLoggedIn]);

  if (isLoggedIn) {
    return <Navigate to={redirect} replace />;
  }

  return (
    <section className="auth-page">
      <h1 className="auth-brand">
        <img src={`${import.meta.env.BASE_URL}devpbara-logo.svg`} width={48} height={48} alt="" />
        <span>
          뎁피바라 <small>DEV-P-BARA</small>
        </span>
      </h1>
      <div className="auth-card">
        <div className="segmented segmented--full">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
          >
            로그인
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => setMode('signup')}
          >
            회원가입
          </button>
        </div>
        {mode === 'login' ? (
          <LoginForm
            key={lastLoginId}
            initialLoginId={lastLoginId}
            onSuccess={() => navigate(redirect, { replace: true })}
          />
        ) : (
          <SignUpForm
            onSuccess={(loginId) => {
              toast('가입했습니다. 로그인하세요.');
              setLastLoginId(loginId);
              setMode('login');
            }}
          />
        )}
      </div>
    </section>
  );
}

/** 외부 URL로 튕기지 않게 앱 내부 경로만 허용 */
function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login'))
    return '/';
  return value;
}
