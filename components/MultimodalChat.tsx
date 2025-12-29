import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Chat } from '@google/genai';
import { Send, Bot, User, Mic, Volume2, Code, Loader2 } from 'lucide-react';
import type { ChatMessage } from '../types';
import { getChatBotModel } from '../services/geminiService';
import { mcpRelay } from '../services/mcpRelayService';
import MarkdownRenderer from './MarkdownRenderer';

interface MultimodalMessage extends ChatMessage {
  audio?: string; // 'browser-tts' marker or base64 audio data
  images?: string[]; // base64 image data
  html?: string;
  type?: 'text' | 'audio' | 'image' | 'mixed';
  autoPlay?: boolean;
}

const MultimodalChat: React.FC = () => {
  const [messages, setMessages] = useState<MultimodalMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useLiteModel, setUseLiteModel] = useState(true);
  const [enableTTS, setEnableTTS] = useState(true);
  const [enableMCP, setEnableMCP] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Aoede');
  const [isRecording, setIsRecording] = useState(false);
  
  const chatRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const liveSessionRef = useRef<any>(null);
  
  const crimson = "#dc143c";
  const voices = ['Aoede', 'Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'];

  // Load browser voices
  useEffect(() => {
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    chatRef.current = getChatBotModel(useLiteModel);
    
    return () => {
      stopRecording();
      window.speechSynthesis.cancel(); // Stop any ongoing TTS
    };
  }, [useLiteModel]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  // Generate TTS for text response using browser SpeechSynthesis as fallback
  // Note: Gemini 2.0 TTS requires specific API setup - using browser TTS for now
  const generateTTS = useCallback(async (text: string): Promise<string | null> => {
    if (!enableTTS || !text.trim()) return null;

    try {
      // Use browser's built-in speech synthesis for reliable TTS
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Map voice names to browser voices
      const voices = window.speechSynthesis.getVoices();
      const voiceMap: Record<string, string> = {
        'Aoede': 'female',
        'Kore': 'female', 
        'Puck': 'male',
        'Charon': 'male',
        'Zephyr': 'male',
        'Fenrir': 'male'
      };
      
      const preferredGender = voiceMap[selectedVoice] || 'female';
      const matchingVoice = voices.find(v => 
        v.lang.startsWith('en') && v.name.toLowerCase().includes(preferredGender)
      ) || voices.find(v => v.lang.startsWith('en')) || voices[0];
      
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      
      utterance.rate = 1.0;
      utterance.pitch = preferredGender === 'female' ? 1.1 : 0.9;
      
      window.speechSynthesis.speak(utterance);
      
      // Return a marker that TTS was triggered (browser handles audio)
      return 'browser-tts';
    } catch (error) {
      console.warn('TTS not available:', error instanceof Error ? error.message : 'Unknown error');
      return null;
    }
  }, [enableTTS, selectedVoice]);

  // Handle MCP command execution
  const executeMCPCommand = useCallback(async (text: string): Promise<string> => {
    if (!enableMCP) return text;

    // Check if message contains MCP ritual commands
    const ritualKeywords = ['awaken', 'climax', 'daemon', 'vector', 'ritual', 'persona', 'nyx'];
    const hasRitualKeyword = ritualKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );

    if (!hasRitualKeyword) return text;

    try {
      // Execute ritual command via MCP relay
      const result = await mcpRelay.executeRitual('AWAKEN', { text });
      
      if (result.climaxNote) {
        return `${text}\n\n**MCP Response:**\n${result.climaxNote}`;
      }
    } catch (error) {
      console.error('MCP execution error:', error);
    }

    return text;
  }, [enableMCP]);

  // Start voice recording
  const startRecording = useCallback(async () => {
    try {
      // For now, use Web Speech API as fallback
      // Live API integration can be added later with proper SDK
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        alert('Speech recognition not supported in this browser');
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = async (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        
        // Add user message
        const userMessage: MultimodalMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: transcript,
          type: 'text'
        };
        
        setMessages(prev => [...prev, userMessage]);
        
        // Send to chat API
        setIsLoading(true);
        try {
          if (!chatRef.current) {
            throw new Error('Chat session not initialized.');
          }

          const stream = await chatRef.current.sendMessageStream({ message: transcript });
          
          let modelResponse = '';
          const modelMessageId = Date.now().toString() + '-model';
          
          setMessages(prev => [
            ...prev,
            { 
              id: modelMessageId, 
              role: 'model', 
              text: '', 
              type: 'text',
              autoPlay: enableTTS
            },
          ]);

          for await (const chunk of stream) {
            modelResponse += chunk.text;
            setMessages(prev =>
              prev.map(msg =>
                msg.id === modelMessageId ? { ...msg, text: modelResponse } : msg
              )
            );
          }

          // Generate TTS if enabled (browser handles playback)
          if (enableTTS && modelResponse.trim()) {
            const audio = await generateTTS(modelResponse);
            if (audio) {
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === modelMessageId ? { ...msg, audio } : msg
                )
              );
            }
          }
        } catch (error) {
          console.error('Error processing voice input:', error);
        } finally {
          setIsLoading(false);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognition.onend = () => {
        if (isRecording) {
          recognition.start(); // Restart if still recording
        }
      };

      recognition.start();
      liveSessionRef.current = recognition;
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  }, [generateTTS, enableTTS, isRecording]);

  // Stop voice recording
  const stopRecording = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    
    if (liveSessionRef.current) {
      liveSessionRef.current.stop?.();
      liveSessionRef.current = null;
    }
    
    setIsRecording(false);
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: MultimodalMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      type: 'text'
    };
    
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        throw new Error('Chat session not initialized.');
      }

      // Execute MCP command if enabled
      const enhancedInput = await executeMCPCommand(currentInput);
      
      const stream = await chatRef.current.sendMessageStream({ message: enhancedInput });
      
      let modelResponse = '';
      const modelMessageId = Date.now().toString() + '-model';
      
      setMessages(prev => [
        ...prev,
        { 
          id: modelMessageId, 
          role: 'model', 
          text: '', 
          type: 'text',
          autoPlay: enableTTS
        },
      ]);

      for await (const chunk of stream) {
        modelResponse += chunk.text;
        setMessages(prev =>
          prev.map(msg =>
            msg.id === modelMessageId ? { ...msg, text: modelResponse } : msg
          )
        );
      }

      // Generate TTS if enabled (browser handles playback)
      if (enableTTS && modelResponse.trim()) {
        const audio = await generateTTS(modelResponse);
        if (audio) {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === modelMessageId ? { ...msg, audio } : msg
            )
          );
        }
      }

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [
        ...prev,
        { 
          id: Date.now().toString(), 
          role: 'model', 
          text: 'Sorry, something went wrong.',
          type: 'text'
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-black rounded-lg border" style={{ borderColor: crimson }}>
      {/* Header */}
      <div className="p-4 border-b flex justify-between items-center" style={{ borderColor: crimson }}>
        <h2 className="text-xl font-bold" style={{ color: crimson }}>Multimodal Agent</h2>
        
        <div className="flex items-center space-x-4">
          {/* Model Toggle */}
          <div className="flex items-center space-x-2">
            <span className={`text-xs font-medium ${!useLiteModel ? 'text-gray-400' : ''}`} 
                  style={{ color: !useLiteModel ? '' : crimson }}>Flash</span>
            <label htmlFor="model-toggle" className="flex items-center cursor-pointer">
              <div className="relative">
                <input 
                  type="checkbox" 
                  id="model-toggle" 
                  className="sr-only" 
                  checked={useLiteModel} 
                  onChange={() => setUseLiteModel(!useLiteModel)} 
                />
                <div className="block bg-gray-600 w-10 h-6 rounded-full"></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition ${useLiteModel ? 'transform translate-x-full' : ''}`} 
                     style={{ backgroundColor: useLiteModel ? crimson : 'white' }}></div>
              </div>
            </label>
            <span className={`text-xs font-medium ${useLiteModel ? 'text-gray-400' : ''}`} 
                  style={{ color: useLiteModel ? '' : crimson }}>Lite</span>
          </div>

          {/* TTS Toggle */}
          <button
            onClick={() => setEnableTTS(!enableTTS)}
            className={`p-2 rounded ${enableTTS ? 'bg-opacity-20' : 'bg-gray-800'}`}
            style={{ backgroundColor: enableTTS ? `${crimson}33` : '' }}
            title="Toggle TTS"
          >
            <Volume2 size={20} style={{ color: enableTTS ? crimson : '#666' }} />
          </button>

          {/* MCP Toggle */}
          <button
            onClick={() => setEnableMCP(!enableMCP)}
            className={`p-2 rounded ${enableMCP ? 'bg-opacity-20' : 'bg-gray-800'}`}
            style={{ backgroundColor: enableMCP ? `${crimson}33` : '' }}
            title="Toggle MCP"
          >
            <Code size={20} style={{ color: enableMCP ? crimson : '#666' }} />
          </button>

          {/* Voice Input Toggle */}
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-2 rounded ${isRecording ? 'bg-opacity-20' : 'bg-gray-800'}`}
            style={{ backgroundColor: isRecording ? `${crimson}33` : '' }}
            title={isRecording ? 'Stop Recording' : 'Start Voice Input'}
          >
            <Mic size={20} style={{ color: isRecording ? crimson : '#666' }} />
          </button>

          {/* Voice Selection */}
          {enableTTS && (
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="bg-gray-800 text-white text-xs px-2 py-1 rounded border"
              style={{ borderColor: crimson }}
            >
              {voices.map(voice => (
                <option key={voice} value={voice}>{voice}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'model' && (
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" 
                   style={{ backgroundColor: crimson }}>
                <Bot className="w-6 h-6 text-white" />
              </div>
            )}
            
            <div className={`max-w-2xl p-4 rounded-xl shadow-md text-white ${
              msg.role === 'user' ? 'bg-neutral-700 rounded-br-none' : 'bg-neutral-800 rounded-bl-none'
            }`}>
              {msg.html ? (
                <div dangerouslySetInnerHTML={{ __html: msg.html }} className="prose prose-invert max-w-none" />
              ) : (
                <MarkdownRenderer content={msg.text} />
              )}
              
              {msg.images && msg.images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {msg.images.map((img, idx) => (
                    <img key={idx} src={`data:image/png;base64,${img}`} alt="" className="rounded" />
                  ))}
                </div>
              )}
              
              {msg.audio && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                  <Volume2 size={14} />
                  <span>{msg.autoPlay ? 'Auto-played' : 'Audio available'}</span>
                </div>
              )}
            </div>
            
            {msg.role === 'user' && (
              <div className="w-10 h-10 rounded-full bg-neutral-700 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-white" />
              </div>
            )}
          </div>
        ))}
        
        {isLoading && (
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" 
                 style={{ backgroundColor: crimson }}>
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            </div>
            <div className="max-w-2xl p-4 rounded-xl shadow-md text-white bg-neutral-800 rounded-bl-none">
              <p className="text-sm text-gray-400">Thinking...</p>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t" style={{ borderColor: crimson }}>
        <div className="flex gap-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask anything... (Shift+Enter for new line)"
            className="flex-1 bg-neutral-900/50 text-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 resize-none"
            style={{ borderColor: crimson, '--tw-ring-color': crimson } as React.CSSProperties}
            rows={2}
            disabled={isLoading || isRecording}
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !input.trim() || isRecording}
            className="px-6 py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
            style={{ backgroundColor: crimson }}
          >
            <Send size={20} className="text-white" />
          </button>
        </div>
        
        {isRecording && (
          <div className="mt-2 text-center text-sm" style={{ color: crimson }}>
            🎤 Recording... Speak now
          </div>
        )}
      </div>
    </div>
  );
};

export default MultimodalChat;
