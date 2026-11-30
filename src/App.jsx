import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight,
  Bell, Boxes, CalendarClock, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, CircleDollarSign, ClipboardList, CreditCard, Download, Ellipsis,
  FileBarChart, Filter, HandCoins, Home, LayoutDashboard, Leaf, LogOut, Menu,
  Minus, MoreHorizontal, Package, PackageCheck, PackagePlus, Plus, Search,
  Settings, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles,
  TrendingDown, TrendingUp, Truck, Users, Wallet, X, Clock3, UserRound, Pencil,
  Trash2, RefreshCw, CalendarDays, Smartphone, Wifi, WifiOff, CircleHelp
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';

const today = () => new Date().toISOString().slice(0, 10);
const ago = (days) => { const d = new Date(); d.setDate(d.getDate() - days); return d.toISOString().slice(0, 10); };
const uid = () => Math.random().toString(36).slice(2, 10);
const money = (n) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(n || 0));
const shortDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const dateDiff = (value) => Math.ceil((new Date(`${value}T00:00:00`) - new Date(`${today()}T00:00:00`)) / 86400000);

const seed = {
  shop: { name: 'Greenfield Health & Essentials', location: 'Surulere, Lagos', lowStock: 10, expiryDays: 90 },
  products: [
    { id:'p1', name:'Paracetamol 500mg', sku:'MED-001', category:'Medicines', unit:'packs', stock:42, reorderLevel:15, costPrice:850, sellingPrice:1200, supplier:'MedPlus Wholesale', batches:[{id:'b1',qty:22,expiry:ago(-210),cost:850},{id:'b2',qty:20,expiry:ago(-48),cost:850}] },
    { id:'p2', name:'Vitamin C 1000mg', sku:'MED-002', category:'Wellness', unit:'bottles', stock:8, reorderLevel:12, costPrice:2100, sellingPrice:3000, supplier:'Healthway Distributors', batches:[{id:'b3',qty:8,expiry:ago(-35),cost:2100}] },
    { id:'p3', name:'Digital Thermometer', sku:'EQP-001', category:'Medical Equipment', unit:'pcs', stock:18, reorderLevel:5, costPrice:3800, sellingPrice:5500, supplier:'MedPlus Wholesale', batches:[{id:'b4',qty:18,expiry:'',cost:3800}] },
    { id:'p4', name:'Hand Sanitizer 500ml', sku:'HYG-001', category:'Personal Care', unit:'bottles', stock:6, reorderLevel:10, costPrice:1400, sellingPrice:2200, supplier:'CleanCare Ltd', batches:[{id:'b5',qty:6,expiry:ago(-18),cost:1400}] },
    { id:'p5', name:'Blood Pressure Monitor', sku:'EQP-002', category:'Medical Equipment', unit:'pcs', stock:11, reorderLevel:4, costPrice:19500, sellingPrice:28000, supplier:'MedPlus Wholesale', batches:[{id:'b6',qty:11,expiry:'',cost:19500}] },
    { id:'p6', name:'Multivitamins (60 tablets)', sku:'WEL-004', category:'Wellness', unit:'bottles', stock:26, reorderLevel:8, costPrice:5200, sellingPrice:7500, supplier:'Healthway Distributors', batches:[{id:'b7',qty:26,expiry:ago(-72),cost:5200}] },
    { id:'p7', name:'First Aid Kit', sku:'EQP-003', category:'First Aid', unit:'kits', stock:3, reorderLevel:6, costPrice:8200, sellingPrice:12000, supplier:'MedPlus Wholesale', batches:[{id:'b8',qty:3,expiry:'',cost:8200}] },
    { id:'p8', name:'Disposable Gloves (100)', sku:'HYG-005', category:'Personal Care', unit:'boxes', stock:34, reorderLevel:12, costPrice:2600, sellingPrice:3800, supplier:'CleanCare Ltd', batches:[{id:'b9',qty:34,expiry:ago(-300),cost:2600}] },
    { id:'p9', name:'Cough Syrup 100ml', sku:'MED-009', category:'Medicines', unit:'bottles', stock:15, reorderLevel:8, costPrice:1750, sellingPrice:2600, supplier:'Healthway Distributors', batches:[{id:'b10',qty:15,expiry:ago(-22),cost:1750}] },
    { id:'p10', name:'Digital Glucose Meter', sku:'EQP-008', category:'Medical Equipment', unit:'pcs', stock:7, reorderLevel:4, costPrice:9500, sellingPrice:14000, supplier:'MedPlus Wholesale', batches:[{id:'b11',qty:7,expiry:'',cost:9500}] }
  ],
  sales: [
    {id:'s1',date:today(),productId:'p1',product:'Paracetamol 500mg',qty:5,unitPrice:1200,costPrice:850,total:6000,cost:4250,profit:1750,customer:'Walk-in customer',payment:'Cash',paid:6000,by:'Amaka'},
    {id:'s2',date:today(),productId:'p6',product:'Multivitamins (60 tablets)',qty:2,unitPrice:7500,costPrice:5200,total:15000,cost:10400,profit:4600,customer:'Mrs. Ade',payment:'Transfer',paid:15000,by:'Amaka'},
    {id:'s3',date:ago(1),productId:'p3',product:'Digital Thermometer',qty:1,unitPrice:5500,costPrice:3800,total:5500,cost:3800,profit:1700,customer:'Walk-in customer',payment:'POS',paid:5500,by:'Tunde'},
    {id:'s4',date:ago(1),productId:'p9',product:'Cough Syrup 100ml',qty:3,unitPrice:2600,costPrice:1750,total:7800,cost:5250,profit:2550,customer:'Mr. Bello',payment:'Credit',paid:3000,by:'Tunde'},
    {id:'s5',date:ago(2),productId:'p5',product:'Blood Pressure Monitor',qty:1,unitPrice:28000,costPrice:19500,total:28000,cost:19500,profit:8500,customer:'Mrs. Okafor',payment:'Transfer',paid:28000,by:'Amaka'},
    {id:'s6',date:ago(3),productId:'p8',product:'Disposable Gloves (100)',qty:4,unitPrice:3800,costPrice:2600,total:15200,cost:10400,profit:4800,customer:'Walk-in customer',payment:'Cash',paid:15200,by:'Tunde'}
  ],
  purchases: [
    {id:'pu1',date:today(),product:'Paracetamol 500mg',qty:20,costPrice:850,total:17000,supplier:'MedPlus Wholesale',by:'Amaka'},
    {id:'pu2',date:ago(2),product:'Vitamin C 1000mg',qty:12,costPrice:2100,total:25200,supplier:'Healthway Distributors',by:'Tunde'},
    {id:'pu3',date:ago(4),product:'Disposable Gloves (100)',qty:20,costPrice:2600,total:52000,supplier:'CleanCare Ltd',by:'Amaka'}
  ],
  debts: [
    {id:'d1',customer:'Mr. Bello',phone:'0803 555 0142',description:'Cough syrup and other items',date:ago(1),amount:7800,paid:3000},
    {id:'d2',customer:'Mrs. Adebayo',phone:'0806 321 9088',description:'Monthly supplies',date:ago(5),amount:18500,paid:5000},
    {id:'d3',customer:'Chika Pharmacy',phone:'0812 440 6712',description:'Wholesale order',date:ago(8),amount:42000,paid:20000}
  ],
  expenses: [
    {id:'e1',date:today(),category:'Transport',amount:3500,note:'Supplier pickup'},
    {id:'e2',date:ago(1),category:'Utilities',amount:5000,note:'Power and water'}
  ],
  team: [
    {id:'u1',name:'Taiwo Monsuru',email:'owner@greenfield.ng',role:'Owner',status:'Active'},
    {id:'u2',name:'Amaka Okoye',email:'amaka@greenfield.ng',role:'Staff',status:'Active'},
    {id:'u3',name:'Tunde Bakare',email:'tunde@greenfield.ng',role:'Staff',status:'Active'},
    {id:'u4',name:'Kemi Afolabi',email:'kemi@greenfield.ng',role:'Trusted manager',status:'Active'}
  ]
};

const NAV = [
  { group:'WORKSPACE', items:[['Dashboard',LayoutDashboard],['Products',Package],['Inventory',Boxes],['Daily sales',ShoppingCart],['Purchases',Truck],['Expiry alerts',CalendarClock],['Debts',HandCoins]] },
  { group:'MANAGEMENT', items:[['Reports',FileBarChart,'finance'],['Team',Users,'owner'],['Settings',Settings,'owner']] }
];

function readStore() {
  try { const saved = localStorage.getItem('stocknest-react-v1'); return saved ? { ...seed, ...JSON.parse(saved) } : seed; }
  catch { return seed; }
}
function csvDownload(filename, rows) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"','""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'}));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}
function Badge({children,tone='gray'}) { return <span className={`badge badge-${tone}`}>{children}</span>; }
function Button({children,variant='primary',size='',onClick,icon:Icon,disabled=false,type='button'}) { return <button type={type} disabled={disabled} onClick={onClick} className={`btn btn-${variant} ${size ? `btn-${size}` : ''}`}>{Icon && <Icon size={16}/>}<span>{children}</span></button>; }
function SectionHeading({eyebrow,title,description,action}) { return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>; }
function StatCard({label,value,change,icon:Icon,tone='green',note,hide}) { if (hide) return null; return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon icon-${tone}`}><Icon size={19}/></span></div><div className="stat-value">{value}</div><div className="stat-bottom">{change && <span className={`trend ${change.startsWith('-') ? 'down' : ''}`}><ArrowUpRight size={14}/>{change}</span>}<span>{note}</span></div></div>; }
function EmptyState({icon:Icon=Package,title,description,action}) { return <div className="empty-state"><span className="empty-icon"><Icon size={25}/></span><h3>{title}</h3><p>{description}</p>{action}</div>; }
function Modal({title,subtitle,onClose,children,wide=false}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className={`modal ${wide?'modal-wide':''}`}><div className="modal-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose}><X size={19}/></button></div>{children}</div></div>; }
function Field({label,children,wide=false}) { return <label className={`field ${wide?'field-wide':''}`}><span>{label}</span>{children}</label>; }
function fmtDateTime(date) { return new Date(`${date}T12:00:00`).toLocaleDateString('en-NG',{day:'numeric',month:'short'}); }

export default function App() {
  const [data,setData] = useState(readStore);
  const [active,setActive] = useState('Dashboard');
  const [role,setRole] = useState('Owner');
  const [currentUser,setCurrentUser] = useState('Taiwo Monsuru');
  const [modal,setModal] = useState(null);
  const [query,setQuery] = useState('');
  const [categoryFilter,setCategoryFilter] = useState('All categories');
  const [notice,setNotice] = useState('');
  const [mobileOpen,setMobileOpen] = useState(false);
  const [online,setOnline] = useState(navigator.onLine);
  const [shopName,setShopName] = useState(data.shop.name);
  const [lowStock,setLowStock] = useState(data.shop.lowStock);
  const [expiryDays,setExpiryDays] = useState(data.shop.expiryDays);
  const isFinance = role !== 'Staff';
  const isOwner = role === 'Owner';

  useEffect(()=>{ localStorage.setItem('stocknest-react-v1',JSON.stringify(data)); },[data]);
  useEffect(()=>{ const on=()=>setOnline(true), off=()=>setOnline(false); window.addEventListener('online',on);window.addEventListener('offline',off);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}; },[]);
  useEffect(()=>{ if(notice){const t=setTimeout(()=>setNotice(''),3000);return()=>clearTimeout(t)} },[notice]);

  const update = (patch) => setData(prev => ({...prev,...patch}));
  const products = data.products || [];
  const lowProducts = products.filter(p=>p.stock<=p.reorderLevel);
  const batches = products.flatMap(p=>(p.batches||[]).filter(b=>b.expiry && b.qty>0).map(b=>({...b,product:p.name,productId:p.id,category:p.category,days:dateDiff(b.expiry)})));
  const expiring = batches.filter(b=>b.days>=0 && b.days<=Number(data.shop.expiryDays||90)).sort((a,b)=>a.days-b.days);
  const expired = batches.filter(b=>b.days<0);
  const totalStockValue = products.reduce((sum,p)=>sum+(p.stock*p.costPrice),0);
  const todaySales = data.sales.filter(s=>s.date===today());
  const todayRevenue = todaySales.reduce((sum,s)=>sum+s.total,0);
  const todayProfit = todaySales.reduce((sum,s)=>sum+s.profit,0)-data.expenses.filter(e=>e.date===today()).reduce((sum,e)=>sum+e.amount,0);
  const debtTotal = data.debts.reduce((sum,d)=>sum+Math.max(0,d.amount-d.paid),0);
  const totalReceivable = data.debts.filter(d=>d.amount>d.paid).length;
  const salesLast7 = Array.from({length:7},(_,i)=>{const date=ago(6-i);const list=data.sales.filter(s=>s.date===date);return {day:new Date(`${date}T00:00:00`).toLocaleDateString('en-NG',{weekday:'short'}),revenue:list.reduce((n,s)=>n+s.total,0),profit:list.reduce((n,s)=>n+s.profit,0)};});
  const categoryData = Object.entries(products.reduce((acc,p)=>{acc[p.category]=(acc[p.category]||0)+p.stock;return acc;},{})).map(([name,value])=>({name,value}));
  const recentSales = [...data.sales].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const recentActivity = [
    ...data.sales.map(s=>({id:s.id,type:'Sale recorded',name:s.product,detail:`${s.qty} ${products.find(p=>p.id===s.productId)?.unit||'units'} sold`,date:s.date,icon:ShoppingCart,tone:'blue'})),
    ...data.purchases.map(p=>({id:p.id,type:'Stock received',name:p.product,detail:`${p.qty} units received`,date:p.date,icon:PackagePlus,tone:'green'}))
  ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);

  const openModal = (type,record=null) => setModal({type,record});
  const closeModal = () => setModal(null);
  const setPage = (name) => {setActive(name);setMobileOpen(false);setQuery('');};
  const adjustStock = (productId,qty,kind,expiry='',reason='Stock adjustment') => {
    update({products:products.map(p=>{
      if(p.id!==productId)return p;
      const next=[...(p.batches||[])];
      if(kind==='add') next.push({id:uid(),qty:Number(qty),expiry,cost:p.costPrice});
      else {let remaining=Number(qty);for(const b of next.sort((a,b)=>String(a.expiry||'9999').localeCompare(String(b.expiry||'9999')))){const take=Math.min(b.qty,remaining);b.qty-=take;remaining-=take;if(remaining<=0)break;}}
      return {...p,stock:Math.max(0,p.stock+(kind==='add'?Number(qty):-Number(qty))),batches:next.filter(b=>b.qty>0)};
    })});
  };

  const saveProduct = (form) => {
    const record=modal.record;
    if(record){update({products:products.map(p=>p.id===record.id?{...p,...form}:p)});setNotice('Product details updated');}
    else {const id=uid();const newP={id,...form,batches:form.stock>0?[{id:uid(),qty:Number(form.stock),expiry:form.expiry||'',cost:Number(form.costPrice)}]:[]};delete newP.expiry;update({products:[newP,...products]});setNotice('Product added to inventory');}
    closeModal();
  };
  const saveSale = (form) => {
    const product=products.find(p=>p.id===form.productId);if(!product)return;
    const qty=Number(form.qty), price=Number(form.unitPrice), total=qty*price, cost=qty*Number(product.costPrice), paid=Number(form.paid||0);
    if(qty<1||qty>product.stock){setNotice('Please enter a valid quantity within available stock');return;}
    const sale={id:uid(),date:form.date||today(),productId:product.id,product:product.name,qty,unitPrice:price,costPrice:product.costPrice,total,cost,profit:total-cost,customer:form.customer||'Walk-in customer',payment:form.payment,paid:form.payment==='Credit'?paid:total,by:currentUser};
    const updatedProducts=products.map(p=>p.id===product.id?{...p,stock:p.stock-qty,batches:(p.batches||[]).map(b=>({...b,qty:Math.max(0,b.qty)})).filter(b=>b.qty>0)}:p);
    // Consume batches in expiry order (FEFO) while keeping the aggregate stock in sync.
    const target=updatedProducts.find(p=>p.id===product.id);let remaining=qty;
    target.batches=[...(target.batches||[])].sort((a,b)=>String(a.expiry||'9999').localeCompare(String(b.expiry||'9999'))).map(b=>{const take=Math.min(b.qty,remaining);remaining-=take;return {...b,qty:b.qty-take};}).filter(b=>b.qty>0);
    const debtDue=Math.max(0,total-sale.paid);
    const newDebt=debtDue>0?[{id:uid(),customer:sale.customer,phone:form.phone||'',description:`${product.name} × ${qty}`,date:sale.date,amount:total,paid:sale.paid}]:[];
    update({products:updatedProducts,sales:[sale,...data.sales],debts:[...newDebt,...data.debts]});
    closeModal();setNotice(debtDue>0?'Sale recorded and customer balance added':'Sale recorded successfully');
  };
  const savePurchase = (form) => {
    const product=products.find(p=>p.id===form.productId);if(!product)return;
    const qty=Number(form.qty),cost=Number(form.costPrice);
    const purchase={id:uid(),date:form.date||today(),product:product.name,productId:product.id,qty,costPrice:cost,total:qty*cost,supplier:form.supplier,by:currentUser};
    update({products:products.map(p=>p.id===product.id?{...p,stock:p.stock+qty,costPrice:cost,supplier:form.supplier||p.supplier,batches:[...(p.batches||[]),{id:uid(),qty,expiry:form.expiry||'',cost}]}:p),purchases:[purchase,...data.purchases]});
    closeModal();setNotice('Purchase saved and stock updated');
  };
  const saveDebtPayment = (form) => {
    const amount=Number(form.amount);if(amount<=0)return;
    update({debts:data.debts.map(d=>d.id===modal.record.id?{...d,paid:Math.min(d.amount,d.paid+amount)}:d)});
    closeModal();setNotice('Debt repayment recorded');
  };
  const saveExpense = (form) => {update({expenses:[{id:uid(),date:form.date||today(),...form,amount:Number(form.amount)},...data.expenses]});closeModal();setNotice('Expense recorded');};
  const saveAdjustment = (form) => {adjustStock(form.productId,Number(form.qty),form.kind,form.expiry,form.reason);closeModal();setNotice('Inventory quantity updated');};
  const addTeamMember = (form) => {update({team:[...data.team,{id:uid(),...form,status:'Active'}]});closeModal();setNotice('Team member added');};

  const exportProducts=()=>csvDownload('stocknest-inventory.csv',[['Product','SKU','Category','Stock','Unit','Cost price','Selling price','Reorder level'],...products.map(p=>[p.name,p.sku,p.category,p.stock,p.unit,p.costPrice,p.sellingPrice,p.reorderLevel])]);
  const exportSales=()=>csvDownload('stocknest-sales.csv',[['Date','Product','Quantity','Customer','Payment','Revenue','Cost','Profit'],...data.sales.map(s=>[s.date,s.product,s.qty,s.customer,s.payment,s.total,s.cost,s.profit])]);
  const exportDebts=()=>csvDownload('stocknest-debts.csv',[['Customer','Phone','Description','Date','Amount','Paid','Balance'],...data.debts.map(d=>[d.customer,d.phone,d.description,d.date,d.amount,d.paid,d.amount-d.paid])]);

  const renderDashboard = () => <>
    <SectionHeading eyebrow="YOUR SHOP AT A GLANCE" title="Good morning, Taiwo 👋" description="Here’s what’s happening in your shop today." action={<div className="heading-actions"><span className="date-pill"><CalendarDays size={15}/>{shortDate(today())}</span><Button onClick={()=>openModal('sale')} icon={Plus}>Record sale</Button></div>}/>
    <div className="stat-grid">
      <StatCard label="Inventory value" value={money(totalStockValue)} icon={Boxes} tone="green" change="8.2%" note="vs. last month"/>
      <StatCard label="Today's sales" value={money(todayRevenue)} icon={ShoppingCart} tone="blue" change="12.5%" note={`${todaySales.length} transactions today`}/>
      <StatCard label="Today's profit" value={money(todayProfit)} icon={TrendingUp} tone="purple" change="6.4%" note="after recorded expenses" hide={!isFinance}/>
      <StatCard label="Outstanding debts" value={money(debtTotal)} icon={HandCoins} tone="orange" note={`${totalReceivable} customers with balances`}/>
    </div>
    <div className="dashboard-grid">
      <div className="panel chart-panel"><div className="panel-heading"><div><h3>Sales overview</h3><p>Revenue performance over the last 7 days</p></div><Badge tone="green">This week</Badge></div><div className="chart-legend"><span><i className="legend-dot green-dot"/>Revenue</span>{isFinance&&<span><i className="legend-dot purple-dot"/>Profit</span>}</div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={salesLast7} margin={{top:10,right:8,left:-20,bottom:0}}><defs><linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#23a477" stopOpacity={0.2}/><stop offset="95%" stopColor="#23a477" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0eb"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#89948d',fontSize:12}}/><YAxis axisLine={false} tickLine={false} tick={{fill:'#89948d',fontSize:11}} tickFormatter={v=>v>=1000?`${v/1000}k`:v}/><Tooltip formatter={(v)=>money(v)} contentStyle={{border:'1px solid #e8eee8',borderRadius:12,boxShadow:'0 8px 24px #18382a12'}}/><Area type="monotone" dataKey="revenue" name="Revenue" stroke="#20a477" strokeWidth={3} fill="url(#revFill)" activeDot={{r:5}}/>{isFinance&&<Area type="monotone" dataKey="profit" name="Profit" stroke="#9275d8" strokeWidth={2} fill="transparent" strokeDasharray="5 4"/>}</AreaChart></ResponsiveContainer></div></div>
      <div className="panel alerts-panel"><div className="panel-heading"><div><h3>Needs your attention</h3><p>Items that may need action</p></div><span className="alert-count">{lowProducts.length+expiring.length+expired.length}</span></div><div className="alert-list">{lowProducts.slice(0,3).map(p=><div className="alert-row" key={p.id}><span className="alert-icon orange-bg"><Package size={17}/></span><div className="alert-copy"><b>{p.name}</b><span>Only {p.stock} {p.unit} left</span></div><Badge tone="orange">Low stock</Badge></div>)}{expiring.slice(0,3).map(b=><div className="alert-row" key={b.id}><span className="alert-icon purple-bg"><CalendarClock size={17}/></span><div className="alert-copy"><b>{b.product}</b><span>{b.days===0?'Expires today':`Expires in ${b.days} days`}</span></div><Badge tone={b.days<=30?'red':'purple'}>Expiring</Badge></div>)}{expired.slice(0,2).map(b=><div className="alert-row" key={b.id}><span className="alert-icon red-bg"><AlertTriangle size={17}/></span><div className="alert-copy"><b>{b.product}</b><span>Expired {Math.abs(b.days)} days ago</span></div><Badge tone="red">Expired</Badge></div>)}{!lowProducts.length&&!expiring.length&&!expired.length&&<div className="quiet-state"><CheckCircle2 size={20}/>All clear! No urgent stock alerts.</div>}</div><button className="text-link" onClick={()=>setPage('Expiry alerts')}>View all alerts <ArrowRight size={14}/></button></div>
    </div>
    <div className="lower-grid"><div className="panel"><div className="panel-heading"><div><h3>Recent activity</h3><p>Latest movement in your shop</p></div><button className="text-link" onClick={()=>setPage('Daily sales')}>See all <ArrowRight size={14}/></button></div><div className="activity-list">{recentActivity.map(a=><div className="activity-row" key={a.id}><span className={`activity-icon ${a.tone}`}><a.icon size={17}/></span><div className="activity-copy"><b>{a.name}</b><span>{a.type} · {a.detail}</span></div><time>{fmtDateTime(a.date)}</time></div>)}</div></div><div className="panel quick-panel"><div className="panel-heading"><div><h3>Quick actions</h3><p>Get things done faster</p></div><Sparkles size={19} className="sparkle"/></div><div className="quick-actions"><button onClick={()=>openModal('sale')}><span className="quick-icon blue-bg"><ShoppingCart size={18}/></span><span><b>Record a sale</b><small>Log items sold today</small></span><ChevronRight size={17}/></button><button onClick={()=>openModal('purchase')}><span className="quick-icon green-bg"><PackagePlus size={18}/></span><span><b>Receive stock</b><small>Add new stock to inventory</small></span><ChevronRight size={17}/></button><button onClick={()=>openModal('product')}><span className="quick-icon purple-bg"><Plus size={18}/></span><span><b>Add a product</b><small>Create a product record</small></span><ChevronRight size={17}/></button><button onClick={()=>openModal('expense')}><span className="quick-icon orange-bg"><Wallet size={18}/></span><span><b>Record an expense</b><small>Log shop running costs</small></span><ChevronRight size={17}/></button></div></div></div>
  </>;

  const renderProducts = () => <>
    <SectionHeading eyebrow="PRODUCT CATALOGUE" title="Products" description="Manage your shop items, pricing and product details." action={<Button onClick={()=>openModal('product')} icon={Plus}>Add product</Button>}/>
    <div className="toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products or SKU..."/></div><div className="toolbar-right"><select className="select-control" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option>All categories</option>{[...new Set(products.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}</select><Button variant="secondary" icon={Download} onClick={exportProducts}>Export</Button></div></div>
    <div className="panel table-panel"><div className="table-topline"><div><b>{products.length} products</b><span> · Product catalogue</span></div><span className="muted-small">Updated just now</span></div><div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>STOCK</th><th>COST PRICE</th><th>SELLING PRICE</th><th>STATUS</th><th></th></tr></thead><tbody>{products.filter(p=>(p.name.toLowerCase().includes(query.toLowerCase())||p.sku.toLowerCase().includes(query.toLowerCase()))&&(categoryFilter==='All categories'||p.category===categoryFilter)).map(p=><tr key={p.id}><td><div className="product-cell"><span className={`product-thumb ${p.category==='Medicines'?'thumb-mint':p.category==='Medical Equipment'?'thumb-blue':p.category==='Wellness'?'thumb-yellow':'thumb-pink'}`}><Package size={19}/></span><span><b>{p.name}</b><small>{p.unit}</small></span></div></td><td className="mono">{p.sku}</td><td>{p.category}</td><td><b>{p.stock}</b> <span className="muted-small">{p.unit}</span></td><td>{money(p.costPrice)}</td><td>{money(p.sellingPrice)}</td><td>{p.stock<=p.reorderLevel?<Badge tone="orange">Low stock</Badge>:<Badge tone="green">In stock</Badge>}</td><td><button className="icon-button small" onClick={()=>openModal('product',p)}><Pencil size={15}/></button></td></tr>)}</tbody></table>{!products.length&&<EmptyState title="No products yet" description="Add your first product to start managing stock." action={<Button onClick={()=>openModal('product')}>Add product</Button>}/>}</div></div>
  </>;

  const renderInventory = () => <>
    <SectionHeading eyebrow="STOCK CONTROL" title="Inventory" description="See what is available, what is running low and what needs replenishing." action={<Button onClick={()=>openModal('adjustment')} icon={SlidersHorizontal}>Adjust stock</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Total product types" value={products.length} icon={Package} tone="blue" note="Active catalogue"/><StatCard label="Total units in stock" value={products.reduce((s,p)=>s+p.stock,0).toLocaleString()} icon={Boxes} tone="green" note="Across all products"/><StatCard label="Low-stock products" value={lowProducts.length} icon={AlertTriangle} tone="orange" note="Below reorder level"/><StatCard label="Inventory value" value={money(totalStockValue)} icon={CircleDollarSign} tone="purple" note="At current cost price"/></div>
    <div className="panel table-panel"><div className="panel-heading table-panel-heading"><div><h3>Stock levels</h3><p>Current quantities against reorder levels</p></div><div className="search-box compact-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find an item..."/></div></div><div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>AVAILABLE</th><th>REORDER LEVEL</th><th>STOCK LEVEL</th><th>STOCK VALUE</th><th>STATUS</th><th></th></tr></thead><tbody>{products.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).map(p=><tr key={p.id}><td><b>{p.name}</b><small className="block-muted">{p.sku}</small></td><td><b>{p.stock} {p.unit}</b></td><td>{p.reorderLevel} {p.unit}</td><td><div className="stock-progress"><span><i style={{width:`${Math.min(100,p.stock/Math.max(p.reorderLevel*2,1)*100)}%`,background:p.stock<=p.reorderLevel?'#e59b42':'#20a477'}}/></span></div></td><td>{money(p.stock*p.costPrice)}</td><td>{p.stock<=p.reorderLevel?<Badge tone="orange">Reorder now</Badge>:<Badge tone="green">Healthy</Badge>}</td><td><button className="icon-button small" onClick={()=>openModal('adjustment',p)}><SlidersHorizontal size={15}/></button></td></tr>)}</tbody></table></div></div>
  </>;

  const renderSales = () => <>
    <SectionHeading eyebrow="DAILY OPERATIONS" title="Daily sales" description="Record what the shop sold and keep your stock figures up to date." action={<Button onClick={()=>openModal('sale')} icon={Plus}>Record sale</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Today's revenue" value={money(todayRevenue)} icon={Wallet} tone="green" note={`${todaySales.length} entries today`}/><StatCard label="Units sold today" value={todaySales.reduce((s,x)=>s+x.qty,0)} icon={ShoppingCart} tone="blue" note="Across all products"/><StatCard label="Sales on credit" value={money(todaySales.filter(s=>s.payment==='Credit').reduce((s,x)=>s+x.total-x.paid,0))} icon={CreditCard} tone="orange" note="Unpaid balances"/><StatCard label="Gross profit today" value={money(todaySales.reduce((s,x)=>s+x.profit,0))} icon={TrendingUp} tone="purple" hide={!isFinance} note="Before expenses"/></div>
    <div className="panel table-panel"><div className="panel-heading table-panel-heading"><div><h3>Sales history</h3><p>Daily sales entries and payment records</p></div><Button variant="secondary" icon={Download} onClick={exportSales}>Export sales</Button></div><div className="table-scroll"><table><thead><tr><th>DATE</th><th>PRODUCT</th><th>CUSTOMER</th><th>QTY</th><th>PAYMENT</th><th>AMOUNT</th><th>RECORDED BY</th></tr></thead><tbody>{[...data.sales].sort((a,b)=>b.date.localeCompare(a.date)).map(s=><tr key={s.id}><td>{shortDate(s.date)}</td><td><b>{s.product}</b></td><td>{s.customer}</td><td>{s.qty}</td><td><Badge tone={s.payment==='Credit'?'orange':'green'}>{s.payment}</Badge></td><td><b>{money(s.total)}</b>{s.payment==='Credit'&&<small className="block-muted">Paid {money(s.paid)}</small>}</td><td>{s.by}</td></tr>)}</tbody></table>{!data.sales.length&&<EmptyState title="No sales recorded" description="Sales entered here will update inventory automatically." action={<Button onClick={()=>openModal('sale')}>Record first sale</Button>}/>}</div></div>
  </>;

  const renderPurchases = () => <>
    <SectionHeading eyebrow="STOCK RECEIVING" title="Purchases" description="Record new stock received from suppliers and keep batch details." action={<Button onClick={()=>openModal('purchase')} icon={Plus}>Record purchase</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Purchase entries" value={data.purchases.length} icon={ClipboardList} tone="blue" note="All recorded deliveries"/><StatCard label="Total purchase value" value={money(data.purchases.reduce((s,p)=>s+p.total,0))} icon={CircleDollarSign} tone="green" note="Recorded purchase costs"/><StatCard label="Suppliers" value={new Set(data.purchases.map(p=>p.supplier)).size} icon={Truck} tone="purple" note="Across purchase history"/><StatCard label="Received today" value={data.purchases.filter(p=>p.date===today()).reduce((s,p)=>s+p.qty,0)} icon={PackageCheck} tone="orange" note="Units received today"/></div>
    <div className="panel table-panel"><div className="panel-heading table-panel-heading"><div><h3>Purchase history</h3><p>Stock received and supplier records</p></div></div><div className="table-scroll"><table><thead><tr><th>DATE</th><th>PRODUCT</th><th>SUPPLIER</th><th>QUANTITY</th><th>UNIT COST</th><th>TOTAL COST</th><th>RECORDED BY</th></tr></thead><tbody>{[...data.purchases].sort((a,b)=>b.date.localeCompare(a.date)).map(p=><tr key={p.id}><td>{shortDate(p.date)}</td><td><b>{p.product}</b></td><td>{p.supplier}</td><td>{p.qty}</td><td>{money(p.costPrice)}</td><td><b>{money(p.total)}</b></td><td>{p.by}</td></tr>)}</tbody></table></div></div>
  </>;

  const renderExpiry = () => <>
    <SectionHeading eyebrow="PRODUCT SAFETY" title="Expiry tracking" description="Keep an eye on batches approaching their expiry dates." action={<Button variant="secondary" onClick={()=>setPage('Inventory')} icon={Boxes}>View inventory</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Expiring soon" value={expiring.length} icon={CalendarClock} tone="orange" note={`Within ${data.shop.expiryDays} days`}/><StatCard label="Already expired" value={expired.length} icon={AlertTriangle} tone="red" note="Review and remove from sale"/><StatCard label="Batches tracked" value={batches.length} icon={Package} tone="blue" note="With expiry dates"/><StatCard label="No expiry recorded" value={products.filter(p=>(p.batches||[]).some(b=>!b.expiry)).length} icon={CircleHelp} tone="purple" note="Equipment or untracked batches"/></div>
    <div className="panel table-panel"><div className="panel-heading table-panel-heading"><div><h3>Expiry calendar</h3><p>Sorted by the nearest expiry date first</p></div><Badge tone="purple">Alert window: {data.shop.expiryDays} days</Badge></div><div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>BATCH QUANTITY</th><th>EXPIRY DATE</th><th>TIME LEFT</th><th>STATUS</th></tr></thead><tbody>{[...batches].sort((a,b)=>a.days-b.days).map(b=><tr key={b.id}><td><b>{b.product}</b></td><td>{b.category}</td><td>{b.qty}</td><td>{shortDate(b.expiry)}</td><td>{b.days<0?`${Math.abs(b.days)} days ago`:b.days===0?'Today':`${b.days} days`}</td><td>{b.days<0?<Badge tone="red">Expired</Badge>:b.days<=30?<Badge tone="orange">Urgent</Badge>:b.days<=90?<Badge tone="purple">Expiring soon</Badge>:<Badge tone="green">Good</Badge>}</td></tr>)}</tbody></table>{!batches.length&&<EmptyState icon={CalendarClock} title="No expiry dates recorded" description="Add expiry dates when receiving products to track batches here." action={<Button onClick={()=>openModal('purchase')}>Record stock with expiry</Button>}/>}</div></div>
  </>;

  const renderDebts = () => <>
    <SectionHeading eyebrow="CUSTOMER ACCOUNTS" title="Debt tracking" description="Keep customer balances, repayments and due amounts organised." action={<Button onClick={()=>openModal('debt')} icon={Plus}>Add debt record</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Outstanding balance" value={money(debtTotal)} icon={HandCoins} tone="orange" note="Total still owed"/><StatCard label="Customers owing" value={totalReceivable} icon={Users} tone="blue" note="With unpaid balances"/><StatCard label="Total recorded credit" value={money(data.debts.reduce((s,d)=>s+d.amount,0))} icon={Wallet} tone="purple" note="All debt entries"/><StatCard label="Payments received" value={money(data.debts.reduce((s,d)=>s+d.paid,0))} icon={CheckCircle2} tone="green" note="Repayments recorded"/></div>
    <div className="panel table-panel"><div className="panel-heading table-panel-heading"><div><h3>Customer balances</h3><p>Outstanding amounts and repayment progress</p></div><Button variant="secondary" icon={Download} onClick={exportDebts}>Export</Button></div><div className="table-scroll"><table><thead><tr><th>CUSTOMER</th><th>DESCRIPTION</th><th>DATE</th><th>AMOUNT</th><th>PAID</th><th>BALANCE</th><th>STATUS</th><th></th></tr></thead><tbody>{data.debts.map(d=>{const balance=Math.max(0,d.amount-d.paid);return <tr key={d.id}><td><div className="customer-cell"><span className="avatar small-avatar">{d.customer.split(' ').map(x=>x[0]).slice(0,2).join('')}</span><span><b>{d.customer}</b><small>{d.phone||'No phone number'}</small></span></div></td><td>{d.description}</td><td>{shortDate(d.date)}</td><td>{money(d.amount)}</td><td>{money(d.paid)}</td><td><b>{money(balance)}</b></td><td>{balance===0?<Badge tone="green">Settled</Badge>:<Badge tone="orange">Outstanding</Badge>}</td><td>{balance>0&&<button className="text-link" onClick={()=>openModal('repayment',d)}>Add payment</button>}</td></tr>})}</tbody></table>{!data.debts.length&&<EmptyState icon={HandCoins} title="No debt records" description="Credit sales and customer balances will appear here."/>}</div></div>
  </>;

  const renderReports = () => <>
    <SectionHeading eyebrow="BUSINESS PERFORMANCE" title="Reports & insights" description="Understand sales, costs and profitability across your shop." action={<Button variant="secondary" icon={Download} onClick={exportSales}>Export sales data</Button>}/>
    <div className="stat-grid compact-stats"><StatCard label="Revenue recorded" value={money(data.sales.reduce((s,x)=>s+x.total,0))} icon={Wallet} tone="green" note="All recorded sales"/><StatCard label="Gross profit" value={money(data.sales.reduce((s,x)=>s+x.profit,0))} icon={TrendingUp} tone="purple" note="Before operating expenses"/><StatCard label="Operating expenses" value={money(data.expenses.reduce((s,x)=>s+x.amount,0))} icon={TrendingDown} tone="orange" note="Recorded shop expenses"/><StatCard label="Net operating profit" value={money(data.sales.reduce((s,x)=>s+x.profit,0)-data.expenses.reduce((s,x)=>s+x.amount,0))} icon={CircleDollarSign} tone="blue" note="Gross profit less expenses"/></div>
    <div className="dashboard-grid reports-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Revenue & profit trend</h3><p>Daily performance for the last 7 days</p></div></div><div className="chart-area tall-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={salesLast7} margin={{top:10,right:8,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0eb"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#89948d',fontSize:12}}/><YAxis axisLine={false} tickLine={false} tick={{fill:'#89948d',fontSize:11}} tickFormatter={v=>v>=1000?`${v/1000}k`:v}/><Tooltip formatter={v=>money(v)} contentStyle={{border:'1px solid #e8eee8',borderRadius:12}}/><Bar dataKey="revenue" name="Revenue" fill="#20a477" radius={[6,6,0,0]}/><Bar dataKey="profit" name="Gross profit" fill="#9b84dc" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></div><div className="panel"><div className="panel-heading"><div><h3>Stock by category</h3><p>Unit distribution across products</p></div></div><div className="pie-wrap"><ResponsiveContainer width="100%" height={205}><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={57} outerRadius={83} paddingAngle={4}>{categoryData.map((entry,index)=><Cell key={entry.name} fill={['#20a477','#77b7e5','#edbd65','#a48ce0','#e78da6'][index%5]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><div className="category-legend">{categoryData.map((c,i)=><span key={c.name}><i style={{background:['#20a477','#77b7e5','#edbd65','#a48ce0','#e78da6'][i%5]}}/>{c.name}<b>{c.value}</b></span>)}</div></div></div>
    <div className="panel table-panel"><div className="panel-heading"><div><h3>Operating expenses</h3><p>Expenses included in net profit calculations</p></div><Button onClick={()=>openModal('expense')} icon={Plus}>Add expense</Button></div><div className="table-scroll"><table><thead><tr><th>DATE</th><th>CATEGORY</th><th>DESCRIPTION</th><th>AMOUNT</th></tr></thead><tbody>{data.expenses.map(e=><tr key={e.id}><td>{shortDate(e.date)}</td><td>{e.category}</td><td>{e.note}</td><td><b>{money(e.amount)}</b></td></tr>)}</tbody></table></div></div>
  </>;

  const renderTeam = () => <>
    <SectionHeading eyebrow="ACCESS & PERMISSIONS" title="Team members" description="Manage who can access your shop workspace and financial information." action={<Button onClick={()=>openModal('team')} icon={Plus}>Add team member</Button>}/>
    <div className="info-banner"><ShieldCheck size={20}/><div><b>Financial information stays protected</b><p>Only the owner and trusted manager role can access profit reports. Staff can record daily shop activities without viewing profitability.</p></div></div>
    <div className="panel table-panel"><div className="panel-heading"><div><h3>People with access</h3><p>{data.team.length} registered team members</p></div></div><div className="table-scroll"><table><thead><tr><th>TEAM MEMBER</th><th>EMAIL</th><th>ROLE</th><th>STATUS</th><th>ACCESS</th></tr></thead><tbody>{data.team.map(u=><tr key={u.id}><td><div className="customer-cell"><span className="avatar">{u.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</span><b>{u.name}</b></div></td><td>{u.email}</td><td><Badge tone={u.role==='Owner'?'purple':u.role==='Trusted manager'?'blue':'gray'}>{u.role}</Badge></td><td><Badge tone={u.status==='Active'?'green':'red'}>{u.status}</Badge></td><td>{u.role==='Owner'||u.role==='Trusted manager'?<span className="access-good"><ShieldCheck size={14}/> Financial access</span>:<span className="muted-small">Operational access</span>}</td></tr>)}</tbody></table></div></div>
  </>;

  const renderSettings = () => <>
    <SectionHeading eyebrow="WORKSPACE PREFERENCES" title="Settings" description="Customise your shop profile, alerts and data preferences."/>
    <div className="settings-grid"><div className="panel settings-panel"><div className="panel-heading"><div><h3>Shop profile</h3><p>Basic information about your business</p></div></div><div className="settings-form"><Field label="Shop name"><input value={shopName} onChange={e=>setShopName(e.target.value)}/></Field><Field label="Location"><input value={data.shop.location} onChange={e=>update({shop:{...data.shop,location:e.target.value}})}/></Field><Button onClick={()=>{update({shop:{...data.shop,name:shopName}});setNotice('Shop profile saved')}}>Save changes</Button></div></div><div className="panel settings-panel"><div className="panel-heading"><div><h3>Stock alerts</h3><p>Set when the app should notify you</p></div></div><div className="settings-form"><Field label="Default low-stock threshold"><input type="number" min="1" value={lowStock} onChange={e=>setLowStock(e.target.value)}/></Field><Field label="Expiry warning window (days)"><select value={expiryDays} onChange={e=>setExpiryDays(e.target.value)}><option value="30">30 days</option><option value="60">60 days</option><option value="90">90 days</option><option value="120">120 days</option><option value="180">180 days</option></select></Field><Button onClick={()=>{update({shop:{...data.shop,lowStock:Number(lowStock),expiryDays:Number(expiryDays)}});setNotice('Alert preferences saved')}}>Save preferences</Button></div></div><div className="panel settings-panel"><div className="panel-heading"><div><h3>Data & backup</h3><p>Download a copy of the information saved in this browser</p></div></div><div className="settings-form"><div className="backup-row"><span className="backup-icon"><Download size={19}/></span><div><b>Export inventory</b><small>Download product and stock information as CSV</small></div><Button variant="secondary" size="sm" onClick={exportProducts}>Export</Button></div><div className="backup-row"><span className="backup-icon"><ClipboardList size={19}/></span><div><b>Export sales</b><small>Download daily sales records as CSV</small></div><Button variant="secondary" size="sm" onClick={exportSales}>Export</Button></div><div className="backup-row"><span className="backup-icon"><HandCoins size={19}/></span><div><b>Export customer balances</b><small>Download debt and repayment records</small></div><Button variant="secondary" size="sm" onClick={exportDebts}>Export</Button></div></div></div><div className="panel settings-panel"><div className="panel-heading"><div><h3>About this workspace</h3><p>Application information</p></div></div><div className="about-list"><div><span>Application</span><b>StockNest</b></div><div><span>Storage mode</span><b>Local browser storage</b></div><div><span>Connection</span><b>{online?'Online':'Offline'}</b></div><div><span>Current access</span><b>{role}</b></div></div></div></div>
  </>;

  const pageMap={'Dashboard':renderDashboard,'Products':renderProducts,'Inventory':renderInventory,'Daily sales':renderSales,'Purchases':renderPurchases,'Expiry alerts':renderExpiry,'Debts':renderDebts,'Reports':renderReports,'Team':renderTeam,'Settings':renderSettings};
  const pageContent=pageMap[active]||renderDashboard;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?'sidebar-open':''}`}>
      <div className="brand"><span className="brand-mark"><Leaf size={22}/></span><span><b>stocknest</b><small>SHOP MANAGEMENT</small></span><button className="sidebar-close" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <div className="shop-switch"><span className="shop-avatar">GF</span><span><b>{data.shop.name}</b><small>{data.shop.location}</small></span><ChevronDown size={15}/></div>
      <nav className="side-nav">{NAV.map(group=><div className="nav-group" key={group.group}><div className="nav-label">{group.group}</div>{group.items.filter(([name,,access])=>access==='owner'?!isOwner:access==='finance'?!isFinance:true).map(([name,Icon])=><button key={name} className={`nav-item ${active===name?'active':''}`} onClick={()=>setPage(name)}><Icon size={18}/><span>{name}</span>{name==='Expiry alerts'&&(expiring.length+expired.length)>0&&<em>{expiring.length+expired.length}</em>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="support-card"><span className="support-spark"><Sparkles size={16}/></span><b>Need a hand?</b><p>Find tips to get more from your shop workspace.</p><button onClick={()=>setNotice('Help centre is coming soon')}>Visit help centre <ArrowRight size={13}/></button></div><div className="profile-mini"><span className="avatar profile-avatar">{currentUser.split(' ').map(x=>x[0]).slice(0,2).join('')}</span><span><b>{currentUser}</b><small>{role}</small></span><button className="icon-button mini-more" onClick={()=>setNotice('You are signed in for this workspace')}><MoreHorizontal size={18}/></button></div></div>
    </aside>
    {mobileOpen&&<div className="mobile-scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" onClick={()=>setMobileOpen(true)}><Menu size={21}/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/><b>{active}</b></div></div><div className="topbar-right"><div className={`connection-pill ${online?'':'offline'}`}>{online?<Wifi size={14}/>:<WifiOff size={14}/>}<span>{online?'Online':'Offline'}</span></div><div className="role-picker"><span>Viewing as</span><select value={role} onChange={e=>{setRole(e.target.value);setCurrentUser(e.target.value==='Owner'?'Taiwo Monsuru':e.target.value==='Trusted manager'?'Kemi Afolabi':'Amaka Okoye');if(e.target.value==='Staff'&&['Reports','Team','Settings'].includes(active))setActive('Dashboard')}}><option>Owner</option><option>Trusted manager</option><option>Staff</option></select><ChevronDown size={13}/></div><button className="notification-button" onClick={()=>setPage('Expiry alerts')}><Bell size={18}/>{(lowProducts.length+expiring.length+expired.length)>0&&<i/>}</button><span className="top-avatar">TM</span></div></header>
      <div className="page-wrap">{pageContent()}</div>
      <footer className="app-footer"><span>© 2026 StockNest</span><span><span className="footer-dot"/> Your shop, in one place</span><span>Saved on this device</span></footer>
    </main>
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
    {modal&&<AppModal modal={modal} products={products} onClose={closeModal} onSaveProduct={saveProduct} onSaveSale={saveSale} onSavePurchase={savePurchase} onSaveDebtPayment={saveDebtPayment} onSaveExpense={saveExpense} onSaveAdjustment={saveAdjustment} onAddTeam={addTeamMember} onNotice={setNotice} onUpdate={update} data={data}/>}
  </div>;
}

function AppModal({modal,products,onClose,onSaveProduct,onSaveSale,onSavePurchase,onSaveDebtPayment,onSaveExpense,onSaveAdjustment,onAddTeam,onNotice,onUpdate,data}) {
  const [form,setForm]=useState(()=>{
    const p=modal.record;
    if(modal.type==='product'&&p)return {name:p.name,sku:p.sku,category:p.category,unit:p.unit,stock:p.stock,reorderLevel:p.reorderLevel,costPrice:p.costPrice,sellingPrice:p.sellingPrice,supplier:p.supplier||'',expiry:''};
    if(modal.type==='adjustment'&&p)return {productId:p.id,kind:'add',qty:1,expiry:'',reason:'Stock correction'};
    return {date:today(),productId:products[0]?.id||'',qty:1,unitPrice:products[0]?.sellingPrice||0,costPrice:products[0]?.costPrice||0,customer:'Walk-in customer',phone:'',payment:'Cash',paid:0,supplier:'',expiry:'',category:'Transport',amount:'',note:'',name:'',email:'',role:'Staff',kind:'add',reason:'Stock adjustment',description:'',lowStock:10};
  });
  const set=(key,value)=>setForm(prev=>({...prev,[key]:value}));
  const selectedProduct=products.find(p=>p.id===form.productId);
  const submit=e=>{e.preventDefault();switch(modal.type){case'product':onSaveProduct({...form,stock:Number(form.stock),reorderLevel:Number(form.reorderLevel),costPrice:Number(form.costPrice),sellingPrice:Number(form.sellingPrice)});break;case'sale':onSaveSale(form);break;case'purchase':onSavePurchase(form);break;case'repayment':onSaveDebtPayment(form);break;case'expense':onSaveExpense(form);break;case'adjustment':onSaveAdjustment(form);break;case'debt':onUpdate({debts:[{id:uid(),customer:form.customer,phone:form.phone,description:form.description,date:form.date,amount:Number(form.amount),paid:0},...data.debts]});onClose();onNotice('Debt record added');break;case'team':onAddTeam(form);break;default:onClose();}};
  const title={product:modal.record?'Edit product':'Add a product',sale:'Record daily sale',purchase:'Record a purchase',repayment:'Record debt repayment',expense:'Record an expense',adjustment:'Adjust inventory',debt:'Add customer debt',team:'Add team member'}[modal.type];
  const subtitle={product:'Add the details used to identify and track this item.',sale:'Enter the items sold. Stock will update automatically.',purchase:'Record the goods received from your supplier.',repayment:`Add a payment against ${modal.record?.customer || 'this customer'}’s balance.`,expense:'Keep track of the shop’s running costs.',adjustment:'Correct the available stock quantity.',debt:'Create a customer balance record.',team:'Give a team member access to the workspace.'}[modal.type];
  return <Modal title={title} subtitle={subtitle} onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      {modal.type==='product'&&<div className="form-grid"><Field label="Product name"><input required value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Paracetamol 500mg"/></Field><Field label="SKU / product code"><input required value={form.sku} onChange={e=>set('sku',e.target.value)} placeholder="e.g. MED-001"/></Field><Field label="Category"><select value={form.category} onChange={e=>set('category',e.target.value)}>{['Medicines','Medical Equipment','Wellness','Personal Care','First Aid','Other'].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Unit"><select value={form.unit} onChange={e=>set('unit',e.target.value)}>{['pcs','packs','bottles','boxes','cartons','kits','units','tubes','sachets'].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Opening stock"><input type="number" min="0" required value={form.stock} onChange={e=>set('stock',e.target.value)} disabled={!!modal.record}/></Field><Field label="Reorder level"><input type="number" min="0" required value={form.reorderLevel} onChange={e=>set('reorderLevel',e.target.value)}/></Field><Field label="Cost price (₦)"><input type="number" min="0" required value={form.costPrice} onChange={e=>set('costPrice',e.target.value)}/></Field><Field label="Selling price (₦)"><input type="number" min="0" required value={form.sellingPrice} onChange={e=>set('sellingPrice',e.target.value)}/></Field><Field label="Supplier" wide><input value={form.supplier} onChange={e=>set('supplier',e.target.value)} placeholder="Supplier name"/></Field>{!modal.record&&<Field label="Expiry date (optional)" wide><input type="date" value={form.expiry} onChange={e=>set('expiry',e.target.value)}/></Field>}</div>}
      {modal.type==='sale'&&<div className="form-grid"><Field label="Product" wide><select required value={form.productId} onChange={e=>{const p=products.find(x=>x.id===e.target.value);setForm(prev=>({...prev,productId:e.target.value,unitPrice:p?.sellingPrice||0}))}}>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.stock} available</option>)}</select></Field><div className="field-hint field-wide">Available stock: <b>{selectedProduct?.stock??0} {selectedProduct?.unit||'units'}</b></div><Field label="Quantity sold"><input type="number" min="1" max={selectedProduct?.stock||1} required value={form.qty} onChange={e=>set('qty',e.target.value)}/></Field><Field label="Selling price per unit (₦)"><input type="number" min="0" required value={form.unitPrice} onChange={e=>set('unitPrice',e.target.value)}/></Field><Field label="Customer name"><input value={form.customer} onChange={e=>set('customer',e.target.value)} placeholder="Walk-in customer"/></Field><Field label="Phone number"><input value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="Optional"/></Field><Field label="Payment method"><select value={form.payment} onChange={e=>setForm(prev=>({...prev,payment:e.target.value,paid:e.target.value==='Credit'?0:Number(prev.qty)*Number(prev.unitPrice)}))}><option>Cash</option><option>Transfer</option><option>POS</option><option>Credit</option></select></Field>{form.payment==='Credit'&&<Field label="Amount paid now (₦)"><input type="number" min="0" value={form.paid} onChange={e=>set('paid',e.target.value)}/></Field>}<Field label="Sale date"><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></Field><div className="total-preview field-wide"><span>Sale total</span><b>{money(Number(form.qty)*Number(form.unitPrice))}</b></div></div>}
      {modal.type==='purchase'&&<div className="form-grid"><Field label="Product" wide><select required value={form.productId} onChange={e=>{const p=products.find(x=>x.id===e.target.value);setForm(prev=>({...prev,productId:e.target.value,costPrice:p?.costPrice||0,supplier:p?.supplier||''}))}}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Quantity received"><input type="number" min="1" required value={form.qty} onChange={e=>set('qty',e.target.value)}/></Field><Field label="Unit cost price (₦)"><input type="number" min="0" required value={form.costPrice} onChange={e=>set('costPrice',e.target.value)}/></Field><Field label="Supplier" wide><input required value={form.supplier} onChange={e=>set('supplier',e.target.value)} placeholder="Supplier or distributor"/></Field><Field label="Batch expiry date"><input type="date" value={form.expiry} onChange={e=>set('expiry',e.target.value)}/></Field><Field label="Purchase date"><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></Field><div className="total-preview field-wide"><span>Total purchase cost</span><b>{money(Number(form.qty)*Number(form.costPrice))}</b></div></div>}
      {modal.type==='adjustment'&&<div className="form-grid"><Field label="Product" wide><select required value={form.productId} onChange={e=>set('productId',e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{p.name} · Current stock: {p.stock}</option>)}</select></Field><Field label="Adjustment type"><select value={form.kind} onChange={e=>set('kind',e.target.value)}><option value="add">Add stock</option><option value="remove">Remove stock</option></select></Field><Field label="Quantity"><input type="number" min="1" required value={form.qty} onChange={e=>set('qty',e.target.value)}/></Field>{form.kind==='add'&&<Field label="Expiry date (optional)" wide><input type="date" value={form.expiry} onChange={e=>set('expiry',e.target.value)}/></Field>}<Field label="Reason" wide><select value={form.reason} onChange={e=>set('reason',e.target.value)}><option>Stock correction</option><option>Damaged goods</option><option>Expired goods</option><option>Found stock</option><option>Internal use</option><option>Other</option></select></Field></div>}
      {modal.type==='repayment'&&<div className="form-grid"><div className="debt-summary field-wide"><span>Outstanding balance</span><b>{money(modal.record.amount-modal.record.paid)}</b></div><Field label="Amount received (₦)" wide><input type="number" min="1" max={modal.record.amount-modal.record.paid} required value={form.amount} onChange={e=>set('amount',e.target.value)} placeholder="Enter amount received"/></Field><Field label="Payment date" wide><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></Field></div>}
      {modal.type==='expense'&&<div className="form-grid"><Field label="Expense category"><select value={form.category} onChange={e=>set('category',e.target.value)}>{['Transport','Utilities','Rent','Salaries','Packaging','Repairs','Other'].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Amount (₦)"><input type="number" min="1" required value={form.amount} onChange={e=>set('amount',e.target.value)}/></Field><Field label="Description" wide><input required value={form.note} onChange={e=>set('note',e.target.value)} placeholder="What was this expense for?"/></Field><Field label="Date" wide><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></Field></div>}
      {modal.type==='debt'&&<div className="form-grid"><Field label="Customer name"><input required value={form.customer} onChange={e=>set('customer',e.target.value)}/></Field><Field label="Phone number"><input value={form.phone} onChange={e=>set('phone',e.target.value)}/></Field><Field label="Amount owed (₦)"><input type="number" min="1" required value={form.amount} onChange={e=>set('amount',e.target.value)}/></Field><Field label="Date"><input type="date" value={form.date} onChange={e=>set('date',e.target.value)}/></Field><Field label="Description" wide><input value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Items or reason for credit"/></Field></div>}
      {modal.type==='team'&&<div className="form-grid"><Field label="Full name" wide><input required value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Team member name"/></Field><Field label="Email address" wide><input type="email" required value={form.email} onChange={e=>set('email',e.target.value)} placeholder="name@example.com"/></Field><Field label="Access role" wide><select value={form.role} onChange={e=>set('role',e.target.value)}><option>Staff</option><option>Trusted manager</option></select></Field><div className="field-hint field-wide">Trusted managers can view financial reports. Staff have operational access only.</div></div>}
      <div className="modal-actions"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">{modal.type==='product'?(modal.record?'Save changes':'Add product'):modal.type==='sale'?'Save sale':modal.type==='purchase'?'Save purchase':modal.type==='repayment'?'Record payment':modal.type==='expense'?'Save expense':modal.type==='adjustment'?'Update stock':modal.type==='team'?'Add member':'Save record'}</Button></div>
    </form>
  </Modal>;
}
