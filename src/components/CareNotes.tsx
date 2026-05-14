import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, limit, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { FileText, Send, Trash2, User, Edit2, X } from 'lucide-react';
import { format } from 'date-fns';
import { CareNote } from '../types';
import { cn } from '../lib/utils';

export default function CareNotes() {
  const [notes, setNotes] = useState<CareNote[]>([]);
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'notes'), orderBy('timestamp', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CareNote)));
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      if (editingId) {
        await updateDoc(doc(db, 'notes', editingId), {
          content,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'notes'), {
          content,
          timestamp: new Date().toISOString(),
          authorId: 'public_user',
          authorName: 'Caregiver'
        });
      }
      setContent('');
      setEditingId(null);
    } catch (error) {
      console.error("Error adding/updating note:", error);
    }
  };

  const startEdit = (note: CareNote) => {
    if (!note.id) return;
    setEditingId(note.id);
    setContent(note.content);
    // Focus the textarea
    const textarea = document.querySelector('textarea');
    textarea?.focus();
  };

  const cancelEdit = () => {
    setEditingId(null);
    setContent('');
  };

  const deleteNote = async (id: string) => {
    await deleteDoc(doc(db, 'notes', id));
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800 px-1">
        <FileText className="text-emerald-500" size={18} /> Care Logs
      </h2>

      <form onSubmit={handleSubmit} className="relative group">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder={editingId ? "Update observation..." : "Log observations..."}
          className={cn(
            "w-full p-4 pr-14 bg-white border rounded-2xl shadow-sm focus:ring-4 focus:outline-none min-h-[120px] resize-none font-medium text-slate-700 placeholder:text-slate-300 transition-all text-sm",
            editingId ? "border-blue-200 ring-4 ring-blue-500/10" : "border-slate-100 focus:ring-emerald-500/10 focus:border-emerald-500/50"
          )}
        />
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          {editingId && (
            <button 
              type="button"
              onClick={cancelEdit}
              className="bg-slate-100 text-slate-400 p-2.5 rounded-xl hover:bg-slate-200 transition shadow-sm active:scale-95"
            >
              <X size={18} />
            </button>
          )}
          <button 
            type="submit"
            className={cn(
              "p-2.5 rounded-xl transition shadow-lg active:scale-95 text-white",
              editingId ? "bg-blue-600 hover:bg-blue-700" : "bg-slate-900 hover:bg-slate-800"
            )}
          >
            {editingId ? <Send size={18} /> : <Send size={18} />}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {notes.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 border-dashed">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No entries</p>
          </div>
        ) : (
          notes.map(note => {
            return (
              <div key={note.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm relative group overflow-hidden">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                    <User size={14} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 leading-none tracking-tight">{note.authorName}</h4>
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                      {format(new Date(note.timestamp), 'MMM d • HH:mm')}
                    </p>
                  </div>
                  
                  <div className="ml-auto flex items-center gap-1">
                    <button 
                      onClick={() => startEdit(note)}
                      className="p-1.5 text-slate-200 hover:text-blue-500 transition-all"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => note.id && deleteNote(note.id)}
                      className="p-1.5 text-slate-200 hover:text-rose-500 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                
                <div className="border-l-2 border-emerald-500 pl-3 py-0.5">
                  <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed font-medium italic">
                    "{note.content}"
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
