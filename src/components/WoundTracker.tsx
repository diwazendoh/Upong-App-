import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, limit, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Camera, Plus, Trash2, Calendar, FileText, Image as ImageIcon, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import { WoundLog } from '../types';

export default function WoundTracker() {
  const [logs, setLogs] = useState<WoundLog[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    imageUrl: '',
    description: ''
  });

  useEffect(() => {
    const q = query(collection(db, 'wound_logs'), orderBy('timestamp', 'desc'), limit(20));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WoundLog)));
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl) return;

    try {
      if (editingId) {
        await updateDoc(doc(db, 'wound_logs', editingId), {
          imageUrl: formData.imageUrl,
          description: formData.description
        });
      } else {
        await addDoc(collection(db, 'wound_logs'), {
          imageUrl: formData.imageUrl,
          description: formData.description,
          timestamp: new Date().toISOString()
        });
      }
      setFormData({ imageUrl: '', description: '' });
      setIsAdding(false);
      setEditingId(null);
    } catch (error) {
      console.error("Error adding/updating wound log:", error);
    }
  };

  const startEdit = (log: WoundLog) => {
    setEditingId(log.id || null);
    setFormData({
      imageUrl: log.imageUrl,
      description: log.description || ''
    });
    setIsAdding(true);
  };

  const cancelEntry = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ imageUrl: '', description: '' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const deleteLog = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'wound_logs', id));
    } catch (error) {
      console.error("Error deleting wound log:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center px-1">
        <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
          <Camera className="text-blue-600" size={18} /> Wound Progress
        </h2>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-100 text-xs font-bold"
          >
            <Plus size={16} /> New Capture
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 space-y-4">
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Direct Capture / Upload</label>
            <div className="relative group">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="wound-upload"
              />
              <label 
                htmlFor="wound-upload"
                className="w-full h-40 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 hover:border-blue-400 transition-all overflow-hidden"
              >
                {formData.imageUrl ? (
                  <img src={formData.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                ) : (
                  <>
                    <Camera className="text-slate-300" size={24} />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Image</span>
                  </>
                )}
              </label>
            </div>
          </div>
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Clinical Note (Optional)</label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm h-20 resize-none"
              placeholder="Appearance, size, healing progress..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={cancelEntry} className="text-xs font-bold text-slate-400 hover:text-slate-600">DISCARD</button>
            <button type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest">
              {editingId ? 'UPDATE LOG' : 'SAVE LOG'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {logs.length === 0 ? (
          <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-slate-100 border-dashed">
            <ImageIcon size={24} className="mx-auto mb-3 text-slate-100" />
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No progress shots</p>
          </div>
        ) : (
          logs.map(log => (
            <div key={log.id} className="group relative bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden aspect-square">
              <img 
                src={log.imageUrl} 
                alt="Wound Log" 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                <div className="flex items-center justify-between">
                  <div className="text-[8px] font-black text-white uppercase tracking-widest leading-tight">
                    {format(new Date(log.timestamp), 'MMM d')}<br/>
                    {format(new Date(log.timestamp), 'HH:mm')}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => startEdit(log)}
                      className="p-1.5 bg-white/20 text-white rounded-lg hover:bg-white/40 backdrop-blur-sm transition-colors"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button 
                      onClick={() => log.id && deleteLog(log.id)}
                      className="p-1.5 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
