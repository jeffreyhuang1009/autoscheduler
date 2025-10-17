import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import ChatSidebar from '@/components/ChatSidebar';
import LabelsSidebar from '@/components/LabelsSidebar';
import Navigation from '@/components/Navigation';
import UserMenu from '@/components/UserMenu';
import AuthWrapper from '@/components/AuthWrapper';
import AppToaster from '@/components/Toaster';

export const metadata: Metadata = {
  title: 'AutoScheduler - Personal Secretary',
  description: 'Your intelligent personal secretary and auto-scheduler',
  keywords: ['scheduler', 'calendar', 'productivity', 'personal assistant'],
  authors: [{ name: 'AutoScheduler Team' }],
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <div className="flex flex-col h-screen">
          {/* Top Navigation Bar */}
          <nav className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-8">
                <Link 
                  href="/" 
                  className="text-xl font-bold text-gray-900 hover:text-primary-600 transition-colors"
                >
                  AutoScheduler
                </Link>
                <Navigation />
              </div>
              <div className="flex items-center space-x-4">
                <UserMenu />
              </div>
            </div>
          </nav>

          {/* Main Content Area */}
          <AuthWrapper>
            <div className="flex flex-1 overflow-hidden">
              {/* Labels Sidebar (left) */}
              <LabelsSidebar />

              {/* Main Content */}
              <main className="flex-1 overflow-auto p-6">
                {children}
              </main>

              {/* Chat Sidebar (right) */}
              <ChatSidebar />
            </div>
          </AuthWrapper>
          <AppToaster />
        </div>
      </body>
    </html>
  );
} 