import { useEffect, useState } from 'react';
import { Flame, Trash2, RefreshCw, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface Order {
  id: string;
  template: { id: string; name: string; price: number };
  form: {
    customerName: string;
    businessName: string;
    businessPhone: string;
    businessEmail: string;
    businessAddress: string;
    vibe: string;
    slogans: string;
    additionalNotes: string;
    images: string[];
  };
  createdAt: string;
  status: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending_payment: 'text-yellow-400 border-yellow-600/40 bg-yellow-900/20',
  in_progress: 'text-blue-400 border-blue-600/40 bg-blue-900/20',
  completed: 'text-green-400 border-green-600/40 bg-green-900/20',
};

const STATUS_LABELS: Record<string, string> = {
  pending_payment: '⏳ Pending Payment',
  in_progress: '🔥 In Progress',
  completed: '✅ Completed',
};

export default function AdminOrdersPage() {
  const [pin, setPin] = useState('');
  const [authed, setAuthed] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');

  const ADMIN_PIN = '4793'; // Last 4 of phone number

  const loadOrders = () => {
    const raw = localStorage.getItem('forge_orders') || '[]';
    const parsed: Order[] = JSON.parse(raw);
    setOrders(parsed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  };

  useEffect(() => {
    if (authed) loadOrders();
  }, [authed]);

  const handleLogin = () => {
    if (pin === ADMIN_PIN) {
      setAuthed(true);
      setError('');
    } else {
      setError('Incorrect PIN. Try again.');
    }
  };

  const updateStatus = (id: string, newStatus: string) => {
    const updated = orders.map((o) => (o.id === id ? { ...o, status: newStatus } : o));
    setOrders(updated);
    localStorage.setItem('forge_orders', JSON.stringify(updated));
  };

  const deleteOrder = (id: string) => {
    const updated = orders.filter((o) => o.id !== id);
    setOrders(updated);
    localStorage.setItem('forge_orders', JSON.stringify(updated));
  };

  const clearAll = () => {
    if (confirm('Delete ALL orders? This cannot be undone.')) {
      localStorage.removeItem('forge_orders');
      setOrders([]);
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen pt-24 section-dark flex items-center justify-center">
        <div className="forge-card p-10 rounded-3xl border border-yellow-600/30 w-full max-w-sm text-center">
          <Flame className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="font-bebas text-3xl text-white tracking-widest mb-2">ADMIN ACCESS</h2>
          <p className="text-gray-500 text-sm font-rajdhani mb-6">Forge Mode Order Dashboard</p>
          <input
            type="password"
            className="forge-input w-full px-4 py-3 rounded-xl text-center text-2xl tracking-widest mb-3"
            placeholder="Enter PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            maxLength={4}
          />
          {error && <p className="text-red-400 text-sm font-rajdhani mb-3">{error}</p>}
          <button onClick={handleLogin} className="btn-gold w-full py-3 rounded-xl uppercase tracking-widest font-rajdhani font-700">
            Access Orders
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 section-dark">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-bebas text-5xl text-white tracking-widest">
              ORDER <span className="text-gold-gradient">DASHBOARD</span>
            </h1>
            <p className="text-gray-500 font-rajdhani tracking-wide text-sm mt-1">
              {orders.length} total order{orders.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadOrders}
              className="border border-yellow-900/40 text-yellow-600 hover:text-yellow-400 px-4 py-2 rounded-lg font-rajdhani text-sm flex items-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              onClick={clearAll}
              className="border border-red-900/40 text-red-600 hover:text-red-400 px-4 py-2 rounded-lg font-rajdhani text-sm flex items-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[
            { label: 'Pending Payment', count: orders.filter(o => o.status === 'pending_payment').length, icon: <Clock className="w-5 h-5" />, color: 'text-yellow-400' },
            { label: 'In Progress', count: orders.filter(o => o.status === 'in_progress').length, icon: <Flame className="w-5 h-5" />, color: 'text-red-400' },
            { label: 'Completed', count: orders.filter(o => o.status === 'completed').length, icon: <CheckCircle className="w-5 h-5" />, color: 'text-green-400' },
          ].map((s, i) => (
            <div key={i} className="forge-card p-5 rounded-xl flex items-center gap-4">
              <div className={s.color}>{s.icon}</div>
              <div>
                <p className={`font-bebas text-3xl ${s.color}`}>{s.count}</p>
                <p className="text-gray-500 text-sm font-rajdhani">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Orders */}
        {orders.length === 0 ? (
          <div className="text-center py-20">
            <AlertCircle className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="font-bebas text-2xl text-gray-600 tracking-widest">NO ORDERS YET</p>
            <p className="text-gray-700 font-rajdhani mt-2">Orders will appear here when customers complete the order form.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="forge-card rounded-2xl p-6 border border-yellow-900/20">
                <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-rajdhani font-700 text-xl text-white">{order.form.businessName || order.form.customerName}</h3>
                      <span className={`text-xs px-3 py-1 rounded-full border font-rajdhani font-600 ${STATUS_COLORS[order.status] || 'text-gray-400 border-gray-700 bg-gray-900/20'}`}>
                        {STATUS_LABELS[order.status] || order.status}
                      </span>
                    </div>
                    <p className="text-yellow-500 font-rajdhani text-sm mt-1">{order.template.name} — ${order.template.price}</p>
                    <p className="text-gray-600 text-xs font-rajdhani mt-1">
                      Order #{order.id} · {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <select
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                      className="forge-input px-3 py-1.5 rounded-lg text-xs"
                    >
                      <option value="pending_payment">Pending Payment</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                    <button
                      onClick={() => deleteOrder(order.id)}
                      className="text-red-700 hover:text-red-500 transition-colors p-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="forge-divider mb-4" />

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Contact</p>
                    <p className="text-gray-300 font-rajdhani">{order.form.customerName}</p>
                    <a href={`mailto:${order.form.businessEmail}`} className="text-yellow-600 hover:text-yellow-400 font-rajdhani text-xs break-all">{order.form.businessEmail}</a>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Phone</p>
                    <a href={`tel:${order.form.businessPhone}`} className="text-gray-300 font-rajdhani hover:text-yellow-400">{order.form.businessPhone}</a>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Address</p>
                    <p className="text-gray-300 font-rajdhani">{order.form.businessAddress || '—'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Vibe</p>
                    <p className="text-gray-300 font-rajdhani">{order.form.vibe || '—'}</p>
                  </div>
                  {order.form.slogans && (
                    <div className="col-span-2">
                      <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Slogans</p>
                      <p className="text-gray-300 font-rajdhani">{order.form.slogans}</p>
                    </div>
                  )}
                  {order.form.additionalNotes && (
                    <div className="col-span-2 md:col-span-4">
                      <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Notes</p>
                      <p className="text-gray-300 font-rajdhani leading-relaxed">{order.form.additionalNotes}</p>
                    </div>
                  )}
                  {order.form.images?.length > 0 && (
                    <div className="col-span-2">
                      <p className="text-gray-600 font-rajdhani tracking-widest text-xs uppercase">Images</p>
                      <p className="text-gray-400 font-rajdhani text-xs">{order.form.images.join(', ')}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
