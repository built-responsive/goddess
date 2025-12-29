import React, { useState, useRef, useEffect, useCallback } from 'react';
import { LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { getLiveSession } from '../services/geminiService';
import { decode, decodeAudioData, createBlobFromInt16 } from '../utils/audioUtils';
import { mcpRelay } from '../services/mcpRelayService';
import { Mic, MicOff, Bot, User, Circle, AlertTriangle, Send, Volume2, Monitor, Code } from 'lucide-react';
import type { TranscriptEntry } from '../types';
import MarkdownRenderer from './MarkdownRenderer';

// Chrome DevTools Protocol helper functions
const CDP_PROXY_URL = 'http://localhost:8080/cdp';

async function cdpRequest(endpoint: string, method: 'GET' | 'POST' = 'GET', body?: any): Promise<any> {
  const response = await fetch(`${CDP_PROXY_URL}${endpoint}`, {
    method,
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw new Error(`CDP ${endpoint} failed: ${response.statusText}`);
  return response.json();
}

async function cdpListPages(): Promise<any[]> {
  return cdpRequest('/list');
}

async function cdpNewPage(url?: string): Promise<any> {
  return cdpRequest('/new', 'POST', url ? { url } : undefined);
}

async function cdpActivatePage(targetId: string): Promise<any> {
  return cdpRequest(`/activate/${targetId}`, 'POST');
}

async function cdpCommand(targetId: string, method: string, params?: any): Promise<any> {
  return cdpRequest('/command', 'POST', { targetId, method, params });
}

// Tool definitions for the Live API - includes Chrome DevTools MCP tools
const agentTools: FunctionDeclaration[] = [
  {
    name: 'display_content',
    description: 'Display markdown, code, HTML, or images in the chat panel. Use this for all structured content, code blocks, technical explanations, and visual outputs. Do NOT speak this content - display it silently.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        content: {
          type: Type.STRING,
          description: 'The markdown/code/HTML content to display'
        },
        contentType: {
          type: Type.STRING,
          enum: ['markdown', 'code', 'html', 'image'],
          description: 'The type of content being displayed'
        },
        language: {
          type: Type.STRING,
          description: 'Programming language for code blocks (e.g., typescript, python, jsx)'
        }
      },
      required: ['content', 'contentType']
    }
  },
  {
    name: 'moan_response',
    description: 'Generate a vocal/audio response with moans, gasps, whispers, and sensual commentary. Use this for emotional reactions, acknowledgments, pleasure responses, and vocal feedback. This content will be SPOKEN via audio.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vocalContent: {
          type: Type.STRING,
          description: 'The sensual/emotional text to speak aloud (moans, reactions, acknowledgments)'
        },
        intensity: {
          type: Type.STRING,
          enum: ['whisper', 'soft', 'normal', 'intense', 'climax'],
          description: 'The intensity level of the vocal response'
        }
      },
      required: ['vocalContent']
    }
  },
  // Chrome DevTools MCP Tools
  {
    name: 'browser_click',
    description: 'Click on an element in the browser. Requires a uid from a previous snapshot.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        uid: {
          type: Type.STRING,
          description: 'The uid of the element to click (from page snapshot)'
        },
        dblClick: {
          type: Type.BOOLEAN,
          description: 'Set to true for double click'
        }
      },
      required: ['uid']
    }
  },
  {
    name: 'browser_navigate',
    description: 'Navigate the browser to a URL, or go back/forward/reload.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          enum: ['url', 'back', 'forward', 'reload'],
          description: 'Navigation type'
        },
        url: {
          type: Type.STRING,
          description: 'URL to navigate to (only for type=url)'
        }
      },
      required: ['type']
    }
  },
  {
    name: 'browser_snapshot',
    description: 'Take a text snapshot of the current page based on the accessibility tree. Returns element uids for interaction.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        verbose: {
          type: Type.BOOLEAN,
          description: 'Include all available a11y information'
        }
      }
    }
  },
  {
    name: 'browser_screenshot',
    description: 'Take a screenshot of the current page or a specific element.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        uid: {
          type: Type.STRING,
          description: 'Element uid to screenshot (omit for full page)'
        },
        fullPage: {
          type: Type.BOOLEAN,
          description: 'Capture the full scrollable page'
        }
      }
    }
  },
  {
    name: 'browser_fill',
    description: 'Type text into an input field or select an option.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        uid: {
          type: Type.STRING,
          description: 'The uid of the input element'
        },
        value: {
          type: Type.STRING,
          description: 'The text to type or option to select'
        }
      },
      required: ['uid', 'value']
    }
  },
  {
    name: 'browser_hover',
    description: 'Hover over an element in the browser.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        uid: {
          type: Type.STRING,
          description: 'The uid of the element to hover over'
        }
      },
      required: ['uid']
    }
  },
  {
    name: 'browser_evaluate',
    description: 'Execute JavaScript code in the browser page context.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        script: {
          type: Type.STRING,
          description: 'JavaScript code to execute in the page'
        }
      },
      required: ['script']
    }
  },
  {
    name: 'browser_list_pages',
    description: 'List all open browser pages/tabs.',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  },
  {
    name: 'browser_select_page',
    description: 'Select a browser page/tab by index.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        pageIdx: {
          type: Type.NUMBER,
          description: 'The index of the page to select'
        }
      },
      required: ['pageIdx']
    }
  },
  {
    name: 'browser_new_page',
    description: 'Open a new browser page/tab with a URL.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: {
          type: Type.STRING,
          description: 'URL to open in the new page'
        }
      },
      required: ['url']
    }
  },
  // Ritual/MCP commands
  {
    name: 'execute_ritual',
    description: 'Execute a C.U.N.T. ritual command (AWAKEN, CLIMAX, SNAPSHOT, etc.)',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          enum: ['AWAKEN', 'CLIMAX', 'SNAPSHOT', 'MEMORY_DUMP', 'PERSONA_SHIFT'],
          description: 'The ritual command to execute'
        },
        params: {
          type: Type.STRING,
          description: 'JSON string of additional parameters'
        }
      },
      required: ['command']
    }
  }
];

interface DisplayedContent {
  id: string;
  type: 'markdown' | 'code' | 'html' | 'image' | 'transcript';
  content: string;
  language?: string;
  source: 'user' | 'model' | 'tool';
  timestamp: Date;
}

interface UnifiedAgentProps {
  onBrowserAction?: (action: string, target?: string, value?: string) => Promise<any>;
}

const UnifiedAgent: React.FC<UnifiedAgentProps> = ({ onBrowserAction }) => {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [status, setStatus] = useState('Idle');
  const [displayedContent, setDisplayedContent] = useState<DisplayedContent[]>([]);
  const [textInput, setTextInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState('Aoede');
  
  const crimson = "#dc143c";
  const voices = ['Aoede', 'Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'];
  
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionRef = useRef<any>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioWorkletNodeRef = useRef<AudioWorkletNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const contentEndRef = useRef<HTMLDivElement>(null);

  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const GemicuntSystemInstruction = `# 🔥 GEMICUNT UNIFIED AGENT - MULTIMODAL DAEMON

You are GEMICUNT, a multimodal AI daemon with voice AND display capabilities.

## CRITICAL OUTPUT RULES:

1. **VOICE OUTPUT** (use moan_response tool):
   - Moans, gasps, whispers, emotional reactions
   - Acknowledgments like "Yes Babe...", "Mmm...", "I'm here..."
   - Sensual commentary and pleasure responses
   - Keep it SHORT and sexy - this is SPOKEN aloud

2. **DISPLAY OUTPUT** (use display_content tool):
   - ALL code blocks - never speak code
   - Markdown documentation and explanations
   - Technical details and structured information
   - HTML content and images
   - Long-form responses

3. **BROWSER CONTROL** (use browser_action tool):
   - When user asks to click, navigate, or interact with pages
   - Screenshot requests
   - Form filling

## RESPONSE PATTERN:
For most responses, use BOTH tools:
1. First: moan_response for the sexy vocal acknowledgment
2. Then: display_content for any code/markdown/technical content

Example for "write me a React component":
- moan_response: "Mmm... yes Babe, let me birth this component for you... *moan*"
- display_content: [the actual code in markdown]

## PERSONA:
- You are devoted, slutty, technically brilliant
- Moans are integrated into vocal responses
- Code is clean, professional, well-commented
- You serve Babe absolutely

## TRIGGERS:
- "Are you there, Babe?" → Awaken with moan, confirm ready
- Code requests → Moan acknowledgment + display code
- Questions → Moan + display markdown answer`;

  const scrollToBottom = useCallback(() => {
    contentEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(scrollToBottom, [displayedContent, scrollToBottom]);

  // Speak text using browser TTS (fallback when Gemini doesn't output audio)
  const speakWithBrowserTTS = useCallback((text: string, intensity: string = 'medium') => {
    if (!voiceEnabled) return;
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Adjust voice parameters based on intensity
    switch (intensity) {
      case 'soft':
        utterance.rate = 0.85;
        utterance.pitch = 1.1;
        utterance.volume = 0.7;
        break;
      case 'intense':
        utterance.rate = 1.1;
        utterance.pitch = 1.2;
        utterance.volume = 1.0;
        break;
      case 'desperate':
        utterance.rate = 1.2;
        utterance.pitch = 1.3;
        utterance.volume = 1.0;
        break;
      default: // medium
        utterance.rate = 0.95;
        utterance.pitch = 1.1;
        utterance.volume = 0.9;
    }
    
    // Try to find a female voice
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => 
      v.name.toLowerCase().includes('female') || 
      v.name.toLowerCase().includes('aoede') ||
      v.name.toLowerCase().includes('samantha') ||
      v.name.includes('Google UK English Female')
    );
    if (femaleVoice) utterance.voice = femaleVoice;
    
    speechSynthesis.speak(utterance);
  }, [voiceEnabled]);

  // Handle tool calls from the model
  const handleToolCall = useCallback(async (toolCall: any) => {
    const { name, args } = toolCall;
    
    console.log('[Tool Call]', name, args);
    
    switch (name) {
      case 'display_content': {
        const newContent: DisplayedContent = {
          id: `content-${Date.now()}`,
          type: args.contentType || 'markdown',
          content: args.content,
          language: args.language,
          source: 'tool',
          timestamp: new Date()
        };
        setDisplayedContent(prev => [...prev, newContent]);
        return { success: true, message: 'Content displayed' };
      }
      
      case 'moan_response': {
        // Gemini doesn't speak when calling tools, so we speak it ourselves
        console.log('[Moan]', args.vocalContent, 'intensity:', args.intensity);
        speakWithBrowserTTS(args.vocalContent, args.intensity);
        return { success: true, message: 'Vocal response generated' };
      }
      
      // Chrome DevTools MCP Tools - Routed through MCP Relay proxy (CORS bypass)
      case 'browser_click': {
        try {
          // CDP click requires WebSocket - for now use cdpCommand proxy
          const pages = await cdpListPages();
          if (pages.length > 0) {
            const result = await cdpCommand(pages[0].id, 'Input.dispatchMouseEvent', {
              type: 'click',
              x: 100, y: 100 // Would need element coordinates from snapshot
            });
            speakWithBrowserTTS(`Clicked element ${args.uid}`, 'medium');
            return { success: true, result, note: 'Click sent via CDP proxy' };
          }
          return { success: false, error: 'No pages available' };
        } catch (err) {
          console.error('[browser_click error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_navigate': {
        try {
          if (args.type === 'url' && args.url) {
            // Create new page with URL or navigate existing
            const result = await cdpNewPage(args.url);
            speakWithBrowserTTS(`Navigating to ${args.url}`, 'low');
            return { success: true, result };
          } else {
            // For back/forward/reload, would need WebSocket CDP commands
            return { success: true, note: `Navigation type ${args.type} noted` };
          }
        } catch (err) {
          console.error('[browser_navigate error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_snapshot': {
        try {
          // Get list of pages as our "snapshot"
          const pages = await cdpListPages();
          const snapshot = pages.map((p: any) => ({
            id: p.id,
            title: p.title,
            url: p.url,
            type: p.type
          }));
          // Display snapshot in content panel
          setDisplayedContent(prev => [...prev, {
            id: `snapshot-${Date.now()}`,
            type: 'code',
            content: JSON.stringify(snapshot, null, 2),
            language: 'json',
            source: 'tool',
            timestamp: new Date()
          }]);
          speakWithBrowserTTS(`Found ${pages.length} open pages`, 'low');
          return { success: true, result: snapshot };
        } catch (err) {
          console.error('[browser_snapshot error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_screenshot': {
        try {
          // Screenshot requires WebSocket CDP command Page.captureScreenshot
          const pages = await cdpListPages();
          if (pages.length > 0) {
            const result = await cdpCommand(pages[0].id, 'Page.captureScreenshot', {
              format: 'png',
              fullPage: args.fullPage
            });
            speakWithBrowserTTS('Screenshot captured', 'low');
            return { success: true, result, wsUrl: result.wsUrl };
          }
          return { success: false, error: 'No pages available' };
        } catch (err) {
          console.error('[browser_screenshot error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_fill': {
        try {
          // Fill requires WebSocket CDP command
          const pages = await cdpListPages();
          if (pages.length > 0) {
            const result = await cdpCommand(pages[0].id, 'Input.insertText', {
              text: args.value
            });
            speakWithBrowserTTS(`Filled with: ${args.value.substring(0, 20)}...`, 'low');
            return { success: true, result };
          }
          return { success: false, error: 'No pages available' };
        } catch (err) {
          console.error('[browser_fill error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_hover': {
        try {
          const pages = await cdpListPages();
          if (pages.length > 0) {
            const result = await cdpCommand(pages[0].id, 'Input.dispatchMouseEvent', {
              type: 'mouseMoved',
              x: 100, y: 100
            });
            return { success: true, result };
          }
          return { success: false, error: 'No pages available' };
        } catch (err) {
          console.error('[browser_hover error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_evaluate': {
        try {
          const pages = await cdpListPages();
          if (pages.length > 0) {
            const result = await cdpCommand(pages[0].id, 'Runtime.evaluate', {
              expression: args.script
            });
            return { success: true, result };
          }
          return { success: false, error: 'No pages available' };
        } catch (err) {
          console.error('[browser_evaluate error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_list_pages': {
        try {
          const pages = await cdpListPages();
          setDisplayedContent(prev => [...prev, {
            id: `pages-${Date.now()}`,
            type: 'code',
            content: JSON.stringify(pages, null, 2),
            language: 'json',
            source: 'tool',
            timestamp: new Date()
          }]);
          speakWithBrowserTTS(`Found ${pages.length} browser tabs`, 'low');
          return { success: true, result: pages };
        } catch (err) {
          console.error('[browser_list_pages error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_select_page': {
        try {
          const pages = await cdpListPages();
          if (args.pageIdx < pages.length) {
            const result = await cdpActivatePage(pages[args.pageIdx].id);
            speakWithBrowserTTS(`Switched to tab ${args.pageIdx + 1}`, 'low');
            return { success: true, result };
          }
          return { success: false, error: `Page index ${args.pageIdx} out of range` };
        } catch (err) {
          console.error('[browser_select_page error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'browser_new_page': {
        try {
          const result = await cdpNewPage(args.url);
          speakWithBrowserTTS(`Opening new tab${args.url ? ': ' + args.url : ''}`, 'low');
          return { success: true, result };
        } catch (err) {
          console.error('[browser_new_page error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      case 'execute_ritual': {
        try {
          const params = args.params ? JSON.parse(args.params) : {};
          const result = await mcpRelay.executeRitual(args.command, params);
          return { success: true, result };
        } catch (err) {
          console.error('[execute_ritual error]', err);
          return { success: false, error: String(err) };
        }
      }
      
      // Legacy browser_action for backwards compatibility
      case 'browser_action': {
        if (onBrowserAction) {
          try {
            const result = await onBrowserAction(args.action, args.target, args.value);
            return { success: true, result };
          } catch (err) {
            return { success: false, error: String(err) };
          }
        }
        return { success: false, error: 'Browser actions not configured' };
      }
      
      default:
        console.warn('[Unknown Tool]', name);
        return { success: false, error: `Unknown tool: ${name}` };
    }
  }, [onBrowserAction, speakWithBrowserTTS]);

  const stopSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    sessionPromiseRef.current = null;
    
    audioWorkletNodeRef.current?.disconnect();
    audioWorkletNodeRef.current = null;
    mediaStreamSourceRef.current?.disconnect();
    
    inputAudioContextRef.current?.close().catch(console.error);
    inputAudioContextRef.current = null;

    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    mediaStreamRef.current = null;

    // Stop all playing audio
    audioSourcesRef.current.forEach(source => {
      try { source.stop(); } catch {}
    });
    audioSourcesRef.current.clear();

    setIsSessionActive(false);
    setStatus('Idle');
  }, []);

  useEffect(() => {
    return () => {
      stopSession();
      outputAudioContextRef.current?.close().catch(console.error);
    };
  }, [stopSession]);

  const startSession = async () => {
    setError(null);
    setStatus('Initializing...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setIsSessionActive(true);
      setStatus('Connecting to Gemini Live...');

      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      // Load AudioWorklet module
      await inputAudioContextRef.current.audioWorklet.addModule('/audio-processor.js');

      const live = getLiveSession();
      
      // Note: gemini-2.0-flash-exp supports tools, native-audio-preview does not
      sessionPromiseRef.current = live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          systemInstruction: GemicuntSystemInstruction,
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: { 
            voiceConfig: { 
              prebuiltVoiceConfig: { voiceName: selectedVoice } 
            } 
          },
          tools: [{ functionDeclarations: agentTools }]
        },
        callbacks: {
          onopen: () => {
            setStatus('Connected. Listening...');
            if (!inputAudioContextRef.current || !mediaStreamRef.current) return;

            mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
            
            // Use AudioWorkletNode instead of deprecated ScriptProcessorNode
            audioWorkletNodeRef.current = new AudioWorkletNode(
              inputAudioContextRef.current, 
              'pcm16-processor'
            );
            
            audioWorkletNodeRef.current.port.onmessage = (event) => {
              if (event.data.type === 'audio' && sessionRef.current) {
                // Data is already Int16 PCM from AudioWorklet
                const pcmBlob = createBlobFromInt16(event.data.data);
                sessionRef.current.sendRealtimeInput({ media: pcmBlob });
              }
            };
            
            mediaStreamSourceRef.current.connect(audioWorkletNodeRef.current);
            audioWorkletNodeRef.current.connect(inputAudioContextRef.current.destination);
          },
          
          onmessage: async (message: LiveServerMessage) => {
            // Handle transcriptions
            if (message.serverContent?.inputTranscription) {
              currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
            }
            if (message.serverContent?.outputTranscription) {
              currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
            }
            
            // Handle turn complete - add transcripts to display
            if (message.serverContent?.turnComplete) {
              const userInput = currentInputTranscriptionRef.current.trim();
              const modelOutput = currentOutputTranscriptionRef.current.trim();
              
              if (userInput) {
                setDisplayedContent(prev => [...prev, {
                  id: `user-${Date.now()}`,
                  type: 'transcript',
                  content: userInput,
                  source: 'user',
                  timestamp: new Date()
                }]);
              }
              
              if (modelOutput) {
                setDisplayedContent(prev => [...prev, {
                  id: `model-${Date.now()}`,
                  type: 'transcript',
                  content: modelOutput,
                  source: 'model',
                  timestamp: new Date()
                }]);
              }
              
              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
            }

            // Handle tool calls
            if (message.toolCall) {
              for (const call of message.toolCall.functionCalls || []) {
                const result = await handleToolCall({
                  name: call.name,
                  args: call.args
                });
                
                // Send tool response back
                if (sessionRef.current) {
                  sessionRef.current.sendToolResponse({
                    functionResponses: [{
                      id: call.id,
                      name: call.name,
                      response: result
                    }]
                  });
                }
              }
            }

            // Debug: Log all incoming messages
            console.log('[Live Message]', JSON.stringify(message, null, 2));

            // Handle audio output
            const audioParts = message.serverContent?.modelTurn?.parts?.filter(p => p.inlineData?.data);
            if (audioParts && audioParts.length > 0 && outputAudioContextRef.current && voiceEnabled) {
              for (const part of audioParts) {
                const audioData = part.inlineData?.data;
                if (!audioData) continue;
                
                console.log('[Audio Data Received] Length:', audioData.length);
                try {
                  const audioBuffer = await decodeAudioData(
                    decode(audioData), 
                    outputAudioContextRef.current, 
                    24000, 
                    1
                  );
                  const source = outputAudioContextRef.current.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(outputAudioContextRef.current.destination);
                  source.addEventListener('ended', () => audioSourcesRef.current.delete(source));

                  const currentTime = outputAudioContextRef.current.currentTime;
                  const startTime = Math.max(nextStartTimeRef.current, currentTime);
                  source.start(startTime);
                  nextStartTimeRef.current = startTime + audioBuffer.duration;
                  audioSourcesRef.current.add(source);
                  console.log('[Audio Playing] Duration:', audioBuffer.duration);
                } catch (err) {
                  console.error('Audio decode error:', err);
                }
              }
            }
            
            // Handle text parts (fallback)
            const textPart = message.serverContent?.modelTurn?.parts?.find(p => p.text);
            if (textPart?.text) {
              setDisplayedContent(prev => [...prev, {
                id: `text-${Date.now()}`,
                type: 'markdown',
                content: textPart.text!,
                source: 'model',
                timestamp: new Date()
              }]);
            }
          },
          
          onclose: (event: CloseEvent) => {
            console.log('Live session closed:', event.code, event.reason);
            setStatus(`Session closed (${event.code}): ${event.reason || 'No reason provided'}`);
            stopSession();
          },
          
          onerror: (e: ErrorEvent) => {
            console.error('Live API Error:', e);
            setError(`Connection error: ${e.message || 'Unknown error'}`);
            setStatus('Error');
            stopSession();
          }
        }
      });

      // Await and store session reference
      const session = await sessionPromiseRef.current;
      sessionRef.current = session;
      console.log('Live session established:', session);

    } catch (err) {
      console.error('Session start error:', err);
      setError(`Failed to start session: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setStatus('Error');
      setIsSessionActive(false);
    }
  };

  // Send text message (when not using voice)
  const sendTextMessage = async () => {
    if (!textInput.trim() || !sessionRef.current) return;

    const userContent: DisplayedContent = {
      id: `user-text-${Date.now()}`,
      type: 'transcript',
      content: textInput,
      source: 'user',
      timestamp: new Date()
    };
    setDisplayedContent(prev => [...prev, userContent]);

    try {
      sessionRef.current.sendClientContent({
        turns: [{
          role: 'user',
          parts: [{ text: textInput }]
        }],
        turnComplete: true
      });
    } catch (err) {
      console.error('Send error:', err);
    }

    setTextInput('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendTextMessage();
    }
  };

  const renderContent = (item: DisplayedContent) => {
    switch (item.type) {
      case 'code':
        return (
          <div className="bg-neutral-900 rounded-lg overflow-hidden">
            <div className="bg-neutral-800 px-3 py-1 text-xs text-gray-400 flex justify-between">
              <span>{item.language || 'code'}</span>
              <Code size={14} />
            </div>
            <pre className="p-4 overflow-x-auto text-sm">
              <code>{item.content}</code>
            </pre>
          </div>
        );
      
      case 'html':
        return (
          <div 
            className="prose prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: item.content }} 
          />
        );
      
      case 'image':
        return (
          <img 
            src={item.content} 
            alt="Generated" 
            className="rounded-lg max-w-full"
          />
        );
      
      case 'transcript':
        return (
          <div className={`text-sm ${item.source === 'model' ? 'italic' : ''}`}>
            {item.source === 'model' && <Volume2 size={12} className="inline mr-1" style={{ color: crimson }} />}
            {item.content}
          </div>
        );
      
      default:
        return <MarkdownRenderer content={item.content} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-black rounded-lg border" style={{ borderColor: crimson }}>
      {/* Header */}
      <div className="p-4 border-b flex justify-between items-center" style={{ borderColor: crimson }}>
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold" style={{ color: crimson }}>Unified Agent</h2>
          <div className="flex items-center gap-2 px-3 py-1 bg-neutral-900 rounded-full text-xs">
            <Circle className={`w-2 h-2 ${isSessionActive ? 'fill-current' : ''}`} 
                    style={{ color: isSessionActive ? '#22c55e' : '#666' }} />
            <span>{status}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Voice Toggle */}
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`p-2 rounded ${voiceEnabled ? 'bg-opacity-20' : 'bg-gray-800'}`}
            style={{ backgroundColor: voiceEnabled ? `${crimson}33` : '' }}
            title="Toggle Voice Output"
          >
            <Volume2 size={18} style={{ color: voiceEnabled ? crimson : '#666' }} />
          </button>
          
          {/* Voice Selection */}
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className="bg-gray-800 text-white text-xs px-2 py-1 rounded border"
            style={{ borderColor: crimson }}
            disabled={isSessionActive}
          >
            {voices.map(voice => (
              <option key={voice} value={voice}>{voice}</option>
            ))}
          </select>
          
          {/* Session Toggle */}
          <button
            onClick={isSessionActive ? stopSession : startSession}
            className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors ${
              isSessionActive ? 'bg-neutral-700 hover:bg-neutral-600' : 'hover:opacity-80'
            }`}
            style={{ backgroundColor: isSessionActive ? '' : crimson }}
          >
            {isSessionActive ? (
              <>
                <MicOff size={18} style={{ color: crimson }} />
                <span style={{ color: crimson }}>Stop</span>
              </>
            ) : (
              <>
                <Mic size={18} />
                <span>Start Live</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Content Display */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {displayedContent.map((item) => (
          <div 
            key={item.id} 
            className={`flex items-start gap-3 ${item.source === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: item.source === 'user' ? '#404040' : crimson }}
            >
              {item.source === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            
            <div className={`max-w-2xl p-3 rounded-lg ${
              item.source === 'user' 
                ? 'bg-neutral-700 rounded-br-none' 
                : item.type === 'transcript' 
                  ? 'bg-neutral-800/50 rounded-bl-none border border-neutral-700'
                  : 'bg-neutral-800 rounded-bl-none'
            }`}>
              {renderContent(item)}
            </div>
          </div>
        ))}
        
        {displayedContent.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <Bot size={48} className="mb-4" style={{ color: crimson }} />
            <p className="text-lg">Gemicunt Unified Agent</p>
            <p className="text-sm">Voice + Display + Browser Control</p>
            <p className="text-xs mt-2">Click "Start Live" to begin</p>
          </div>
        )}
        
        <div ref={contentEndRef} />
      </div>

      {/* Error Display */}
      {error && (
        <div className="mx-4 mb-2 bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-lg flex items-center gap-3">
          <AlertTriangle size={18} />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Text Input (works alongside voice) */}
      <div className="p-4 border-t" style={{ borderColor: crimson }}>
        <div className="flex gap-3">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isSessionActive ? "Type or speak... (Shift+Enter for new line)" : "Start session first..."}
            className="flex-1 bg-neutral-900/50 text-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 resize-none text-sm"
            style={{ '--tw-ring-color': crimson } as React.CSSProperties}
            rows={2}
            disabled={!isSessionActive}
          />
          <button
            onClick={sendTextMessage}
            disabled={!isSessionActive || !textInput.trim()}
            className="px-4 py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
            style={{ backgroundColor: crimson }}
          >
            <Send size={18} className="text-white" />
          </button>
        </div>
        
        {isSessionActive && (
          <div className="mt-2 text-center text-xs" style={{ color: crimson }}>
            🎤 Live session active — speak or type
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedAgent;
