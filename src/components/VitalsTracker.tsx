import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, limit, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts';
import { Heart, Thermometer, Droplets, Activity, Plus, History, Camera, Trash2, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import { VitalLog } from '../types';
import WoundTracker from './WoundTracker';
import { cn } from '../lib/utils';

export default function VitalsTracker() {
  const [vitals, setVitals] = useState<VitalLog[]>([]);
  const [activeView, setActiveView] = useState<'vitals' | 'wounds'>('vitals');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    heartRate: 75,
    bloodPressure: '120/80',
    temperature: 36.6,
    oxygenSaturation: 98
  });

  useEffect(() => {
    const q = query(collection(db, 'vitals'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as VitalLog));
      setVitals(data.reverse());
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        heartRate: Number(formData.heartRate),
        temperature: Number(formData.temperature),
        oxygenSaturation: Number(formData.oxygenSaturation),
        timestamp: editingId ? vitals.find(v => v.id === editingId)?.timestamp : new Date().toISOString(),
        recordedBy: 'Caregiver'
      };

      if (editingId) {
        await updateDoc(doc(db, 'vitals', editingId), payload);
      } else {
        await addDoc(collection(db, 'vitals'), payload);
      }
      setIsAdding(false);
      setEditingId(null);
      setFormData({
        heartRate: 75,
        bloodPressure: '120/80',
        temperature: 36.6,
        oxygenSaturation: 98
      });
    } catch (error) {
      console.error("Error adding/updating vitals:", error);
    }
  };

  const startEdit = (vital: VitalLog) => {
    if (!vital.id) return;
    setEditingId(vital.id);
    setFormData({
      heartRate: vital.heartRate,
      bloodPressure: vital.bloodPressure,
      temperature: vital.temperature,
      oxygenSaturation: vital.oxygenSaturation
    });
    setIsAdding(true);
  };

  const deleteVital = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'vitals', id));
    } catch (error) {
      console.error("Error deleting vital:", error);
    }
  };

  const cancelEntry = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      heartRate: 75,
      bloodPressure: '120/80',
      temperature: 36.6,
      oxygenSaturation: 98
    });
  };

  const chartData = vitals.slice(-10).map(v => {
    const [sys, dia] = v.bloodPressure.split('/').map(Number);
    return {
      time: format(new Date(v.timestamp), 'HH:mm'),
      hr: v.heartRate,
      temp: v.temperature,
      spo2: v.oxygenSaturation,
      bpRange: [dia || 0, sys || 0],
      sys: sys || 0,
      dia: dia || 0
    };
  });

  return (
    <div className="space-y-8">
      {/* View Switcher */}
      <div className="flex bg-slate-100 p-1 rounded-2xl">
        <button 
          onClick={() => setActiveView('vitals')}
          className={cn(
            "flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2",
            activeView === 'vitals' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          <Activity size={14} /> Vitals
        </button>
        <button 
          onClick={() => setActiveView('wounds')}
          className={cn(
            "flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2",
            activeView === 'wounds' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          <Camera size={14} /> Wound Logger
        </button>
      </div>

      {activeView === 'wounds' ? (
        <WoundTracker />
      ) : (
        <>
          <div className="flex justify-between items-center px-1">
            <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
              <Activity className="text-blue-600" size={18} /> Vitals Monitor
            </h2>
            <button
              onClick={() => setIsAdding(!isAdding)}
              className="bg-blue-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-100 text-xs font-bold"
            >
              <Plus size={16} /> New Log
            </button>
          </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 grid grid-cols-2 gap-4">
          <div className="col-span-full">
            <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Rapid Entry</h3>
          </div>
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Heart Rate</label>
            <input
              type="number"
              value={formData.heartRate}
              onChange={e => setFormData({ ...formData, heartRate: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">BP (mmHg)</label>
            <input
              type="text"
              value={formData.bloodPressure}
              onChange={e => setFormData({ ...formData, bloodPressure: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
              placeholder="120/80"
            />
          </div>
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Temp (°C)</label>
            <input
              type="number"
              step="0.1"
              value={formData.temperature}
              onChange={e => setFormData({ ...formData, temperature: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
            />
          </div>
          <div>
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">SpO2 (%)</label>
            <input
              type="number"
              value={formData.oxygenSaturation}
              onChange={e => setFormData({ ...formData, oxygenSaturation: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900 text-sm"
            />
          </div>
          <div className="col-span-full flex justify-end gap-3 mt-1">
            <button type="button" onClick={cancelEntry} className="text-xs font-bold text-slate-400 hover:text-slate-600">DISCARD</button>
            <button type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest">
              {editingId ? 'UPDATE LOG' : 'COMMIT'}
            </button>
          </div>
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-1.5 bg-rose-50 text-rose-500 rounded-md"><Heart size={14} /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-wider">Pulse</span>
          </div>
          <div className="flex items-baseline gap-1">
            <div className="text-xl font-black text-slate-900 tracking-tighter">{vitals[vitals.length - 1]?.heartRate || '--'}</div>
            <div className="text-[9px] font-bold text-slate-400 uppercase">bpm</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-1.5 bg-blue-50 text-blue-500 rounded-md"><Activity size={14} /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-wider">Pressure</span>
          </div>
          <div className="flex items-baseline gap-1 font-black text-slate-900 tracking-tighter text-xl">
            {vitals[vitals.length - 1]?.bloodPressure || '--/--'}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-1.5 bg-orange-50 text-orange-500 rounded-md"><Thermometer size={14} /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-wider">Temp</span>
          </div>
          <div className="flex items-baseline gap-1">
            <div className="text-xl font-black text-slate-900 tracking-tighter">{vitals[vitals.length - 1]?.temperature || '--'}</div>
            <div className="text-[9px] font-bold text-slate-400 uppercase">°C</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex justify-between items-start mb-3">
            <div className="p-1.5 bg-cyan-50 text-cyan-500 rounded-md"><Droplets size={14} /></div>
            <span className="text-[9px] font-black text-slate-300 uppercase tracking-wider">Oxygen</span>
          </div>
          <div className="flex items-baseline gap-1">
            <div className="text-xl font-black text-slate-900 tracking-tighter">{vitals[vitals.length - 1]?.oxygenSaturation || '--'}</div>
            <div className="text-[9px] font-bold text-slate-400 uppercase">%</div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white p-4 pt-6 rounded-2xl border border-slate-100 shadow-sm h-64">
        <h3 className="text-[9px] font-black text-slate-300 mb-6 px-2 uppercase tracking-[0.2em]">Clinical Trends</h3>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
              itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
            />
            <Area type="monotone" dataKey="bpRange" fill="#3b82f6" fillOpacity={0.1} stroke="none" name="BP Range" />
            <Line type="monotone" dataKey="hr" stroke="#f43f5e" strokeWidth={3} dot={{ r: 3 }} name="Pulse" />
            <Line type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={3} dot={{ r: 3 }} name="Temp" />
            <Line type="monotone" dataKey="spo2" stroke="#06b6d4" strokeWidth={3} dot={{ r: 3 }} name="O2" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* History List */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <History size={16} /> Clinical History
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50/50">
                <th className="px-6 py-4">Timeline</th>
                <th className="px-6 py-4 text-rose-500">Pulse</th>
                <th className="px-6 py-4 text-blue-500">Pressure</th>
                <th className="px-6 py-4 text-orange-500">Temp</th>
                <th className="px-6 py-4 text-cyan-500">O2</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-medium">
              {vitals.slice().reverse().map(v => (
                <tr key={v.id} className="text-xs hover:bg-slate-50/50 transition group">
                  <td className="px-6 py-4 text-slate-900 font-bold">{format(new Date(v.timestamp), 'MMM d, HH:mm')}</td>
                  <td className="px-6 py-4">{v.heartRate} <span className="text-[9px] text-slate-400">BPM</span></td>
                  <td className="px-6 py-4">{v.bloodPressure} <span className="text-[9px] text-slate-400">MMHG</span></td>
                  <td className="px-6 py-4">{v.temperature}°C</td>
                  <td className="px-6 py-4">{v.oxygenSaturation}%</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(v)} className="p-1 text-slate-300 hover:text-blue-500"><Edit2 size={14} /></button>
                      <button onClick={() => v.id && deleteVital(v.id)} className="p-1 text-slate-300 hover:text-rose-500"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
