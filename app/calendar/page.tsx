import Calendar from '@/components/Calendar';

export default function CalendarPage() {
  return (
    <div className="h-full min-h-0 flex flex-col">
      <div className="flex items-center justify-between px-6 pt-6 pb-4 flex-shrink-0">
        <h1 className="text-3xl font-bold text-gray-900">Calendar</h1>
      </div>
      
      <div className="flex-1 min-h-0 bg-white rounded-lg shadow-sm border border-gray-200 mx-6 mb-6 overflow-hidden">
        <Calendar />
      </div>
    </div>
  );
} 