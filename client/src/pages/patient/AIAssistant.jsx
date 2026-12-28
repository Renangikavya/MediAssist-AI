import { useState, useRef, useEffect } from 'react';
import { aiQuickActions } from '../../data/aiResponses';
import { sendPatientChatMessage } from '../../services/aiService';
import ChatMessage from '../../components/ChatMessage';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { Send } from 'lucide-react';

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || typing) return;
    const time = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    setMessages((previous) => [...previous, { role: 'user', text: message, time }]);
    setInput('');
    setError('');
    setTyping(true);
    try {
      const history = messages.slice(-8).map(({ role, text: content }) => ({ role, content }));
      const reply = await sendPatientChatMessage(message, history);
      const responseTime = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      setMessages((previous) => [...previous, { role: 'assistant', text: reply, time: responseTime }]);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Unable to reach the assistant right now. Please try again later.');
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">MediAssist AI</h2>
        <p className="text-sm text-slate-500">A hospital information assistant using only relevant details from your records</p>
      </div>
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        MediAssist AI does not diagnose, interpret test results, or prescribe or change medicines. Your message, recent chat history, and only relevant appointment, prescription, or report-status details may be sent to the configured AI provider. Do not use this chat for emergencies; contact urgent medical care.
      </p>
      <Card className="flex h-[55vh] flex-col !p-0">
        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4">
          {messages.length === 0 && !typing && (
            <p className="rounded-xl bg-white p-4 text-sm text-slate-500 shadow-sm ring-1 ring-slate-100">
              Choose a suggested question or type your own to get started.
            </p>
          )}
          {messages.map((msg, i) => (
            <ChatMessage key={i} message={msg} />
          ))}
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {typing && (
            <p className="text-sm text-slate-400">MediAssist AI is typing...</p>
          )}
          <div ref={bottomRef} />
        </div>
        <div className="border-t border-slate-100 p-3">
          <div className="mb-2 flex flex-wrap gap-2">
            {aiQuickActions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={typing}
                onClick={() => send(q)}
                className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1200}
              placeholder="Type your question..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
            <Button type="submit" aria-label="Send" disabled={typing || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
