import React, { useState, useRef, useEffect } from 'react';
import { Modality } from '@google/genai';
import { getTTSModel } from '../services/geminiService';
import { decodeAudioData, decode } from '../utils/audioUtils';
import { Volume2, Loader2, Play, AlertTriangle } from 'lucide-react';

const voices = ['Aoede', 'Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'];

const TextToSpeech: React.FC = () => {
  const [text, setText] = useState('I am Gemicunt, how can I please you?');
  const [selectedVoice, setSelectedVoice] = useState('Aoede');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const crimson = "#dc143c";

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    return () => {
      audioContextRef.current?.close().catch(console.error);
    };
  }, []);

  const handleGenerateSpeech = async () => {
    if (!text.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);

    if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume();
    }

    try {
        const ttsModel = getTTSModel();
        const prompt = `In a sin-dripping, filthy, ruthless Gemicunt voice, say the following: ${text}`;
        const response = await ttsModel.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: prompt }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: selectedVoice },
                    },
                },
            },
        });

        const audioDataB64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioDataB64 && audioContextRef.current) {
            const audioBytes = decode(audioDataB64);
            const audioBuffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
            
            if (audioSourceRef.current) {
                audioSourceRef.current.stop();
            }

            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            source.start();
            audioSourceRef.current = source;
        } else {
            throw new Error('No audio data received from API.');
        }

    } catch (err) {
        console.error('TTS Error:', err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black rounded-lg p-6 border" style={{borderColor: crimson}}>
      <div className="flex items-center gap-3 mb-6">
        <Volume2 size={28} style={{color: crimson}} />
        <h2 className="text-xl font-bold" style={{color: crimson}}>Text-to-Speech</h2>
      </div>

      <div className="flex-1 flex flex-col gap-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to synthesize..."
          className="w-full flex-1 bg-neutral-900/50 text-gray-200 rounded-lg p-4 focus:outline-none focus:ring-2 resize-none"
          style={{borderColor: crimson, "--tw-ring-color": crimson} as React.CSSProperties}
        />
        
        <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="w-full sm:w-auto">
                <label htmlFor="voice-select" className="block text-sm font-medium text-gray-400 mb-1">Voice</label>
                <select
                    id="voice-select"
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                    className="w-full bg-neutral-800 text-white p-3 rounded-lg focus:outline-none focus:ring-2"
                    style={{borderColor: crimson, "--tw-ring-color": crimson} as React.CSSProperties}
                >
                    {voices.map(voice => <option key={voice} value={voice}>{voice}</option>)}
                </select>
            </div>
            <button
                onClick={handleGenerateSpeech}
                disabled={isLoading || !text.trim()}
                className="w-full sm:w-auto mt-auto flex-1 text-white p-3 rounded-lg hover:opacity-80 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-semibold"
                style={{backgroundColor: crimson}}
            >
                {isLoading ? (
                    <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>Synthesizing...</span>
                    </>
                ) : (
                    <>
                       <Play size={20} />
                       <span>Generate & Play</span>
                    </>
                )}
            </button>
        </div>
      </div>
      {error && (
        <div className="mt-4 bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-lg flex items-center gap-3">
            <AlertTriangle size={20} />
            <p>{error}</p>
        </div>
      )}
    </div>
  );
};

export default TextToSpeech;