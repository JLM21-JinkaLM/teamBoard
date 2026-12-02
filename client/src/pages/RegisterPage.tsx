import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/app/hooks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { credentialsReceived } from '@/features/auth/authSlice';
import { cn, errorMessage } from '@/lib/utils';
import { useRegisterMutation } from '@/services/api';

interface Errors {
  name?: string;
  email?: string;
  password?: string;
}

function validate(name: string, email: string, password: string): Errors {
  const errors: Errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email';
  if (password.length < 8) errors.password = 'Use at least 8 characters';
  return errors;
}

function passwordStrength(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) score++;
  return score;
}

export default function RegisterPage() {
  const [register, { isLoading }] = useRegisterMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const errors = touched ? validate(name, email, password) : {};
  const strength = passwordStrength(password);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (Object.keys(validate(name, email, password)).length) return;
    try {
      const res = await register({ name: name.trim(), email, password }).unwrap();
      dispatch(credentialsReceived(res));
      toast.success('Account created. Welcome to TeamBoard!');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, 'Could not create the account'));
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        <>
          Already have one?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-500 dark:text-brand-400">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
            {serverError}
          </div>
        )}
        <Input label="Full name" autoComplete="name" placeholder="Priya Sharma" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoFocus />
        <Input label="Work email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          {password && (
            <div className="mt-2 flex gap-1" aria-label={`Password strength ${strength} of 4`}>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cn(
                    'h-1 flex-1 rounded-full transition-colors',
                    i < strength
                      ? ['bg-rose-500', 'bg-orange-500', 'bg-amber-400', 'bg-emerald-500'][strength - 1]
                      : 'bg-slate-200 dark:bg-slate-700',
                  )}
                />
              ))}
            </div>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>
          Create account
        </Button>
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">Free forever for small teams. No credit card needed.</p>
      </form>
    </AuthLayout>
  );
}
