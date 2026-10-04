import { useState, useRef, useEffect } from 'react';
import { aiMockResponses, aiQuickActions } from '../../data/aiResponses';
import { useAuth } from '../../context/AuthContext';
import { useMockData } from '../../context/MockDataContext';
import { answerAppointmentQuestion } from '../../utils/appointmentAiHelpers';
import ChatMessage from '../../components/ChatMessage';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { Send } from 'lucide-react';

const initialMessages = [
  { role: 'assistant', text: 'Hello! I am MediAssist AI. I can help with appointments, prescriptions, reports, and general hospital information based on your records.', time: '9:00 AM' },
  { role: 'user', text: 'When is my next appointment?', time: '9:01 AM' },
  { role: 'assistant', text: aiMockResponses['when is my next appointment'], time: '9:01 AM' },
];

export default function AIAssistant() {
  const { user } = useAuth();
  const { appointments } = useMockData();
  const patientKey = user?.id || 'pat-1';

  const getResponse = (text) => {
    const aptAnswer = answerAppointmentQuestion(text, patientKey, appointments);
    if (aptAnswer) return aptAnswer;
    const key = text.toLowerCase().trim();
    for (const [k, v] of Object.entries(aiMockResponses)) {
      if (key.includes(k)) return v;
    }
    return aiMockResponses.default;
  };

  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const send = (text) => {
    if (!text.trim()) return;
    const time = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    setMessages((m) => [...m, { role: 'user', text, time }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      setMessages((m) => [...m, { role: 'assistant', text: getResponse(text), time }]);
      setTyping(false);
    }, 900);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">MediAssist AI</h2>
        <p className="text-sm text-slate-500">Your hospital information and care assistant</p>
      </div>
      <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        MediAssist AI provides general information and assistance based on your hospital records. It does not replace professional medical advice or independently prescribe medicines.
      </p>
      <Card className="flex h-[55vh] flex-col !p-0">
        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4">
          {messages.map((msg, i) => (
            <ChatMessage key={i} message={msg} />
          ))}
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
                onClick={() => send(q)}
                className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100"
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
              placeholder="Type your question..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
            <Button type="submit" aria-label="Send">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
