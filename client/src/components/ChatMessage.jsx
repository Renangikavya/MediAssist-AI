import { Bot, User } from 'lucide-react';

export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          isUser ? 'bg-primary-100 text-primary-700' : 'bg-accent-100 text-accent-700'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div className={`max-w-[85%] ${isUser ? 'text-right' : ''}`}>
        <div
          className={`inline-block rounded-2xl px-4 py-2.5 text-sm ${
            isUser ? 'rounded-tr-md bg-primary-600 text-white' : 'rounded-tl-md bg-white text-slate-700 shadow-sm ring-1 ring-slate-100'
          }`}
        >
          {message.text}
        </div>
        {message.time && <p className="mt-1 text-xs text-slate-400">{message.time}</p>}
      </div>
    </div>
  );
}
