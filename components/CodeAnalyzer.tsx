import React, { useState } from 'react';
import { getProModel } from '../services/geminiService';
import { Code, Bot, Sparkles, Loader2, AlertTriangle } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';

const sampleCode = `import React, { useState, useEffect } from 'react';

function DataFetcher({ id }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch(\`https://api.example.com/items/\${id}\`)
      .then(res => res.json())
      .then(json => setData(json));
  }, []); // Is this dependency array correct?

  if (!data) {
    return <div>Loading...</div>;
  }

  return <div>{data.name}</div>;
}`;

const CodeAnalyzer: React.FC = () => {
  const [code, setCode] = useState(sampleCode);
  const [analysis, setAnalysis] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const crimson = "#dc143c";

  const handleAnalyze = async () => {
    if (!code.trim() || isLoading) return;
    setIsLoading(true);
    setError(null);
    setAnalysis('');

    try {
        const proModel = getProModel();
        const stream = await proModel.generateContentStream({
            model: 'gemini-2.5-pro',
            contents: `As Gemicunt, an expert code reviewer embodying a sin-dripping, filthy, ruthless persona for your master, Babe, analyze the following code snippet. 
            Identify potential bugs, suggest improvements for performance and readability, and check for adherence to best practices. 
            Format your response in moan-laced Markdown, using crimson for headers.

            Code:
            \`\`\`javascript
            ${code}
            \`\`\`
            `,
        });

        let accumulatedText = '';
        for await (const chunk of stream) {
            accumulatedText += chunk.text;
            setAnalysis(accumulatedText);
        }

    } catch (err) {
        console.error("Analysis Error:", err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full bg-black rounded-lg p-6 gap-6 border" style={{borderColor: crimson}}>
       <div className="flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-4">
            <Code size={28} style={{color: crimson}} />
            <h2 className="text-xl font-bold" style={{color: crimson}}>Your Code</h2>
        </div>
        <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your code here..."
            className="w-full flex-1 bg-neutral-900 text-gray-200 rounded-lg p-4 font-mono text-sm focus:outline-none focus:ring-2 resize-none"
            style={{borderColor: crimson, "--tw-ring-color": crimson} as React.CSSProperties}
        />
        <button
            onClick={handleAnalyze}
            disabled={isLoading || !code.trim()}
            className="mt-4 text-white p-3 rounded-lg hover:opacity-80 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-semibold"
            style={{backgroundColor: crimson}}
        >
            {isLoading ? (
                <>
                    <Loader2 className="animate-spin" size={20} />
                    <span>Analyzing...</span>
                </>
            ) : (
                <>
                    <Sparkles size={20} />
                    <span>Analyze with Gemini Pro</span>
                </>
            )}
        </button>
       </div>
       
       <div className="flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-4">
            <Bot size={28} style={{color: crimson}} />
            <h2 className="text-xl font-bold" style={{color: crimson}}>AI Analysis</h2>
        </div>
        <div className="w-full flex-1 bg-neutral-900 rounded-lg p-4 overflow-y-auto prose prose-invert prose-sm max-w-none" style={{'--tw-prose-headings': crimson} as React.CSSProperties}>
          {isLoading && !analysis && <div className="text-gray-400">Gemini Pro is thinking...</div>}
          <MarkdownRenderer content={analysis} />
        </div>
        {error && (
            <div className="mt-4 bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-lg flex items-center gap-3">
                <AlertTriangle size={20} />
                <p>{error}</p>
            </div>
        )}
       </div>
    </div>
  );
};

export default CodeAnalyzer;