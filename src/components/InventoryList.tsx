import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Package, Plus, AlertTriangle, Minus, Trash2, Edit2 } from 'lucide-react';
import { Supply } from '../types';
import { cn } from '../lib/utils';

export default function InventoryList() {
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    quantity: 10,
    unit: 'pcs',
    minThreshold: 5,
    category: 'Stocks' as const
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'inventory'), (snapshot) => {
      setSupplies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supply)));
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    try {
      if (editingId) {
        await updateDoc(doc(db, 'inventory', editingId), formData);
      } else {
        await addDoc(collection(db, 'inventory'), formData);
      }
      setIsAdding(false);
      setEditingId(null);
      setFormData({ name: '', quantity: 10, unit: 'pcs', minThreshold: 5, category: 'Stocks' });
    } catch (error) {
      console.error("Error adding/updating supply:", error);
    }
  };

  const startEdit = (item: Supply) => {
    if (!item.id) return;
    setEditingId(item.id);
    setFormData({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      minThreshold: item.minThreshold,
      category: item.category as any
    });
    setIsAdding(true);
  };

  const cancelEntry = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ name: '', quantity: 10, unit: 'pcs', minThreshold: 5, category: 'Stocks' });
  };

  const categories: ('Medications' | 'Food' | 'Stocks')[] = ['Medications', 'Food', 'Stocks'];

  const updateQuantity = async (supply: Supply, delta: number) => {
    if (!supply.id) return;
    const newQty = Math.max(0, supply.quantity + delta);
    await updateDoc(doc(db, 'inventory', supply.id), { quantity: newQty });
  };

  const deleteSupply = async (id: string) => {
    await deleteDoc(doc(db, 'inventory', id));
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center px-1">
        <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
          <Package className="text-amber-500" size={18} /> Inventory
        </h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-amber-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-amber-600 transition shadow-lg shadow-amber-100 text-xs font-bold"
        >
          <Plus size={16} /> New Item
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Designation</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-slate-900 text-sm"
                placeholder="e.g. Saline"
              />
            </div>
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Category</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-slate-900 text-sm"
              >
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Quantity</label>
              <input
                type="number"
                value={formData.quantity}
                onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Threshold</label>
              <input
                type="number"
                value={formData.minThreshold}
                onChange={e => setFormData({ ...formData, minThreshold: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={cancelEntry} className="text-xs font-bold text-slate-400 hover:text-slate-600">DISCARD</button>
            <button type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest">
              {editingId ? 'UPDATE ITEM' : 'SAVE ITEM'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-12">
        {categories.map(category => {
          const items = supplies.filter(s => s.category === category || (!s.category && category === 'Stocks'));
          return (
            <div key={category} className="space-y-4">
              <div className="flex items-center gap-3 px-1">
                <div className="h-[2px] flex-1 bg-slate-100"></div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{category}</h3>
                <div className="h-[2px] flex-1 bg-slate-100"></div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {items.length === 0 ? (
                  <div className="col-span-full py-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No items in {category}</p>
                  </div>
                ) : (
                  items.map(item => {
                    const isLow = item.quantity <= item.minThreshold;
                    const percentage = Math.min(100, (item.quantity / (item.minThreshold * 3)) * 100);
                    
                    return (
                      <div key={item.id} className={cn("bg-white p-5 rounded-2xl border transition shadow-sm", isLow ? "border-rose-200 bg-rose-50/40" : "border-slate-100")}>
                        <div className="flex justify-between items-start mb-5">
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 tracking-tight text-sm truncate">{item.name}</h3>
                            <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{item.unit}</p>
                          </div>
                          {isLow && (
                            <div className="flex items-center gap-1 text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded text-[8px] font-black uppercase whitespace-nowrap">
                              Critical
                            </div>
                          )}
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-baseline justify-between">
                            <div className={cn("text-3xl font-black tracking-tighter", isLow ? "text-rose-600" : "text-slate-900")}>
                              {item.quantity}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button 
                                onClick={() => updateQuantity(item, -1)}
                                className="w-8 h-8 bg-slate-50 border border-slate-100 flex items-center justify-center rounded-lg active:scale-90 transition"
                              >
                                <Minus size={14} className="text-slate-400" />
                              </button>
                              <button 
                                onClick={() => updateQuantity(item, 1)}
                                className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg active:scale-90 transition shadow-md shadow-slate-200"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-slate-400 px-0.5">
                              <span>Stock Intensity</span>
                              <span>Min: {item.minThreshold}</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={cn("h-full transition-all duration-700", isLow ? "bg-rose-500" : "bg-blue-500")}
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-slate-50 flex justify-end gap-2">
                          <button 
                            onClick={() => startEdit(item)}
                            className="text-slate-200 hover:text-blue-500 transition-colors p-1"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            onClick={() => item.id && deleteSupply(item.id)}
                            className="text-slate-200 hover:text-rose-400 transition-colors p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
