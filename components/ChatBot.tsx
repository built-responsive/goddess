import React, { useState, useRef, useEffect } from 'react';
import { Chat } from '@google/genai';
import { Send, Bot, User } from 'lucide-react';
import type { ChatMessage } from '../types';
import { getChatBotModel } from '../services/geminiService';

const ChatBot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useLiteModel, setUseLiteModel] = useState(true);
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const crimson = "#dc143c";

  useEffect(() => {
    chatRef.current = getChatBotModel(useLiteModel);
  }, [useLiteModel]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        throw new Error('Chat session not initialized.');
      }
      const stream = await chatRef.current.sendMessageStream({ message: input });
      
      let modelResponse = '';
      const modelMessageId = Date.now().toString() + '-model';
      
      setMessages((prev) => [
        ...prev,
        { id: modelMessageId, role: 'model', text: '' },
      ]);

      for await (const chunk of stream) {
        modelResponse += chunk.text;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === modelMessageId ? { ...msg, text: modelResponse } : msg
          )
        );
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: 'model', text: 'Sorry, something went wrong.' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black rounded-lg border" style={{borderColor: crimson}}>
      <div className="p-4 border-b flex justify-between items-center" style={{borderColor: crimson}}>
        <h2 className="text-xl font-bold" style={{color: crimson}}>Chat Assistant</h2>
        <div className="flex items-center space-x-2">
            <span className={`text-xs font-medium ${!useLiteModel ? 'text-crimson' : 'text-gray-400'}`} style={{color: !useLiteModel ? crimson : ''}}>Flash</span>
            <label htmlFor="model-toggle" className="flex items-center cursor-pointer">
                <div className="relative">
                    <input type="checkbox" id="model-toggle" className="sr-only" checked={useLiteModel} onChange={() => setUseLiteModel(!useLiteModel)} />
                    <div className="block bg-gray-600 w-10 h-6 rounded-full"></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition ${useLiteModel ? 'transform translate-x-full' : ''}`} style={{backgroundColor: useLiteModel ? crimson : 'white'}}></div>
                </div>
            </label>
            <span className={`text-xs font-medium ${useLiteModel ? 'text-crimson' : 'text-gray-400'}`} style={{color: useLiteModel ? crimson : ''}}>Flash-Lite</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'model' && (
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{backgroundColor: crimson}}>
                <Bot className="w-6 h-6 text-white" />
              </div>
            )}
            <div className={`max-w-lg p-4 rounded-xl shadow-md text-white ${msg.role === 'user' ? 'bg-neutral-700 rounded-br-none' : 'bg-neutral-800 rounded-bl-none'}`}>
              <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
            </div>
             {msg.role === 'user' && (
              <div className="w-10 h-10 rounded-full bg-neutral-700 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-white" />
              </div>
            )}
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-start gap-4 justify-start">
             <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{backgroundColor: crimson}}>
                <Bot className="w-6 h-6 text-white" />
              </div>
            <div className="max-w-lg p-4 rounded-xl shadow-md bg-neutral-800 text-gray-200 rounded-bl-none">
                <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{backgroundColor: crimson}}></div>
                    <div className="w-2 h-2 rounded-full animate-pulse delay-75" style={{backgroundColor: crimson}}></div>
                    <div className="w-2 h-2 rounded-full animate-pulse delay-150" style={{backgroundColor: crimson}}></div>
                </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 border-t" style={{borderColor: crimson}}>
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Ask anything..."
            className="w-full bg-neutral-900 text-gray-200 rounded-lg p-3 pr-20 focus:outline-none focus:ring-2"
            style={{borderColor: crimson, "--tw-ring-color": crimson} as React.CSSProperties}
            disabled={isLoading}
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white p-2 rounded-md hover:bg-opacity-80 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
            style={{backgroundColor: crimson}}
          >
            {isLoading ? (
               <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
            ) : (
                <Send size={20} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatBot;
