'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';

export default function ChatSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div 
      className={`
        bg-white border-l border-gray-200 transition-all duration-300 ease-in-out
        ${collapsed ? 'w-16' : 'w-80'}
        flex flex-col h-full max-h-full
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        {!collapsed && (
          <h2 className="text-lg font-semibold text-gray-900">Assistant</h2>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-md hover:bg-gray-100 transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5 text-gray-600" />
          ) : (
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          )}
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-4">
        {!collapsed ? (
          <div className="space-y-4">
            {/* Placeholder for messages */}
            <div className="text-center text-gray-500 text-sm">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p>No messages yet</p>
              <p className="text-xs">Start a conversation with your AI assistant</p>
            </div>
          </div>
        ) : (
          <div className="flex justify-center pt-4">
            <MessageSquare className="w-6 h-6 text-gray-400" />
          </div>
        )}
      </div>

      {/* Input Area */}
      {!collapsed && (
        <div className="p-3 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Type your message..."
              className="flex-1 min-w-0 px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
            />
            <button className="px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors flex-shrink-0">
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
} 