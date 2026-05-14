export enum Frequency {
  DAILY = 'daily',
  ONCE = 'once'
}

export interface VitalLog {
  id?: string;
  heartRate: number;
  bloodPressure: string;
  temperature: number;
  oxygenSaturation: number;
  timestamp: string;
  recordedBy: string;
}

export interface CareNote {
  id?: string;
  content: string;
  timestamp: string;
  authorId: string;
  authorName: string;
}

export interface ItemDeduction {
  supplyId: string;
  supplyName: string;
  amount: number;
}

export interface Task {
  id?: string;
  title: string;
  time: string; // HH:mm
  frequency: Frequency;
  isCompleted: boolean;
  dueDate?: string;
  lastCompletedDate?: string;
  deductions?: ItemDeduction[];
}

export interface WoundLog {
  id?: string;
  imageUrl: string;
  description: string;
  timestamp: string;
}

export interface Supply {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  category: 'Medications' | 'Food' | 'Stocks';
}
