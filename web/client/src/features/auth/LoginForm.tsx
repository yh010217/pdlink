import { useState, type FormEvent } from 'react';
import { login } from '@/entities/user';
import { errorMessage } from '@/shared/api';

interface LoginFormProps {
  onSuccess: () => void;
  initialLoginId?: string;
}

export function LoginForm({ onSuccess, initialLoginId = '' }: LoginFormProps) {
  const [loginId, setLoginId] = useState(initialLoginId);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(loginId.trim(), password);
      onSuccess();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="form-field">
        아이디
        <input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          autoComplete="username"
          required
          autoFocus
        />
      </label>
      <label className="form-field">
        비밀번호
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <p className="form-error">{error}</p>}
      <button type="submit" className="btn btn--primary" disabled={submitting}>
        {submitting ? '로그인 중…' : '로그인'}
      </button>
    </form>
  );
}
