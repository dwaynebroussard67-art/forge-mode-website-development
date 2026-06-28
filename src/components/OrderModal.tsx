import { useState, useRef } from 'react';
import { X, Upload, ChevronRight, CheckCircle, Flame, CreditCard } from 'lucide-react';
import type { Template } from '../data/templates';

interface OrderModalProps {
  template: Template;
  onClose: () => void;
}

interface FormData {
  customerName: string;
  businessName: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  vibe: string;
  slogans: string;
  additionalNotes: string;
  images: File[];
}

const STEPS = ['Your Info', 'Business Details', 'Vision & Vibe', 'Review & Pay'];

export default function OrderModal({ template, onClose }: OrderModalProps) {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormData>({
    customerName: '',
    businessName: '',
    businessPhone: '',
    businessEmail: '',
    businessAddress: '',
    vibe: template.vibe,
    slogans: '',
    additionalNotes: '',
    images: [],
  });

  const update = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setForm((prev) => ({ ...prev, images: [...prev.images, ...files] }));
  };

  const removeImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const canNext = () => {
    if (step === 0) return form.customerName.trim() && form.businessEmail.trim();
    if (step === 1) return form.businessName.trim() && form.businessPhone.trim();
    return true;
  };

  const handleSaveAndPay = async () => {
    setSaving(true);
    // Save to localStorage as a "submission" for the owner to check
    const orders = JSON.parse(localStorage.getItem('forge_orders') || '[]');
    const order = {
      id: Date.now().toString(),
      template: { id: template.id, name: template.name, price: template.price },
      form: { ...form, images: form.images.map((f) => f.name) },
      createdAt: new Date().toISOString(),
      status: 'pending_payment',
    };
    orders.push(order);
    localStorage.setItem('forge_orders', JSON.stringify(orders));

    // Simulate Stripe redirect (in production, you'd call your backend)
    await new Promise((r) => setTimeout(r, 1500));
    setSaving(false);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="forge-card rounded-3xl p-10 max-w-lg w-full text-center border border-yellow-600/30 relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white">
            <X className="w-5 h-5" />
          </button>
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-yellow-600 to-red-900 flex items-center justify-center mx-auto mb-6 pulse-gold">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h2 className="font-bebas text-4xl text-gold-gradient tracking-widest mb-3">ORDER RECEIVED!</h2>
          <p className="text-gray-400 mb-6 leading-relaxed">
            Your <span className="text-yellow-400 font-semibold">{template.name}</span> order has been saved and your payment is being processed.
            We'll reach out to <span className="text-yellow-400">{form.businessEmail}</span> within 24 hours to confirm your build has started.
          </p>
          <div className="forge-divider mb-6" />
          <p className="text-gray-500 text-sm font-rajdhani tracking-wide">
            🔥 If you need to talk before then, call us at{' '}
            <a href="tel:3372964793" className="text-yellow-400">(337) 296-4793</a>
            {' '}— anytime, day or night.
          </p>
          <button onClick={onClose} className="btn-gold mt-8 px-8 py-3 rounded-xl uppercase tracking-widest font-rajdhani font-700 w-full">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="forge-card rounded-3xl w-full max-w-2xl max-h-[95vh] overflow-y-auto border border-yellow-600/30 relative">
        {/* Header */}
        <div className="sticky top-0 bg-[#1C1C1C] border-b border-yellow-900/30 px-6 pt-6 pb-4 rounded-t-3xl z-10">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-1">
            <Flame className="w-5 h-5 text-yellow-500" />
            <h2 className="font-bebas text-2xl text-white tracking-widest">CUSTOMIZE YOUR ORDER</h2>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-yellow-400 font-rajdhani font-600 tracking-wide text-sm">{template.name}</p>
            <span className="text-yellow-400 font-bebas text-2xl">${template.price}</span>
          </div>

          {/* Progress Steps */}
          <div className="flex gap-2 mt-4">
            {STEPS.map((s, i) => (
              <div key={i} className="flex-1">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i <= step ? 'bg-gradient-to-r from-yellow-600 to-red-800' : 'bg-gray-700'
                  }`}
                />
                <p className={`text-xs font-rajdhani tracking-wide mt-1 ${i === step ? 'text-yellow-400' : 'text-gray-600'}`}>
                  {s}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* Step 0: Your Info */}
          {step === 0 && (
            <div className="space-y-5">
              <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide">Your Contact Info</h3>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">YOUR FULL NAME *</label>
                <input
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="John Smith"
                  value={form.customerName}
                  onChange={(e) => update('customerName', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">YOUR EMAIL ADDRESS *</label>
                <input
                  type="email"
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="you@email.com"
                  value={form.businessEmail}
                  onChange={(e) => update('businessEmail', e.target.value)}
                />
              </div>
              <div className="forge-card p-4 rounded-xl border border-yellow-900/30">
                <p className="text-gray-400 text-sm leading-relaxed">
                  <span className="text-yellow-400 font-semibold">📧 We'll use this email</span> to send your order confirmation and communicate with you about your build.
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Business Details */}
          {step === 1 && (
            <div className="space-y-5">
              <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide">Business Details</h3>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">BUSINESS NAME *</label>
                <input
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="Your Business Name LLC"
                  value={form.businessName}
                  onChange={(e) => update('businessName', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">BUSINESS PHONE *</label>
                <input
                  type="tel"
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="(555) 000-0000"
                  value={form.businessPhone}
                  onChange={(e) => update('businessPhone', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">BUSINESS ADDRESS</label>
                <input
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="123 Main St, City, State ZIP"
                  value={form.businessAddress}
                  onChange={(e) => update('businessAddress', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Step 2: Vision & Vibe */}
          {step === 2 && (
            <div className="space-y-5">
              <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide">Your Vision & Vibe</h3>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">VIBE / AESTHETIC</label>
                <input
                  className="forge-input w-full px-4 py-3 rounded-xl"
                  placeholder="e.g. Bold & Dark, Clean & Minimal, Luxe & Gold..."
                  value={form.vibe}
                  onChange={(e) => update('vibe', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">SLOGANS / TAGLINES</label>
                <textarea
                  className="forge-input w-full px-4 py-3 rounded-xl resize-none"
                  rows={3}
                  placeholder="Enter any slogans, taglines, or key phrases you want on your site..."
                  value={form.slogans}
                  onChange={(e) => update('slogans', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">ADDITIONAL NOTES</label>
                <textarea
                  className="forge-input w-full px-4 py-3 rounded-xl resize-none"
                  rows={4}
                  placeholder="Describe anything else you want: colors, sections, specific content, competitor sites you like, anything..."
                  value={form.additionalNotes}
                  onChange={(e) => update('additionalNotes', e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-rajdhani tracking-wider mb-2">UPLOAD IMAGES / LOGO</label>
                <div
                  className="border-2 border-dashed border-yellow-800/40 hover:border-yellow-600/60 rounded-xl p-6 text-center cursor-pointer transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <p className="text-gray-400 text-sm font-rajdhani">Click to upload images, logos, or brand assets</p>
                  <p className="text-gray-600 text-xs mt-1">PNG, JPG, GIF up to 10MB each</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={handleFiles}
                  />
                </div>
                {form.images.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {form.images.map((f, i) => (
                      <div key={i} className="flex items-center justify-between bg-black/30 rounded-lg px-3 py-2">
                        <span className="text-gray-400 text-sm font-rajdhani truncate">{f.name}</span>
                        <button onClick={() => removeImage(i)} className="text-red-500 hover:text-red-400 ml-2 flex-shrink-0">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Review & Pay */}
          {step === 3 && (
            <div className="space-y-5">
              <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide">Review Your Order</h3>

              <div className="forge-card p-5 rounded-xl border border-yellow-600/30 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-rajdhani font-700 text-white text-lg">{template.name}</p>
                    <p className="text-gray-500 text-sm font-rajdhani">{template.category} · {template.pages} Pages · {template.turnaround} Turnaround</p>
                  </div>
                  <span className="font-bebas text-3xl text-yellow-400">${template.price}</span>
                </div>
                <div className="forge-divider" />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Customer</p>
                    <p className="text-gray-300 font-rajdhani">{form.customerName}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Email</p>
                    <p className="text-gray-300 font-rajdhani break-all">{form.businessEmail}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Business</p>
                    <p className="text-gray-300 font-rajdhani">{form.businessName}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Phone</p>
                    <p className="text-gray-300 font-rajdhani">{form.businessPhone}</p>
                  </div>
                  {form.businessAddress && (
                    <div className="col-span-2">
                      <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Address</p>
                      <p className="text-gray-300 font-rajdhani">{form.businessAddress}</p>
                    </div>
                  )}
                  {form.vibe && (
                    <div>
                      <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Vibe</p>
                      <p className="text-gray-300 font-rajdhani">{form.vibe}</p>
                    </div>
                  )}
                  {form.slogans && (
                    <div>
                      <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Slogans</p>
                      <p className="text-gray-300 font-rajdhani">{form.slogans}</p>
                    </div>
                  )}
                  {form.images.length > 0 && (
                    <div className="col-span-2">
                      <p className="text-gray-600 font-rajdhani uppercase tracking-wider text-xs">Images ({form.images.length} file{form.images.length > 1 ? 's' : ''})</p>
                      <p className="text-gray-300 font-rajdhani text-xs">{form.images.map(f => f.name).join(', ')}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-gradient-to-r from-yellow-900/20 to-red-900/20 border border-yellow-800/30 p-4 rounded-xl">
                <p className="text-yellow-400 font-rajdhani font-600 text-sm tracking-wide mb-1">💳 Secure Payment via Stripe</p>
                <p className="text-gray-400 text-xs leading-relaxed">
                  Clicking "Save & Pay" will process your payment of <strong className="text-white">${template.price}</strong> securely through Stripe.
                  Once payment is confirmed, we begin building your site within minutes. Your site will be live within <strong className="text-yellow-400">{template.turnaround}</strong>.
                </p>
              </div>

              <div className="text-center text-gray-500 text-xs font-rajdhani">
                Questions? Call <a href="tel:3372964793" className="text-yellow-400">(337) 296-4793</a> anytime.
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex-1 border border-yellow-900/40 text-gray-400 hover:text-white hover:border-yellow-600/40 py-3 rounded-xl font-rajdhani font-600 tracking-wider uppercase transition-all"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                onClick={() => canNext() && setStep((s) => s + 1)}
                disabled={!canNext()}
                className={`flex-1 py-3 rounded-xl font-rajdhani font-700 tracking-widest uppercase flex items-center justify-center gap-2 transition-all ${
                  canNext()
                    ? 'btn-gold'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                }`}
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSaveAndPay}
                disabled={saving}
                className="flex-1 btn-gold py-4 rounded-xl font-rajdhani font-700 tracking-widest uppercase flex items-center justify-center gap-2 text-lg"
              >
                {saving ? (
                  <>
                    <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    Save & Pay — ${template.price}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
