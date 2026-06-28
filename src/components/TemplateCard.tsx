import { useState } from 'react';
import { CheckCircle, Clock, FileText, Flame, Star } from 'lucide-react';
import type { Template } from '../data/templates';
import OrderModal from './OrderModal';

interface TemplateCardProps {
  template: Template;
}

export default function TemplateCard({ template }: TemplateCardProps) {
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div
        className={`forge-card rounded-2xl overflow-hidden flex flex-col transition-all duration-300 ${
          template.popular ? 'border-yellow-500/50 ring-1 ring-yellow-500/20' : ''
        }`}
      >
        {/* Color Preview Header */}
        <div
          className="h-24 relative flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, ${template.previewColors[0]}22, ${template.previewColors[1]}44, ${template.previewColors[2]}22)`,
            borderBottom: `2px solid ${template.previewColors[0]}44`,
          }}
        >
          {/* Color swatches */}
          <div className="flex gap-3">
            {template.previewColors.map((color, i) => (
              <div
                key={i}
                className="w-10 h-10 rounded-full border-2 border-white/10 shadow-lg"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          {/* Badge */}
          {template.badge && (
            <div className="absolute top-3 right-3">
              <span
                className="font-bebas text-xs tracking-widest px-3 py-1 rounded-full"
                style={{
                  background: template.popular
                    ? 'linear-gradient(135deg, #D4AF37, #A0822A)'
                    : 'linear-gradient(135deg, #8B0000, #E74C3C)',
                  color: template.popular ? '#000' : '#fff',
                }}
              >
                {template.badge}
              </span>
            </div>
          )}

          {template.popular && (
            <div className="absolute top-3 left-3 flex items-center gap-1">
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col flex-1">
          {/* Category tag */}
          <span className="tag-gold text-xs px-3 py-1 rounded-full self-start mb-3">{template.category}</span>

          {/* Name & Price */}
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide">{template.name}</h3>
            <div className="text-right">
              <span className="font-bebas text-3xl text-yellow-400">${template.price}</span>
              <p className="text-gray-600 text-xs font-rajdhani">one-time</p>
            </div>
          </div>

          {/* Meta */}
          <div className="flex gap-3 mb-3">
            <span className="flex items-center gap-1 text-gray-500 text-xs font-rajdhani">
              <Clock className="w-3 h-3 text-yellow-700" />
              {template.turnaround}
            </span>
            <span className="flex items-center gap-1 text-gray-500 text-xs font-rajdhani">
              <FileText className="w-3 h-3 text-yellow-700" />
              {template.pages} Page{template.pages > 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1 text-gray-500 text-xs font-rajdhani">
              <Flame className="w-3 h-3 text-red-700" />
              {template.vibe}
            </span>
          </div>

          {/* Description */}
          <p className="text-gray-400 text-sm leading-relaxed mb-4">{template.description}</p>

          {/* Features */}
          <div className={`overflow-hidden transition-all duration-300 ${expanded ? '' : 'max-h-36'}`}>
            <ul className="space-y-1.5">
              {template.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                  <CheckCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {template.features.length > 4 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-yellow-600 hover:text-yellow-400 text-xs font-rajdhani tracking-wider mt-2 text-left transition-colors"
            >
              {expanded ? '▲ Show Less' : `▼ Show All ${template.features.length} Features`}
            </button>
          )}

          {/* CTA */}
          <div className="mt-auto pt-5">
            <button
              onClick={() => setShowModal(true)}
              className="btn-gold w-full py-3 rounded-xl uppercase tracking-widest font-rajdhani font-700 text-sm"
            >
              Select This Template
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <OrderModal template={template} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}
