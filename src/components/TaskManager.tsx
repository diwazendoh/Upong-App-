import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, onSnapshot, updateDoc, doc, deleteDoc, runTransaction } from 'firebase/firestore';
import { CheckCircle2, Circle, Clock, Plus, Trash2, Repeat, Bell, Package, Minus, Edit2 } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { Task, Frequency, Supply, ItemDeduction } from '../types';
import { cn } from '../lib/utils';

export default function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTask, setNewTask] = useState<{
    title: string;
    time: string;
    frequency: Frequency;
    deductions: ItemDeduction[];
  }>({
    title: '',
    time: '08:00',
    frequency: Frequency.DAILY,
    deductions: []
  });

  useEffect(() => {
    const qTasks = query(collection(db, 'tasks'));
    const unsubscribeTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
    });

    const qSupplies = query(collection(db, 'inventory'));
    const unsubscribeSupplies = onSnapshot(qSupplies, (snapshot) => {
      setSupplies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supply)));
    });

    return () => {
      unsubscribeTasks();
      unsubscribeSupplies();
    };
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;
    try {
      if (editingId) {
        await updateDoc(doc(db, 'tasks', editingId), {
          ...newTask
        });
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...newTask,
          isCompleted: false,
          lastCompletedDate: null
        });
      }
      setIsAdding(false);
      setEditingId(null);
      setNewTask({ title: '', time: '08:00', frequency: Frequency.DAILY, deductions: [] });
    } catch (error) {
      console.error("Error adding/updating task:", error);
    }
  };

  const startEdit = (task: Task) => {
    if (!task.id) return;
    setEditingId(task.id);
    setNewTask({
      title: task.title,
      time: task.time,
      frequency: task.frequency,
      deductions: task.deductions || []
    });
    setIsAdding(true);
  };

  const cancelEntry = () => {
    setIsAdding(false);
    setEditingId(null);
    setNewTask({ title: '', time: '08:00', frequency: Frequency.DAILY, deductions: [] });
  };

  const toggleComplete = async (task: Task) => {
    if (!task.id) return;
    const today = new Date().toISOString().split('T')[0];
    const isNowCompleting = task.frequency === Frequency.DAILY 
      ? task.lastCompletedDate !== today 
      : !task.isCompleted;

    try {
      // If completing, perform inventory deductions
      if (isNowCompleting && task.deductions && task.deductions.length > 0) {
        await runTransaction(db, async (transaction) => {
          for (const deduction of task.deductions!) {
            const supplyRef = doc(db, 'inventory', deduction.supplyId);
            const supplyDoc = await transaction.get(supplyRef);
            if (supplyDoc.exists()) {
              const currentQty = supplyDoc.data().quantity;
              transaction.update(supplyRef, { 
                quantity: Math.max(0, currentQty - deduction.amount) 
              });
            }
          }
        });
      }

      if (task.frequency === Frequency.DAILY) {
        await updateDoc(doc(db, 'tasks', task.id), {
          isCompleted: isNowCompleting,
          lastCompletedDate: isNowCompleting ? today : null
        });
      } else {
        await updateDoc(doc(db, 'tasks', task.id), {
          isCompleted: isNowCompleting
        });
      }
    } catch (error) {
      console.error("Error toggling task:", error);
    }
  };

  const addDeduction = (supplyId: string) => {
    const supply = supplies.find(s => s.id === supplyId);
    if (!supply) return;
    if (newTask.deductions.some(d => d.supplyId === supplyId)) return;
    
    setNewTask({
      ...newTask,
      deductions: [...newTask.deductions, { supplyId, supplyName: supply.name, amount: 1 }]
    });
  };

  const removeDeduction = (supplyId: string) => {
    setNewTask({
      ...newTask,
      deductions: newTask.deductions.filter(d => d.supplyId !== supplyId)
    });
  };

  const updateDeductionAmount = (supplyId: string, amount: number) => {
    setNewTask({
      ...newTask,
      deductions: newTask.deductions.map(d => d.supplyId === supplyId ? { ...d, amount: Math.max(1, amount) } : d)
    });
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, 'tasks', id));
  };

  // Logic to determine if a daily task is "due" today
  const isTaskCompletedToday = (task: Task) => {
    if (task.frequency === Frequency.DAILY) {
      const today = new Date().toISOString().split('T')[0];
      return task.lastCompletedDate === today;
    }
    return task.isCompleted;
  };

  const sortedTasks = tasks.sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center px-1">
        <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
          <Clock className="text-blue-600" size={18} /> Daily Routine
        </h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-100 text-xs font-bold"
        >
          <Plus size={16} /> New
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddTask} className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col gap-4">
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Description</label>
            <input
              type="text"
              value={newTask.title}
              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
              placeholder="Morning Meds"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Schedule</label>
              <input
                type="time"
                value={newTask.time}
                onChange={e => setNewTask({ ...newTask, time: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Frequency</label>
              <select
                value={newTask.frequency}
                onChange={e => setNewTask({ ...newTask, frequency: e.target.value as Frequency })}
                className="w-full p-2.5 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
              >
                <option value={Frequency.DAILY}>Daily</option>
                <option value={Frequency.ONCE}>Once</option>
              </select>
            </div>
          </div>

          {/* Deductions Section */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Inventory Linked Items</label>
              <select 
                onChange={(e) => addDeduction(e.target.value)}
                className="text-[9px] font-black bg-slate-100 px-2 py-1 rounded uppercase tracking-wider outline-none border-none"
                value=""
              >
                <option value="" disabled>+ Add Link</option>
                {supplies.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.quantity})</option>
                ))}
              </select>
            </div>
            
            <div className="space-y-2">
              {newTask.deductions.map(d => (
                <div key={d.supplyId} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-700">{d.supplyName}</span>
                  <div className="flex items-center gap-2">
                    <input 
                      type="number" 
                      value={d.amount}
                      onChange={(e) => updateDeductionAmount(d.supplyId, Number(e.target.value))}
                      className="w-12 p-1 bg-white border border-slate-200 rounded text-center text-xs font-black"
                    />
                    <button type="button" onClick={() => removeDeduction(d.supplyId)} className="text-slate-300 hover:text-rose-500">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={cancelEntry} className="text-xs font-bold text-slate-400 hover:text-slate-600">DISCARD</button>
            <button type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest">
              {editingId ? 'UPDATE TASK' : 'ADD TASK'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-50 overflow-hidden">
        {sortedTasks.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-100">
              <Bell size={20} />
            </div>
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Routine Clear</p>
          </div>
        ) : (
          sortedTasks.map(task => {
            const completed = isTaskCompletedToday(task);
            return (
              <div key={task.id} className={cn("p-4 flex items-center gap-4 group transition-all", completed && "bg-blue-50/20")}>
                <button 
                  onClick={() => toggleComplete(task)}
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center border-2 transition-all", 
                    completed 
                      ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-50" 
                      : "border-slate-200 text-transparent hover:border-blue-400"
                  )}
                >
                  <CheckCircle2 size={14} strokeWidth={4} className={cn(completed ? "opacity-100" : "opacity-0")} />
                </button>
                <div className="flex-1 min-w-0">
                  <h3 className={cn("text-sm font-bold tracking-tight transition-all truncate", completed ? "text-slate-300 line-through" : "text-slate-900")}>
                    {task.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[9px] uppercase font-black tracking-widest text-slate-400">
                      {task.time}
                    </span>
                    {task.frequency === Frequency.DAILY && (
                      <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 bg-blue-50 text-blue-500 rounded">
                        Daily
                      </span>
                    )}
                    {task.deductions && task.deductions.length > 0 && (
                      <div className="flex items-center gap-1 text-[8px] font-black uppercase text-amber-500">
                        <Package size={10} /> {task.deductions.length} Linked
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => startEdit(task)}
                    className="p-1.5 text-slate-200 hover:text-blue-500 transition-all sm:opacity-0 group-hover:opacity-100"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => task.id && deleteTask(task.id)}
                    className="p-1.5 text-slate-200 hover:text-rose-500 transition-all sm:opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
