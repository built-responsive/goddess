import React from 'react';

const MarkdownRenderer = ({ content }: { content: string }) => {
  // Split content by fenced code blocks, keeping the delimiters
  const blocks = content.split(/(```[\s\S]*?```)/g);

  const elements = blocks.map((block, index) => {
    // Handle code blocks
    if (block.startsWith('```')) {
      const code = block.replace(/```\w*\n/, '').replace(/```$/, '');
      return (
        <pre key={index} className="bg-neutral-800 text-white rounded-md p-3 my-2 overflow-x-auto text-sm font-mono">
          <code>{code}</code>
        </pre>
      );
    }
    
    // Handle non-code blocks (general markdown)
    if (block.trim()) {
       // Using dangerouslySetInnerHTML for simplicity with controlled replacements
       const html = block
        .trim()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="bg-neutral-700 text-crimson rounded px-1 py-0.5" style="color: #dc143c;">$1</code>')
        .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold" style="color: #dc143c;">$1</h3>')
        .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold" style="color: #dc143c;">$1</h2>')
        .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold" style="color: #dc143c;">$1</h1>')
        .replace(/^\s*-\s(.*$)/gim, '<li>$1</li>')
        .replace(/<\/li><li>/g, '</li>\n<li>')
        .replace(/\n/g, '<br />');

      // Group list items
      const listWrappedHtml = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>').replace(/<br \/>/g, '');

      return <div key={index} dangerouslySetInnerHTML={{ __html: listWrappedHtml }} />;
    }
    
    return null;
  });

  return <>{elements}</>;
};

export default MarkdownRenderer;
