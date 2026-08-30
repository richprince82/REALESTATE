import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Loader2, Sparkles } from 'lucide-react';
import { functions } from '../firebase';
import { httpsCallable } from 'firebase/functions';

type Message = { id: string; text: string; sender: 'user' | 'bot' };

const SUGGESTIONS = [
  'Are there any houses available?',
  'What is the most affordable listing?',
  'Show me homes in Beverly Hills',
];

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: 'Good day. I am the MOVEXA assistant — I can tell you about our current portfolio straight from the listings. Ask me what is available, by area, budget, or amenity.',
      sender: 'bot',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (text?: string) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg || isTyping) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, text: userMsg, sender: 'user' }]);
    setIsTyping(true);

    try {
      const chatEndpoint = httpsCallable(functions, 'chatbotEndpoint');
      const response = await chatEndpoint({ message: userMsg }) as { data: { reply: string } };
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, text: response.data.reply, sender: 'bot' },
      ]);
    } catch (error) {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : 'I could not reach the listings just now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}-err`,
          text: `⚠ ${msg}`,
          sender: 'bot',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Launcher */}
      <motion.button
        className="fixed bottom-6 right-6 p-4 rounded-full bg-brand-dark text-white shadow-2xl z-50 hover:bg-brand-accent transition-colors"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen(true)}
        aria-label="Open chat assistant"
      >
        <MessageSquare size={24} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-24 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-96 h-[520px] max-h-[70vh] glass-dark rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden border border-white/10"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-brand-dark shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-brand-accent/20">
                  <Sparkles size={18} className="text-brand-accent" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-white text-lg leading-none">MOVEXA Assistant</h3>
                  <p className="text-white/50 text-[11px] mt-1">Answers from live listings</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/50 hover:text-white transition-colors" aria-label="Close chat">
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-brand-surface/90">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.sender === 'user'
                        ? 'bg-brand-accent text-white rounded-br-none'
                        : 'bg-white/10 text-white/90 rounded-bl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/10 text-white rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2">
                    <Loader2 size={15} className="animate-spin text-brand-accent" />
                    <span className="text-xs text-white/50">Consulting the portfolio…</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {messages.length <= 2 && (
              <div className="px-4 pb-2 bg-brand-surface/90 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    className="text-xs text-brand-accent bg-brand-accent/10 border border-brand-accent/30 rounded-full px-3 py-1.5 hover:bg-brand-accent/20 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-4 bg-brand-dark border-t border-white/10 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about properties…"
                  className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-white text-sm focus:outline-none focus:border-brand-accent transition-colors placeholder:text-white/30"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="p-2.5 rounded-full bg-brand-accent text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brand-accent/85 transition-colors"
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
