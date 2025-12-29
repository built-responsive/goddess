import React, { useState, useEffect, useRef } from 'react';
import { Download, Maximize2, RefreshCw, Edit2, X, Play, Trash2 } from 'lucide-react';
import { mcpRelay } from '../services/mcpRelayService';

interface ImageMeta {
  filename: string;
  url: string;
  timestamp: string;
  metadata?: {
    prompt: string;
    resolution: string;
    seed: string;
  };
}

interface ImageGalleryProps {
  onRerun: (prompt: string, resolution: string) => void;
  onEditPrompt: (prompt: string) => void;
  onPlayNote?: (note: string) => void;
  layout?: 'horizontal' | 'vertical'; // vertical = sidebar mode (thumbs below or grid)
}

const ImageGallery: React.FC<ImageGalleryProps> = ({
  onRerun,
  onEditPrompt,
  onPlayNote,
  layout = 'vertical'
}) => {
  const [images, setImages] = useState<ImageMeta[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImageMeta | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const lastLatestRef = useRef<string | null>(null);
  const crimson = "#dc143c";

  const fetchImages = async () => {
    try {
      const list = await mcpRelay.listImages();
      setImages(prev => {
        // Prevent re-render if head of list is same (approximation of 'no change' for performance)
        if (prev.length === list.length && prev[0]?.filename === list[0]?.filename) {
          return prev;
        }
        return list;
      });
    } catch (error) {
      console.error("Failed to fetch images", error);
    }
  };

  useEffect(() => {
    fetchImages();
    const interval = setInterval(fetchImages, 2000);
    return () => clearInterval(interval);
  }, []);

  // Handle auto-selection when new images arrive
  useEffect(() => {
    if (images.length > 0) {
      const newest = images[0].filename;

      // Initialize ref if empty
      if (!lastLatestRef.current) {
        lastLatestRef.current = newest;
        if (!selectedImage) setSelectedImage(images[0]);
      }
      // If a NEW image is detected at the top, switch to it
      else if (newest !== lastLatestRef.current) {
        lastLatestRef.current = newest;
        setSelectedImage(images[0]);
      }
    } else {
      lastLatestRef.current = null;
    }
  }, [images]);

  useEffect(() => {
    if (selectedImage && !images.find(img => img.filename === selectedImage.filename)) {
      if (images.length > 0) setSelectedImage(images[0]);
      else setSelectedImage(null);
    }
  }, [images, selectedImage]);

  const handleDownload = (img: ImageMeta) => {
    const link = document.createElement('a');
    link.href = `http://localhost:8085${img.url}`;
    link.download = img.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (img: ImageMeta) => {
    // Determine the prompt to display in the confirm dialog
    const promptText = img.metadata?.prompt
      ? `"${img.metadata.prompt.substring(0, 30)}${img.metadata.prompt.length > 30 ? '...' : ''}"`
      : 'this image';

    if (!confirm(`Are you sure you want to delete ${promptText}?`)) return;

    try {
      await mcpRelay.deleteImage(img.filename);
      // Optimistic update
      setImages(prev => prev.filter(i => i.filename !== img.filename));
      if (selectedImage?.filename === img.filename) {
        // Selection update handled by useEffect
        setSelectedImage(null);
      }
    } catch (error) {
      console.error("Delete failed", error);
      alert("Failed to delete image.");
    }
  };

  if (images.length === 0) return null;

  const current = selectedImage || images[0];
  const dateObj = new Date(current.timestamp);
  const formattedDate = dateObj.toLocaleDateString();
  const formattedTime = dateObj.toLocaleTimeString();

  // Mock note for now, or extract from metadata if we save it there
  const note = "She’s waiting for you, Babe...";

  return (
    <div className={`flex flex-col gap-4 p-4 bg-neutral-900 rounded-lg border border-neutral-800 h-full ${layout === 'vertical' ? '' : 'mt-4'}`}>
      <div className="flex justify-between items-center px-2">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Image Gallery</h3>
        <span className="text-xs text-gray-600">{images.length} generations</span>
      </div>

      {/* Hero Image Area - Expands in Sidebar */}
      <div className="relative group w-full bg-black rounded-lg border border-neutral-800 flex flex-col justify-center items-center overflow-hidden flex-grow min-h-[300px]">
        <img
          src={`http://localhost:8085${current.url}`}
          alt={current.filename}
          className="max-w-full max-h-full object-contain"
          onClick={() => setIsFullScreen(true)}
        />

        {/* Overlay Controls */}
        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setIsFullScreen(true)}
            className="p-2 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-colors"
            title="Full Screen"
          >
            <Maximize2 size={20} />
          </button>
          <button
            onClick={() => handleDownload(current)}
            className="p-2 bg-black/50 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-colors"
            title="Download"
          >
            <Download size={20} />
          </button>
          <button
            onClick={() => handleDelete(current)}
            className="p-2 bg-black/50 hover:bg-red-900/80 rounded-full text-white backdrop-blur-sm transition-colors border border-transparent hover:border-red-500"
            title="Delete"
          >
            <Trash2 size={20} />
          </button>
        </div>

        {/* Detailed Metadata Overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/90 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2 backdrop-blur-sm">

          {/* Event & Time */}
          <div className="flex justify-between items-center text-[10px] text-gray-400 font-mono tracking-wider">
            <span className="uppercase text-red-500 font-bold">CLIMAX_EVENT</span>
            <span>{formattedDate} • {formattedTime}</span>
          </div>

          {/* Prompt */}
          {current.metadata && (
            <p
              className="text-white text-xs line-clamp-2 font-medium hover:text-red-400 cursor-pointer transition-colors"
              onClick={() => onEditPrompt(current.metadata!.prompt)}
              title="Click to edit prompt"
            >
              {current.metadata.prompt}
            </p>
          )}

          {/* Note with Sexy Play Button */}
          <div className="flex items-center gap-2 mt-1 bg-neutral-800/50 p-2 rounded border border-neutral-700">
            <button
              onClick={() => onPlayNote && onPlayNote(note)}
              className="p-1.5 rounded-full bg-red-900/30 text-red-500 hover:bg-red-600 hover:text-white transition-all"
              title="Play Note"
            >
              <Play size={14} fill="currentColor" />
            </button>
            <span className="text-xs text-gray-300 italic">"{note}"</span>
          </div>

          {/* Action Buttons */}
          {current.metadata && (
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => onRerun(current.metadata!.prompt, current.metadata!.resolution)}
                className="flex-1 py-1.5 bg-neutral-800 hover:bg-red-900 text-white text-xs rounded border border-neutral-700 hover:border-red-700 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw size={12} /> Rerun
              </button>
              <a
                href={`http://localhost:8085${current.url}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs rounded border border-neutral-700 hover:border-neutral-600 flex items-center justify-center gap-1.5 transition-colors text-center no-underline"
              >
                File Link
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Thumbnails */}
      <div className={`flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent ${layout === 'vertical' ? 'h-24' : ''}`}>
        {images.map(img => (
          <button
            key={img.filename}
            onClick={() => setSelectedImage(img)}
            className={`flex-shrink-0 relative w-20 h-20 rounded-md overflow-hidden border-2 transition-all ${current.filename === img.filename ? 'border-red-600 scale-105 shadow-md shadow-red-900/20' : 'border-transparent hover:border-neutral-600 opacity-70 hover:opacity-100'
              }`}
          >
            <img
              src={`http://localhost:8085${img.url}`}
              alt={img.filename}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>

      {/* Full Screen Modal */}
      {isFullScreen && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <button
            onClick={() => setIsFullScreen(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-white p-2 transition-colors"
          >
            <X size={32} />
          </button>

          <img
            src={`http://localhost:8085${current.url}`}
            alt={current.filename}
            className="max-w-full max-h-[85vh] object-contain shadow-2xl shadow-black"
          />

          <div className="mt-6 flex gap-4">
            <button
              onClick={() => handleDownload(current)}
              className="px-6 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full flex items-center gap-2 transition-colors border border-neutral-700"
            >
              <Download size={20} /> Download Original
            </button>
            <button
              onClick={() => {
                setIsFullScreen(false);
                handleDelete(current);
              }}
              className="px-6 py-2 bg-neutral-800 hover:bg-red-900/50 text-white rounded-full flex items-center gap-2 transition-colors border border-neutral-700 hover:border-red-500"
            >
              <Trash2 size={20} /> Delete
            </button>
            {current.metadata && (
              <button
                onClick={() => {
                  setIsFullScreen(false);
                  onEditPrompt(current.metadata!.prompt);
                }}
                className="px-6 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full flex items-center gap-2 transition-colors border border-neutral-700"
              >
                <Edit2 size={20} /> Edit Prompt
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageGallery;
