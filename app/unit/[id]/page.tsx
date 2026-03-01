

'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UnitData } from '@/lib/db';
import { getUnitsAction, updateUnitAction } from '@/app/actions';
import { analyzeMeterImage } from '@/lib/gemini';
import { ArrowLeft, Camera, Save, FileText, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function UnitPage({ params }: { params: Promise<{ id: string }> }) {
  const [unit, setUnit] = useState<UnitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState<'water' | 'electric' | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [activeUploadType, setActiveUploadType] = useState<'water' | 'electric' | null>(null);
  const router = useRouter();
  
  const [unwrappedParams, setUnwrappedParams] = useState<{ id: string } | null>(null);

  useEffect(() => {
    params.then(setUnwrappedParams);
  }, [params]);

  const loadUnit = async (id: string) => {
    const units = await getUnitsAction();
    const found = units.find(u => u.id === id);
    if (found) setUnit(found);
    setLoading(false);
  };

  useEffect(() => {
    if (unwrappedParams) {
      loadUnit(unwrappedParams.id);
    }
  }, [unwrappedParams]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadType) return;

    setAnalyzing(activeUploadType);
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      const reading = await analyzeMeterImage(base64, activeUploadType);
      
      if (reading !== null && unit) {
        setUnit({
          ...unit,
          [activeUploadType === 'electric' ? 'currElec' : 'currWater']: reading
        });
      } else {
        alert('ไม่สามารถอ่านค่าจากภาพได้ กรุณาลองใหม่หรือกรอกด้วยตนเอง');
      }
      setAnalyzing(null);
      setActiveUploadType(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const triggerCamera = (type: 'water' | 'electric') => {
    setActiveUploadType(type);
    fileInputRef.current?.click();
  };

  const handleSave = async () => {
    if (!unit) return;
    setSaving(true);
    await updateUnitAction(unit);
    setSaving(false);
    alert('บันทึกข้อมูลเรียบร้อย');
  };

  const generatePDF = async () => {
    if (!unit || !invoiceRef.current) return;

    try {
      const canvas = await html2canvas(invoiceRef.current, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice_${unit.name}.pdf`);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      alert('เกิดข้อผิดพลาดในการสร้าง PDF');
    }
  };

  if (loading || !unit) return <div className="p-8 text-center">กำลังโหลด...</div>;

  const elecRate = 7;
  const waterRate = 20;
  const elecUsage = Math.max(0, unit.currElec - unit.prevElec);
  const waterUsage = Math.max(0, unit.currWater - unit.prevWater);
  
  let waterCost = 0;
  if (waterUsage < 3) {
    waterCost = 50;
  } else {
    waterCost = waterUsage * waterRate;
  }

  const elecCost = elecUsage * elecRate;
  const total = unit.rentAmount + elecCost + waterCost;

  const today = new Date();
  const thaiMonth = today.toLocaleDateString('th-TH', { month: 'long' });
  const thaiYear = today.getFullYear() + 543;
  const docDate = `28 ${thaiMonth} ${thaiYear}`;
  const billMonth = `${thaiMonth} ${thaiYear}`;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => router.push('/')} className="flex items-center text-slate-500 hover:text-slate-800 mb-6">
          <ArrowLeft size={20} className="mr-2" /> กลับหน้าหลัก
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Editor Column */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-fit">
            <h1 className="text-2xl font-bold text-slate-800 mb-6">บันทึกข้อมูล ห้อง {unit.name}</h1>
            
            <div className="space-y-6">
              {/* Tenant Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อผู้เช่า</label>
                  <input
                    type="text"
                    value={unit.tenantName}
                    onChange={(e) => setUnit({ ...unit, tenantName: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">ค่าเช่า (บาท)</label>
                  <input
                    type="number"
                    value={unit.rentAmount}
                    onChange={(e) => setUnit({ ...unit, rentAmount: Number(e.target.value) })}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Electric Meter */}
              <div>
                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center">
                  <span className="w-2 h-6 bg-yellow-400 rounded-full mr-2"></span>
                  มิเตอร์ไฟฟ้า (หน่วยละ 7 บาท)
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">เลขครั้งก่อน</label>
                    <input
                      type="number"
                      value={unit.prevElec}
                      onChange={(e) => setUnit({ ...unit, prevElec: Number(e.target.value) })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">เลขปัจจุบัน</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={unit.currElec}
                        onChange={(e) => setUnit({ ...unit, currElec: Number(e.target.value) })}
                        className="w-full p-2 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={() => triggerCamera('electric')}
                        disabled={analyzing !== null}
                        className="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 disabled:opacity-50"
                      >
                        {analyzing === 'electric' ? <Loader2 className="animate-spin" /> : <Camera size={20} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Water Meter */}
              <div>
                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center">
                  <span className="w-2 h-6 bg-blue-400 rounded-full mr-2"></span>
                  มิเตอร์น้ำ (หน่วยละ 20 บาท / ขั้นต่ำ 50)
                </h3>
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">เลขครั้งก่อน</label>
                    <input
                      type="number"
                      value={unit.prevWater}
                      onChange={(e) => setUnit({ ...unit, prevWater: Number(e.target.value) })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">เลขปัจจุบัน</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={unit.currWater}
                        onChange={(e) => setUnit({ ...unit, currWater: Number(e.target.value) })}
                        className="w-full p-2 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={() => triggerCamera('water')}
                        disabled={analyzing !== null}
                        className="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 disabled:opacity-50"
                      >
                        {analyzing === 'water' ? <Loader2 className="animate-spin" /> : <Camera size={20} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={fileInputRef}
                className="hidden"
                onChange={handleImageUpload}
              />

              <div className="flex gap-4 pt-6">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-slate-800 text-white py-3 rounded-xl font-medium hover:bg-slate-900 transition-colors flex justify-center items-center gap-2"
                >
                  {saving ? <Loader2 className="animate-spin" /> : <Save size={20} />}
                  บันทึก
                </button>
                <button
                  onClick={generatePDF}
                  className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition-colors flex justify-center items-center gap-2"
                >
                  <FileText size={20} />
                  พิมพ์บิล
                </button>
              </div>
            </div>
          </div>

          {/* Invoice Preview (Hidden off-screen usually, but visible here for preview) */}
          <div className="overflow-auto">
            <div 
              ref={invoiceRef} 
              className="bg-white p-8 min-w-[800px] border border-gray-300 shadow-lg text-black font-sans relative"
              style={{ fontFamily: "'Sarabun', sans-serif" }} // Ensure a Thai font is available via Google Fonts in layout
            >
              {/* Header */}
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold">บ้านเลขที่ 272/1 หมู่ที่ 2 ต.ธงชัย อ.เมืองเพชรบุรี จ.เพชรบุรี 76000 โทร. 097-0944164 (พี่วร)</h2>
              </div>

              <div className="flex justify-between mb-4 text-lg">
                <div>เลขที่ห้องพัก : <span className="font-bold">{unit.name}</span></div>
                <div>ชื่อลูกค้า : <span className="font-bold">{unit.tenantName}</span></div>
                <div>วันที่ออกเอกสาร : <span className="font-bold">{docDate}</span></div>
              </div>

              {/* Table */}
              <table className="w-full border-collapse border border-black mb-4 text-lg">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black p-2 w-12 text-center">ที่</th>
                    <th className="border border-black p-2 text-left">รายการ</th>
                    <th className="border border-black p-2 w-32 text-center">จำนวน/หน่วย</th>
                    <th className="border border-black p-2 w-32 text-right">ราคา/หน่วย</th>
                    <th className="border border-black p-2 w-32 text-right">ยอดเงิน</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-2 text-center">1</td>
                    <td className="border border-black p-2">ค่าเช่าห้องพักรายเดือน {billMonth}</td>
                    <td className="border border-black p-2 text-center">1</td>
                    <td className="border border-black p-2 text-right">2,500.00</td>
                    <td className="border border-black p-2 text-right">{unit.rentAmount.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 text-center">2</td>
                    <td className="border border-black p-2">ค่าไฟเลขที่ {unit.prevElec} ถึงเลขที่ {unit.currElec}</td>
                    <td className="border border-black p-2 text-center">{elecUsage}</td>
                    <td className="border border-black p-2 text-right">7.00</td>
                    <td className="border border-black p-2 text-right">{elecCost.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 text-center">3</td>
                    <td className="border border-black p-2">ค่าน้ำเลขที่ {unit.prevWater} ถึงเลขที่ {unit.currWater}</td>
                    <td className="border border-black p-2 text-center">{waterUsage}</td>
                    <td className="border border-black p-2 text-right">{waterUsage < 3 ? 'เหมา' : '20.00'}</td>
                    <td className="border border-black p-2 text-right">{waterCost.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                  </tr>
                  <tr>
                    <td className="border border-black p-2 text-center"></td>
                    <td className="border border-black p-2">ค่ายามบ้านพี่หมวย</td>
                    <td className="border border-black p-2 text-center"></td>
                    <td className="border border-black p-2 text-right"></td>
                    <td className="border border-black p-2 text-right">0.00</td>
                  </tr>
                  <tr className="font-bold bg-gray-50">
                    <td className="border border-black p-2 text-center"></td>
                    <td className="border border-black p-2">รวม</td>
                    <td className="border border-black p-2 text-center"></td>
                    <td className="border border-black p-2 text-right"></td>
                    <td className="border border-black p-2 text-right">{total.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                  </tr>
                </tbody>
              </table>

              {/* Footer Section */}
              <div className="flex mt-4">
                <div className="w-2/3 pr-4">
                  <div className="mb-8">
                    <p className="mb-2">หมายเหตุ :</p>
                    <div className="h-20 border border-black p-2"></div>
                  </div>
                  <div>
                    <p>ลงชื่อ ถาวนิจ จินดารัตน์ ผู้แจ้ง</p>
                  </div>
                </div>
                <div className="w-1/3">
                  <div className="border border-black">
                    <div className="flex justify-between p-2 border-b border-black">
                      <span>ส่วนลดเงินคิดภาษี</span>
                      <span>0</span>
                      <span>0.00</span>
                    </div>
                    <div className="flex justify-between p-2 border-b border-black">
                      <span>คงเหลือ</span>
                      <span>0.00</span>
                    </div>
                    <div className="flex justify-between p-2 border-b border-black">
                      <span>ยอดเงินก่อนคิดภาษี</span>
                      <span>0.00</span>
                    </div>
                    <div className="flex justify-between p-2">
                      <span>ภาษีมูลค่าเพิ่ม 0.00 % เป็นเงิน</span>
                      <span>0.00</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="mt-8 text-sm">
                <p className="font-bold underline mb-2">หมายเหตุ : ขอแจ้งผู้เช่า</p>
                <ol className="list-decimal pl-5 space-y-1">
                  <li>ทางหอพักจะเริ่มจดมิเตอร์น้ำ-ไฟ ทุกวันที่ 30 ของทุกเดือน</li>
                  <li>กำหนดชำระค่าเช่า ภายในวันที่ 1-5 ของเดือน หลังจากวันที่ 5 ไปแล้ว จะดำเนินการปรับวันละ 50 บาท</li>
                  <li>
                    หากท่านใช้น้ำตามมิเตอร์ <span className="text-red-600 font-bold">ไม่ถึง 3 หน่วย ท่านต้องจ่าย 50 บาท</span> แต่ถ้าท่าน <span className="text-red-600 font-bold">ใช้ถึง 3 หน่วย ขึ้นไป จ่ายเป็นปกติหน่วยละ 20 บาท</span>
                  </li>
                </ol>
              </div>
            </div>
            <p className="text-center text-sm text-slate-500 mt-2">ตัวอย่างใบแจ้งหนี้ (จะถูกบันทึกเป็น PDF)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
