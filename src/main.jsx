import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Wallet, TrendingUp, Receipt, CalendarDays, LogOut, Plus, Trash2, Coffee, Download, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const today = () => new Date().toLocaleDateString('en-CA');
const monthNow = () => today().slice(0,7);
const money = n => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const thDate = s => new Date(s+'T00:00:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'});
const monthLabel = s => new Date(s+'-01T00:00:00').toLocaleDateString('th-TH',{month:'long',year:'numeric'});

function App() {
  const [session,setSession] = useState(null);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [authMode,setAuthMode] = useState('login');
  const [authError,setAuthError] = useState('');
  const [tab,setTab] = useState('overview');
  const [month,setMonth] = useState(monthNow());
  const [sales,setSales] = useState([]);
  const [expenses,setExpenses] = useState([]);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState('');
  const [saleDate,setSaleDate] = useState(today());
  const [cash,setCash] = useState('');
  const [transfer,setTransfer] = useState('');
  const [expenseDate,setExpenseDate] = useState(today());
  const [expenseCash,setExpenseCash] = useState('');
  const [expenseTransfer,setExpenseTransfer] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  }, []);

  async function loadData() {
    if (!session?.user) return;
    setLoading(true); setNotice('');
    const start = `${month}-01`;
    const endDate = new Date(Number(month.slice(0,4)), Number(month.slice(5,7)), 0).getDate();
    const end = `${month}-${String(endDate).padStart(2,'0')}`;
    const [a,b] = await Promise.all([
      supabase.from('daily_sales').select('*').gte('sale_date',start).lte('sale_date',end).order('sale_date',{ascending:false}),
      supabase.from('expenses').select('*').gte('expense_date',start).lte('expense_date',end).order('expense_date',{ascending:false})
    ]);
    const err = a.error || b.error;
    if (err) setNotice('โหลดข้อมูลไม่สำเร็จ: '+err.message);
    else {setSales(a.data||[]);setExpenses(b.data||[]);}
    setLoading(false);
  }
  useEffect(()=>{loadData();},[session,month]);

  async function signIn(e) {
    e.preventDefault(); setAuthError('');
    const fn = authMode==='login' ? supabase.auth.signInWithPassword({email,password}) : supabase.auth.signUp({email,password});
    const {error} = await fn;
    if(error) setAuthError(error.message);
    else if(authMode==='signup') setAuthError('สมัครแล้ว หากเปิดยืนยันอีเมล ให้ตรวจสอบอีเมลก่อนเข้าสู่ระบบ');
  }
  async function addRecord(table, values, reset) {
    const {error} = await supabase.from(table).insert({...values,user_id:session.user.id});
    if(error) setNotice('บันทึกไม่สำเร็จ: '+error.message);
    else {reset(); setNotice('บันทึกข้อมูลเรียบร้อย'); loadData();}
  }
  async function removeRecord(table,id) {
    if(!confirm('ยืนยันลบรายการนี้หรือไม่?')) return;
    const {error}=await supabase.from(table).delete().eq('id',id);
    if(error) setNotice('ลบไม่สำเร็จ: '+error.message); else {setNotice('ลบรายการแล้ว');loadData();}
  }

  const totals = useMemo(()=>{
    const cashTotal=sales.reduce((s,x)=>s+Number(x.cash||0),0);
    const transferTotal=sales.reduce((s,x)=>s+Number(x.transfer||0),0);
    const expenseCashTotal=expenses.reduce((s,x)=>s+Number(x.cash||0),0);
    const expenseTransferTotal=expenses.reduce((s,x)=>s+Number(x.transfer||0),0);
    const salesTotal=cashTotal+transferTotal;
    const expenseTotal=expenseCashTotal+expenseTransferTotal;
    return {cashTotal,transferTotal,salesTotal,expenseCashTotal,expenseTransferTotal,expenseTotal,net:salesTotal-expenseTotal};
  },[sales,expenses]);
  const daily = useMemo(()=>{
    const map={};
    sales.forEach(x=>{map[x.sale_date] ||= {date:x.sale_date,salesCash:0,salesTransfer:0,expenseCash:0,expenseTransfer:0};map[x.sale_date].salesCash+=Number(x.cash||0);map[x.sale_date].salesTransfer+=Number(x.transfer||0);});
    expenses.forEach(x=>{map[x.expense_date] ||= {date:x.expense_date,salesCash:0,salesTransfer:0,expenseCash:0,expenseTransfer:0};map[x.expense_date].expenseCash+=Number(x.cash||0);map[x.expense_date].expenseTransfer+=Number(x.transfer||0);});
    return Object.values(map).sort((a,b)=>b.date.localeCompare(a.date));
  },[sales,expenses]);
  const chartData = useMemo(()=>[...daily].reverse().map(x=>({day:x.date.slice(-2),ยอดรับ:x.salesCash+x.salesTransfer,ยอดจ่าย:x.expenseCash+x.expenseTransfer})),[daily]);

  function exportCsv() {
    const rows=[['วันที่','รายรับเงินสด','รายรับเงินโอน','รวมรายรับ','รายจ่ายเงินสด','รายจ่ายเงินโอน','รวมรายจ่าย','ยอดคงเหลือ']];
    daily.forEach(d=>{const income=d.salesCash+d.salesTransfer;const expense=d.expenseCash+d.expenseTransfer;rows.push([d.date,d.salesCash,d.salesTransfer,income,d.expenseCash,d.expenseTransfer,expense,income-expense]);});
    const csv='\uFEFF'+rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download=`bear-coffee-house-report-${month}.csv`;a.click();URL.revokeObjectURL(url);
  }

  if (!supabase) return <Setup />;
  if (!session) return <main className="auth-wrap"><form className="auth-card" onSubmit={signIn}>
    <div className="brand-mark"><Coffee/></div><p className="eyebrow">BEAR COFFEE HOUSE</p><h1>Bear Coffee House</h1>
    <p className="muted">บันทึกรายรับและรายจ่ายของ Bear Coffee House</p>
    <label>อีเมล<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
    <label>รหัสผ่าน<input type="password" required minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="อย่างน้อย 6 ตัวอักษร"/></label>
    {authError&&<p className="error">{authError}</p>}
    <button className="primary full">{authMode==='login'?'เข้าสู่ระบบ':'สมัครบัญชี'}</button>
    <button type="button" className="link-button" onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setAuthError('')}}>{authMode==='login'?'ยังไม่มีบัญชี? สมัครใช้งาน':'มีบัญชีแล้ว? เข้าสู่ระบบ'}</button>
  </form></main>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Coffee/></div><div><b>BEAR COFFEE HOUSE</b><small>DAILY ACCOUNTING</small></div></div>
      <nav>
        <button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}><TrendingUp/>ภาพรวม</button>
        <button className={tab==='sales'?'active':''} onClick={()=>setTab('sales')}><Wallet/>บันทึกรายรับ</button>
        <button className={tab==='expenses'?'active':''} onClick={()=>setTab('expenses')}><Receipt/>บันทึกรายจ่าย</button>
      </nav>
      <div className="sidebar-bottom"><span className="user-email">{session.user.email}</span><button className="logout" onClick={()=>supabase.auth.signOut()}><LogOut/>ออกจากระบบ</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><p className="eyebrow">BEAR COFFEE HOUSE</p><h1>{tab==='overview'?'ภาพรวมประจำเดือน':tab==='sales'?'บันทึกรายรับ':'บันทึกรายจ่าย'}</h1></div>
        <div className="month-picker"><CalendarDays/><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/><button title="โหลดใหม่" onClick={loadData}><RefreshCw size={17}/></button></div>
      </header>
      {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice} <span>×</span></div>}
      {tab==='overview'&&<Overview totals={totals} month={month} daily={daily} chartData={chartData} onExport={exportCsv} loading={loading}/>}
      {tab==='sales'&&<section className="content-grid">
        <form className="panel form-panel" onSubmit={e=>{e.preventDefault();if(Number(cash||0)+Number(transfer||0)<=0){setNotice('กรุณากรอกยอดรายรับเงินสดหรือเงินโอนอย่างน้อย 1 รายการ');return;}addRecord('daily_sales',{sale_date:saleDate,cash:Number(cash||0),transfer:Number(transfer||0)},()=>{setCash('');setTransfer('')})}}>
          <h2><Plus/> เพิ่มรายรับประจำวัน</h2><label>วันที่<input type="date" required value={saleDate} onChange={e=>setSaleDate(e.target.value)}/></label>
          <label>ยอดเงินสด (บาท)<input type="number" min="0" step="0.01" value={cash} onChange={e=>setCash(e.target.value)} placeholder="0.00"/></label>
          <label>ยอดเงินโอน (บาท)<input type="number" min="0" step="0.01" value={transfer} onChange={e=>setTransfer(e.target.value)} placeholder="0.00"/></label>
          <button className="primary">บันทึกรายรับ</button>
        </form>
        <div className="panel"><h2>รายการรายรับ · {monthLabel(month)}</h2><SalesList rows={sales} onDelete={id=>removeRecord('daily_sales',id)}/></div>
      </section>}
      {tab==='expenses'&&<section className="content-grid">
        <form className="panel form-panel" onSubmit={e=>{e.preventDefault();const cashValue=Number(expenseCash||0);const transferValue=Number(expenseTransfer||0);const total=cashValue+transferValue;if(total<=0){setNotice('กรุณากรอกยอดรายจ่ายเงินสดหรือเงินโอนอย่างน้อย 1 รายการ');return;}addRecord('expenses',{expense_date:expenseDate,amount:total,cash:cashValue,transfer:transferValue},()=>{setExpenseCash('');setExpenseTransfer('')})}}>
          <h2><Plus/> เพิ่มรายจ่าย</h2><label>วันที่<input type="date" required value={expenseDate} onChange={e=>setExpenseDate(e.target.value)}/></label>
          <label>รายจ่ายเงินสด (บาท)<input type="number" min="0" step="0.01" value={expenseCash} onChange={e=>setExpenseCash(e.target.value)} placeholder="0.00"/></label>
          <label>รายจ่ายเงินโอน (บาท)<input type="number" min="0" step="0.01" value={expenseTransfer} onChange={e=>setExpenseTransfer(e.target.value)} placeholder="0.00"/></label>
          <button className="primary">บันทึกรายจ่าย</button>
        </form>
        <div className="panel"><h2>รายการรายจ่าย · {monthLabel(month)}</h2><ExpenseList rows={expenses} onDelete={id=>removeRecord('expenses',id)}/></div>
      </section>}
      <footer>BEAR COFFEE HOUSE · ข้อมูลแสดงตามเดือนที่เลือก</footer>
    </main>
  </div>;
}

function Overview({totals,month,daily,chartData,onExport,loading}) {
  return <div className="overview">
    <div className="summary-grid">
      <Stat title="รายรับรวม" value={totals.salesTotal} icon={<TrendingUp/>} tone="green"/>
      <Stat title="รายรับเงินสด" value={totals.cashTotal} icon={<Wallet/>}/>
      <Stat title="รายรับเงินโอน" value={totals.transferTotal} icon={<Receipt/>}/>
      <Stat title="รายจ่ายเงินสด" value={totals.expenseCashTotal} icon={<Wallet/>} tone="red"/>
      <Stat title="รายจ่ายเงินโอน" value={totals.expenseTransferTotal} icon={<Receipt/>} tone="red"/>
      <Stat title="ยอดคงเหลือสุทธิ" value={totals.net} icon={<TrendingUp/>} tone={totals.net>=0?'green':'red'}/>
    </div>
    <div className="panel chart-panel"><div className="panel-heading"><div><h2>ภาพรวมรายวัน</h2><p>{monthLabel(month)}</p></div><button className="secondary" onClick={onExport}><Download size={16}/> ดาวน์โหลด CSV</button></div>
      {chartData.length?<div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" tickLine={false}/><YAxis tickLine={false} axisLine={false}/><Tooltip formatter={v=>`${money(v)} บาท`}/><Bar dataKey="ยอดรับ" fill="#39785e" radius={[5,5,0,0]}/><Bar dataKey="ยอดจ่าย" fill="#d9a45b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>:<Empty text="ยังไม่มีข้อมูลในเดือนนี้"/>}
    </div>
    <div className="panel"><div className="panel-heading"><div><h2>สรุปยอดรายวัน</h2><p>รวมรายรับและรายจ่ายตามวันที่บันทึก</p></div><span className="muted">{loading?'กำลังโหลด…':`${daily.length} วัน`}</span></div>
      {daily.length?<div className="table-wrap"><table><thead><tr><th>วันที่</th><th>รายรับเงินสด</th><th>รายรับเงินโอน</th><th>รายจ่ายเงินสด</th><th>รายจ่ายเงินโอน</th><th>คงเหลือ</th></tr></thead><tbody>{daily.map(d=>{const income=d.salesCash+d.salesTransfer;const expense=d.expenseCash+d.expenseTransfer;return <tr key={d.date}><td>{thDate(d.date)}</td><td>{money(d.salesCash)}</td><td>{money(d.salesTransfer)}</td><td>{money(d.expenseCash)}</td><td>{money(d.expenseTransfer)}</td><td className="strong">{money(income-expense)}</td></tr>})}</tbody></table></div>:<Empty text="ยังไม่มีรายการบันทึก"/>}
    </div>
  </div>;
}
function Stat({title,value,icon,tone=''}) {return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{title}</span><strong>฿{money(value)}</strong></div>}
function Empty({text}) {return <div className="empty">{text}</div>}
function SalesList({rows,onDelete}) {return rows.length?<div className="record-list">{rows.map(r=><div className="record" key={r.id}><div><b>{thDate(r.sale_date)}</b><small>เงินสด ฿{money(r.cash)} · เงินโอน ฿{money(r.transfer)}</small></div><strong>฿{money(Number(r.cash)+Number(r.transfer))}</strong><button className="icon-button" onClick={()=>onDelete(r.id)} title="ลบ"><Trash2/></button></div>)}</div>:<Empty text="ยังไม่มีรายรับในเดือนนี้"/>}
function ExpenseList({rows,onDelete}) {return rows.length?<div className="record-list">{rows.map(r=><div className="record" key={r.id}><div><b>{thDate(r.expense_date)}</b><small>เงินสด ฿{money(r.cash)} · เงินโอน ฿{money(r.transfer)}</small></div><strong>฿{money(Number(r.cash)+Number(r.transfer))}</strong><button className="icon-button" onClick={()=>onDelete(r.id)} title="ลบ"><Trash2/></button></div>)}</div>:<Empty text="ยังไม่มีรายจ่ายในเดือนนี้"/>}

function Setup(){return <main className="auth-wrap"><div className="auth-card"><div className="brand-mark"><Coffee/></div><h1>ตั้งค่าฐานข้อมูล Bear Coffee House</h1><p>1. สร้างโปรเจกต์ Supabase แล้วเปิด SQL Editor</p><p>2. นำไฟล์ <b>supabase.sql</b> ในชุดโปรแกรมไปรัน</p><p>3. คัดลอกไฟล์ <b>.env.example</b> เป็น <b>.env</b> แล้วใส่ Project URL และ anon key</p><p>4. รัน <code>npm install</code> และ <code>npm run dev</code></p><p className="muted">ดูขั้นตอนฉบับเต็มใน README.md</p></div></main>}
createRoot(document.getElementById('root')).render(<App/>);
