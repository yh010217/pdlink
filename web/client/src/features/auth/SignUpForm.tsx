import { useState, type FormEvent } from 'react';
import { signUp } from '@/entities/user';
import { errorMessage } from '@/shared/api';

interface SignUpFormProps {
  /** 가입 성공 → 로그인 화면으로 (아이디 전달) */
  onSuccess: (loginId: string) => void;
}

/** 회원가입 (C-21). 가입 즉시 로그인 가능 — 관리자 승인은 현재 강제하지 않음. */
export function SignUpForm({ onSuccess }: SignUpFormProps) {
  const [loginId, setLoginId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signUp(loginId.trim(), password, displayName.trim());
      onSuccess(loginId.trim());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="form-field">
        아이디 <small>영문/숫자/._- 4~50자</small>
        <input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          autoComplete="username"
          required
          autoFocus
        />
      </label>
      <label className="form-field">
        이름
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={50}
          required
        />
      </label>
      <label className="form-field">
        비밀번호 <small>8자 이상</small>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
      </label>
      <label className="form-field">
        비밀번호 확인
        <input
          type="password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          autoComplete="new-password"
          required
        />
      </label>
      {error && <p className="form-error">{error}</p>}
      <button type="submit" className="btn btn--primary" disabled={submitting}>
        {submitting ? '가입 중…' : '가입하기'}
      </button>
    </form>
  );
}
