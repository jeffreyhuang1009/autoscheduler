'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

export default function AuthForm() {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [isSigningUp, setIsSigningUp] = useState(false);
	const [isForgotPassword, setIsForgotPassword] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			if (isForgotPassword) {
				// send password reset email
				const { data, error } = await supabase.auth.resetPasswordForEmail(email);
				if (error) throw error;
				toast.success('If an account exists, a password reset email has been sent.');
				return;
			} else if (isSigningUp) {
				const { data, error } = await supabase.auth.signUp({ email, password });
				if (error) throw error;
				// If Supabase requires email confirmation, session will be null
				if (data?.user && !data?.session) {
					toast.success('Account created — check your email to confirm your address.');
				} else {
					toast.success('Account created and signed in.');
				}
			} else {
				const { data, error } = await supabase.auth.signInWithPassword({ email, password });
				if (error) throw error;
				toast.success('Signed in successfully.');
			}
		} catch (err: any) {
			setError(err?.message ?? 'Authentication error');
			toast.error(err?.message ?? 'Authentication error');
		} finally {
			setLoading(false);
		}
	}

	async function handleGoogle() {
		setLoading(true);
		setError(null);
		try {
			toast('Redirecting to Google…');
			await supabase.auth.signInWithOAuth({ provider: 'google' });
		} catch (err: any) {
			setError(err?.message ?? 'OAuth error');
			toast.error(err?.message ?? 'OAuth error');
		} finally {
			setLoading(false);
		}
	}

	return (
		<div className="text-center max-w-md w-full">
			<h1 className="text-2xl font-bold mb-4">Welcome to AutoScheduler</h1>
			<p className="text-gray-600 mb-6">Sign in to access your calendar</p>

			<form onSubmit={handleSubmit} className="space-y-4 text-left">
				<label className="block">
					<span className="text-sm text-gray-700">Email</span>
					<input
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						className="mt-1 block w-full rounded-md border-gray-200 shadow-sm"
						required
					/>
				</label>

				{!isForgotPassword && (
					<label className="block">
						<span className="text-sm text-gray-700">Password</span>
						<input
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className="mt-1 block w-full rounded-md border-gray-200 shadow-sm"
							required
						/>
					</label>
				)}

				{error && <div className="text-red-600 text-sm">{error}</div>}

				<div className="flex items-center justify-between">
					<button
						type="submit"
						className="bg-blue-600 text-white px-4 py-2 rounded-md"
						disabled={loading}
					>
						{isForgotPassword ? 'Send reset email' : isSigningUp ? 'Create account' : 'Sign in'}
					</button>

					<div className="space-x-4">
						<button
							type="button"
							onClick={() => setIsSigningUp(!isSigningUp)}
							className="text-sm text-gray-600 underline"
						>
							{isSigningUp ? 'Have an account? Sign in' : "Don't have an account? Create one"}
						</button>

						<button
							type="button"
							onClick={() => setIsForgotPassword(!isForgotPassword)}
							className="text-sm text-gray-600 underline"
						>
							{isForgotPassword ? 'Back to sign in' : 'Forgot password?'}
						</button>
					</div>
				</div>

				<div className="mt-4">
					<button
						type="button"
						onClick={handleGoogle}
						className="w-full border px-4 py-2 rounded-md"
					>
						Continue with Google
					</button>
				</div>
			</form>
		</div>
	);
}


