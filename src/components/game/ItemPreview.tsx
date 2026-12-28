// Item Preview System
// Provides a React context for sharing preview data between shop items and the preview panel.
// LocationShell provides the context; JonesMenuItem and custom buttons can set preview on hover.
// The ItemPreviewPanel renders below the NPC portrait in the left column.

import { useState, useCallback, type ReactNode } from 'react';
import { ItemIcon } from './ItemIcon';
import { ItemPreviewContext, useItemPreview, type PreviewData } from './itemPreviewUtils';

export function ItemPreviewProvider({ children }: { children: ReactNode }) {
  const [preview, setPreviewState] = useState<PreviewData | null>(null);
  const setPreview = useCallback((data: PreviewData | null) => {
    setPreviewState(data);
  }, []);

  return (
    <ItemPreviewContext.Provider value={{ preview, setPreview }}>
      {children}
    </ItemPreviewContext.Provider>
  );
}

// Tag color mapping
const TAG_COLORS: Record<string, string> = {
  'Durable': 'bg-[#5a7a5a] text-white',
  'Stealable': 'bg-[#8b4a4a] text-white',
  'Unstealable': 'bg-[#4a5a8b] text-white',
  'Appliance': 'bg-[#6b5a8b] text-white',
  'Consumable': 'bg-[#8b7a4a] text-white',
  'Equipment': 'bg-[#7a4a4a] text-white',
  'Food': 'bg-[#5a7a4a] text-white',
  'Fresh Food': 'bg-[#4a8b5a] text-white',
  'Clothing': 'bg-[#4a6b8b] text-white',
  'Magic': 'bg-[#6b4a8b] text-white',
  'Education': 'bg-[#4a7a7a] text-white',
  'Luxury': 'bg-[#8b6b4a] text-white',
  'Ticket': 'bg-[#7a5a7a] text-white',
};

interface ItemPreviewPanelProps {
  accentColor?: string;
}

export function ItemPreviewPanel({ accentColor = '#8b7355' }: ItemPreviewPanelProps) {
  const { preview } = useItemPreview();

  if (!preview) {
    return null;
  }

  return (
    <div
      className="mt-2 border rounded overflow-hidden transition-all"
      style={{
        borderColor: accentColor,
        backgroundColor: '#f5efe5',
      }}
    >
      {/* Header with item name */}
      <div
        className="px-2 py-1 text-center"
        style={{
          background: `linear-gradient(180deg, ${accentColor} 0%, ${accentColor}dd 100%)`,
        }}
      >
        <div className="font-display text-xs font-bold text-white leading-tight truncate">
          {preview.name}
        </div>
        {preview.category && (
          <div className="text-[9px] text-white/70 uppercase tracking-wider">
            {preview.category}
          </div>
        )}
      </div>

      {/* Item image */}
      {(preview.itemId || preview.imageUrl) && (
        <div className="flex justify-center py-2" style={{ backgroundColor: 'rgba(0,0,0,0.08)' }}>
          {preview.itemId ? <ItemIcon itemId={preview.itemId} size={96} /> : <img
            src={preview.imageUrl}
            alt={preview.name}
            className="w-24 h-24 object-contain rounded"
            loading="lazy"
          />}
        </div>
      )}

      {/* Body */}
      <div className="px-2 py-1.5">
        {/* Effect summary */}
        {preview.effect && (
          <div className="text-xs font-mono font-bold text-[#2a5c3a] text-center mb-1">
            {preview.effect}
          </div>
        )}

        {/* Stats */}
        {preview.stats && preview.stats.length > 0 && (
          <div className="space-y-0.5 mb-1">
            {preview.stats.map((stat, i) => (
              <div key={i} className="flex justify-between text-[10px] font-mono">
                <span className="text-[#6b5a42]">{stat.label}</span>
                <span className="font-bold" style={{ color: stat.color || '#3d2a14' }}>
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Description */}
        <div className="text-[10px] text-[#6b5a42] leading-tight italic">
          {preview.description}
        </div>

        {/* Tags */}
        {preview.tags && preview.tags.length > 0 && (
          <div className="flex flex-wrap gap-0.5 mt-1">
            {preview.tags.map((tag) => (
              <span
                key={tag}
                className={`text-[8px] px-1 py-0 rounded font-bold uppercase tracking-wide ${TAG_COLORS[tag] || 'bg-[#8b7355] text-white'}`}
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
