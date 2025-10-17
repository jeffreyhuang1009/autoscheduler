import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Welcome to AutoScheduler</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <p className="text-gray-600 mb-4">
          Your intelligent personal secretary and auto-scheduler
        </p>
        
        <div className="flex space-x-4">
          <Link 
            href="/calendar" 
            className="btn btn-primary"
          >
            Go to Calendar
          </Link>
          <Link 
            href="/dashboard" 
            className="btn btn-secondary"
          >
            View Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
} 