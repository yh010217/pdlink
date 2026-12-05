import { useState, type FormEvent } from 'react';
import { login } from '@/entities/user';
import { errorMessage } from '@/shared/api';
import { Button, FormError } from '@/shared/ui';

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
        <span>아이디</span>
        <input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          autoComplete="username"
          required
          autoFocus
        />
      </label>
      <label className="form-field">
        <span>비밀번호</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <FormError message={error} />}
      <Button type="submit" variant="brand" disabled={submitting}>
        {submitting ? '로그인 중…' : '로그인'}
      </Button>
    </form>
  );
}
