
'use client';

import { useState, useEffect } from 'react';
import { UnitData } from '@/lib/db';
import { getUnitsAction, resetMonthAction } from '@/app/actions';
import Link from 'next/link';
import { FileText, RefreshCw, Home } from 'lucide-react';

export default function Dashboard() {
  const [units, setUnits] = useState<UnitData[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const data = await getUnitsAction();
    setUnits(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleNewMonth = async () => {
    if (confirm('คุณต้องการเริ่มเดือนใหม่ใช่หรือไม่? ข้อมูลเลขมิเตอร์ปัจจุบันจะถูกย้ายไปเป็นเลขมิเตอร์ก่อนหน้า')) {
      await resetMonthAction();
      await loadData();
    }
  };

  if (loading) {
    return <div className="p-8 text-center">กำลังโหลดข้อมูล...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-800">ระบบจัดการบิลค่าเช่า</h1>
            <p className="text-slate-500">จัดการมิเตอร์และออกใบแจ้งหนี้</p>
          </div>
          <button
            onClick={handleNewMonth}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <RefreshCw size={18} />
            เริ่มเดือนใหม่
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {units.map((unit) => (
            <Link key={unit.id} href={`/unit/${unit.id}`}>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer group">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-slate-100 p-3 rounded-lg group-hover:bg-indigo-50 transition-colors">
                    <Home className="text-slate-600 group-hover:text-indigo-600" size={24} />
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    unit.currElec > 0 && unit.currWater > 0 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-amber-100 text-amber-700'
                  }`}>
                    {unit.currElec > 0 && unit.currWater > 0 ? 'บันทึกแล้ว' : 'รอจดมิเตอร์'}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-1">ห้อง {unit.name}</h3>
                <p className="text-sm text-slate-500 mb-4">{unit.tenantName}</p>
                
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex justify-between">
                    <span>มิเตอร์ไฟ:</span>
                    <span className="font-mono">{unit.currElec > 0 ? unit.currElec : '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>มิเตอร์น้ำ:</span>
                    <span className="font-mono">{unit.currWater > 0 ? unit.currWater : '-'}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
