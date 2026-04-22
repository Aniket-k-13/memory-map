import Dexie, { type Table } from 'dexie';

export interface Memory {
  id: string;
  title: string;
  description: string;
  tags: string[];
  people: string[];
  location?: {
    lat: number;
    lng: number;
    name?: string;
  };
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  synced: number; // 0 or 1
}

export class MyDatabase extends Dexie {
  memories!: Table<Memory>;

  constructor() {
    super('MemoryGraphDB');
    this.version(1).stores({
      memories: 'id, title, date, synced, *tags, *people'
    });
  }
}

export const db = new MyDatabase();

// Types for Graph
export interface Node extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  type: 'memory' | 'tag' | 'person' | 'location';
  data?: any;
}

export interface Link extends d3.SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
  type: 'tag' | 'person' | 'location';
}
