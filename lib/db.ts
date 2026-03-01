
import fs from 'fs/promises';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

export interface UnitData {
  id: string;
  name: string; // e.g., "01", "02"
  tenantName: string;
  rentAmount: number;
  prevElec: number;
  currElec: number;
  prevWater: number;
  currWater: number;
  lastUpdated: string; // ISO date
}

const INITIAL_DATA: UnitData[] = Array.from({ length: 7 }, (_, i) => ({
  id: String(i + 1).padStart(2, '0'),
  name: String(i + 1).padStart(2, '0'),
  tenantName: `ผู้เช่าห้อง ${String(i + 1).padStart(2, '0')}`,
  rentAmount: 2500,
  prevElec: 0,
  currElec: 0,
  prevWater: 0,
  currWater: 0,
  lastUpdated: new Date().toISOString(),
}));

async function ensureDb() {
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(INITIAL_DATA, null, 2));
  }
}

export async function getUnits(): Promise<UnitData[]> {
  await ensureDb();
  const data = await fs.readFile(DB_PATH, 'utf-8');
  return JSON.parse(data);
}

export async function updateUnit(unit: UnitData): Promise<void> {
  await ensureDb();
  const units = await getUnits();
  const index = units.findIndex((u) => u.id === unit.id);
  if (index !== -1) {
    units[index] = unit;
    await fs.writeFile(DB_PATH, JSON.stringify(units, null, 2));
  }
}

export async function resetMonth(): Promise<void> {
  await ensureDb();
  const units = await getUnits();
  const newUnits = units.map(u => ({
    ...u,
    prevElec: u.currElec > 0 ? u.currElec : u.prevElec,
    currElec: 0,
    prevWater: u.currWater > 0 ? u.currWater : u.prevWater,
    currWater: 0,
    lastUpdated: new Date().toISOString()
  }));
  await fs.writeFile(DB_PATH, JSON.stringify(newUnits, null, 2));
}
