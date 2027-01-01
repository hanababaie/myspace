import { ShieldAlert } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthLink } from '@/components/auth/parts';
export function MfaPage() {
  return <AuthLayout icon={ShieldAlert} title="Two-factor authentication" subtitle="Multi-factor authentication has not been configured for this project yet."><AuthLink to="/settings" className="block text-center text-sm font-medium text-primary hover:underline">Return to MySpace</AuthLink></AuthLayout>;
}
