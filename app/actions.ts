
'use server';

import { getUnits, updateUnit, resetMonth, UnitData } from '@/lib/db';

export async function getUnitsAction() {
  return await getUnits();
}

export async function updateUnitAction(data: UnitData) {
  await updateUnit(data);
}

export async function resetMonthAction() {
  await resetMonth();
}
