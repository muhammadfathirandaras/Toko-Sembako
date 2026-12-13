const KP='sembako_produk',KT='sembako_trx';
const Store={
  get(k){try{return JSON.parse(localStorage.getItem(k))||[]}catch(e){return[]}},
  set(k,v){localStorage.setItem(k,JSON.stringify(v))}
};
const rp=n=>'Rp '+Number(n).toLocaleString('id-ID');
const $id=id=>document.getElementById(id);
function seed(){
  if(localStorage.getItem(KP)!==null)return;
  const d=[['Beras 5 kg','Beras',68000,25],['Minyak Goreng 1 L','Minyak',18000,40],['Gula Pasir 1 kg','Gula',17500,8],
    ['Telur Ayam 1 kg','Telur',28000,15],['Mie Instan','Mie',3500,100],['Tepung Terigu 1 kg','Tepung',12000,4]];
  const out=[];
  for(let i=0;i<d.length;i++)out.push({id:i+1,nama:d[i][0],kategori:d[i][1],harga:d[i][2],stok:d[i][3]});
  Store.set(KP,out);
}
function pesan(teks,ok){const el=$id('pesan');el.textContent=teks;el.className='pesan '+(ok?'ok':'gagal');}
function setErr(id,teks){$id('e-'+id).textContent=teks;return teks===''}
const BATAS=10;
const aman=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const tgl=s=>s.split(/[, ]/)[0];

/* ---------- Dashboard ---------- */
function initDashboard(){
  const p=Store.get(KP),t=Store.get(KT);
  const hari=new Date().toLocaleDateString('id-ID');
  let stok=0,omzet=0,trx=0,tipis=[];
  for(const x of p){stok+=x.stok;if(x.stok<=BATAS)tipis.push(x)}
  for(const x of t){if(tgl(x.tanggal)===hari){omzet+=x.total;trx++}}
  $id('s-produk').textContent=p.length;
  $id('s-stok').textContent=stok;
  $id('s-omzet').textContent=rp(omzet);$id('s-trx').textContent=trx;
  $id('s-tipis').innerHTML=tipis.length
    ?tipis.map(x=>`<tr><td>${aman(x.nama)}</td><td class="tipis">${x.stok}</td></tr>`).join('')
    :'<tr><td class="kosong">Semua stok aman.</td></tr>';
}

/* ---------- Produk ---------- */
function renderProduk(){
  const p=Store.get(KP);
  $id('tbody').innerHTML=p.length?p.map(x=>`<tr>
    <td>${aman(x.nama)}</td><td>${aman(x.kategori)}</td><td><span class="harga">${rp(x.harga)}</span></td>
    <td class="${x.stok<=BATAS?'tipis':''}">${x.stok}</td>
    <td><button class="garis" data-aksi="edit" data-id="${x.id}">Ubah</button>
    <button class="merah" data-aksi="hapus" data-id="${x.id}">Hapus</button></td></tr>`).join('')
    :'<tr><td colspan="5" class="kosong">Belum ada produk. Isi formulir di samping.</td></tr>';
}
function simpanProduk(e){
  e.preventDefault();
  const nama=$id('nama').value.trim(),kat=$id('kategori').value,
        harga=parseInt($id('harga').value,10),stok=parseInt($id('stok').value,10),idEdit=$id('id').value;
  let valid=true;
  valid=setErr('nama',nama.length<3?'Nama minimal 3 karakter.':'')&&valid;
  valid=setErr('kategori',kat===''?'Pilih kategori.':'')&&valid;
  valid=setErr('harga',!(harga>0)?'Harga harus lebih dari 0.':'')&&valid;
  valid=setErr('stok',!(stok>=0)?'Stok tidak boleh kosong atau negatif.':'')&&valid;
  if(!valid)return;
  const p=Store.get(KP);
  if(idEdit){
    for(const x of p){if(x.id==idEdit){x.nama=nama;x.kategori=kat;x.harga=harga;x.stok=stok}}
    pesan('Produk diperbarui.',true);
  }else{
    const id=p.length?Math.max(...p.map(x=>x.id))+1:1;
    p.push({id,nama,kategori:kat,harga,stok});
    pesan('Produk ditambahkan.',true);
  }
  Store.set(KP,p);$id('fProduk').reset();$id('id').value='';$id('judulForm').textContent='Tambah produk';
  renderProduk();
}
function initProduk(){
  renderProduk();
  $id('fProduk').addEventListener('submit',simpanProduk);
  $id('tbody').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const id=Number(b.dataset.id),p=Store.get(KP);
    if(b.dataset.aksi==='hapus'){
      if(!confirm('Hapus produk ini?'))return;
      Store.set(KP,p.filter(x=>x.id!==id));renderProduk();pesan('Produk dihapus.',true);
    }else{
      const x=p.find(x=>x.id===id);
      $id('id').value=x.id;$id('nama').value=x.nama;$id('kategori').value=x.kategori;
      $id('harga').value=x.harga;$id('stok').value=x.stok;$id('judulForm').textContent='Ubah produk';
      $id('nama').focus();
    }
  });
  $id('batal').addEventListener('click',()=>{$id('id').value='';$id('judulForm').textContent='Tambah produk'});
  // jQuery: pencarian produk langsung saat mengetik
  $('#cari').on('input',function(){
    const q=$(this).val().toLowerCase();
    $('#tbody tr').each(function(){$(this).toggle($(this).text().toLowerCase().includes(q))});
  });
}

/* ---------- Kasir ---------- */
let keranjang=[];
const totalBelanja=()=>keranjang.reduce((s,x)=>s+x.harga*x.qty,0);
const diNota=id=>(keranjang.find(k=>k.id===id)||{qty:0}).qty;
let kategoriAktif='';
function renderFilter(){
  const k=[...new Set(Store.get(KP).map(x=>x.kategori))];
  $id('filter').innerHTML=['',...k].map(x=>`<button type="button" class="${x===kategoriAktif?'':'garis'}" aria-pressed="${x===kategoriAktif}" data-k="${aman(x)}">${aman(x||'Semua')}</button>`).join('');
}
function renderRak(){
  const q=$id('cari').value.trim().toLowerCase();
  const p=Store.get(KP).filter(x=>!kategoriAktif||x.kategori===kategoriAktif).filter(x=>(x.nama+' '+x.kategori).toLowerCase().includes(q));
  $id('rak').innerHTML=p.map(x=>{const sisa=x.stok-diNota(x.id);
    return `<button type="button" data-id="${x.id}" ${sisa>0?'':'disabled'}><span>${aman(x.nama)}</span>
    <small class="${sisa<=BATAS?'tipis':''}">${sisa>0?'sisa '+sisa:'habis'}</small><span class="harga">${rp(x.harga)}</span></button>`}).join('')||'<p>Barang tidak ditemukan.</p>';
}
function hitungKembali(){
  const u=parseInt($id('uang').value,10)||0;
  $id('kembali').textContent=rp(Math.max(u-totalBelanja(),0));
}
function renderKeranjang(){
  $id('kbody').innerHTML=keranjang.map((x,i)=>`<tr><td>${aman(x.nama)}<br><small>${rp(x.harga)}</small></td>
    <td><button type="button" class="garis" data-i="${i}" data-d="-1" aria-label="Kurangi">-</button> ${x.qty}
    <button type="button" class="garis" data-i="${i}" data-d="1" aria-label="Tambah">+</button></td>
    <td>${rp(x.harga*x.qty)}</td></tr>`).join('')||'<tr><td>Klik barang untuk menambahkannya.</td></tr>';
  $id('total').textContent=rp(totalBelanja());
  hitungKembali();renderRak();
}
function tambahItem(id){
  const x=Store.get(KP).find(p=>p.id===id);
  if(!x)return;
  if(diNota(id)>=x.stok){pesan('Stok '+x.nama+' hanya '+x.stok+'.',false);return}
  const ada=keranjang.find(k=>k.id===id);
  if(ada)ada.qty++;else keranjang.push({id,nama:x.nama,harga:x.harga,qty:1});
  $id('pesan').className='pesan';renderKeranjang();
}
function bayar(){
  const uang=parseInt($id('uang').value,10),total=totalBelanja(),p=Store.get(KP);
  if(!keranjang.length){pesan('Nota masih kosong.',false);return}
  if(!(uang>=total)){pesan('Uang kurang. Total '+rp(total)+'.',false);return}
  const kurang=keranjang.find(k=>!p.some(x=>x.id===k.id&&x.stok>=k.qty));
  if(kurang){pesan('Stok '+kurang.nama+' sudah berubah. Kurangi jumlahnya di nota.',false);renderRak();return}
  for(const k of keranjang)p.find(x=>x.id===k.id).stok-=k.qty;
  const t=Store.get(KT);
  t.push({id:t.length+1,tanggal:new Date().toLocaleString('id-ID'),items:keranjang,total,bayar:uang});
  Store.set(KP,p);Store.set(KT,t);
  keranjang=[];$id('uang').value='';renderKeranjang();
  pesan('Transaksi tersimpan. Kembalian: '+rp(uang-total),true);
}
function initKasir(){
  renderFilter();renderKeranjang();
  $id('filter').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    kategoriAktif=b.dataset.k;renderFilter();renderRak();
  });
  $id('cari').addEventListener('input',renderRak);
  $id('cari').addEventListener('keydown',e=>{
    if(e.key!=='Enter')return;
    const b=$id('rak').querySelector('button:enabled');
    if(b){e.target.value='';tambahItem(Number(b.dataset.id))}
  });
  $id('rak').addEventListener('click',e=>{const b=e.target.closest('button');if(b)tambahItem(Number(b.dataset.id))});
  $id('kbody').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const i=Number(b.dataset.i),k=keranjang[i];
    if(b.dataset.d==='1')return tambahItem(k.id);
    if(--k.qty<1)keranjang.splice(i,1);
    renderKeranjang();
  });
  $id('uang').addEventListener('input',hitungKembali);
  $id('cepat').addEventListener('click',e=>{
    const u=e.target.dataset.u;if(!u)return;
    $id('uang').value=u==='pas'?totalBelanja():u;hitungKembali();
  });
  $id('bayar').addEventListener('click',bayar);
}

/* ---------- Laporan ---------- */
function initLaporan(){
  const t=Store.get(KT);let omzet=0;
  for(const x of t)omzet+=x.total;
  $id('l-jumlah').textContent=t.length;$id('l-omzet').textContent=rp(omzet);
  const hari={};
  for(const x of t.slice().reverse())(hari[tgl(x.tanggal)]=hari[tgl(x.tanggal)]||[]).push(x);
  $id('lbody').innerHTML=Object.entries(hari).map(([d,l])=>`<section class="hari"><h2>${d}: ${rp(l.reduce((a,x)=>a+x.total,0))}</h2>
    <table><tbody>${l.map(x=>`<tr><td>#${x.id}</td><td>${x.tanggal.slice(d.length).replace(/^,? /,'')}</td>
    <td>${x.items.map(i=>aman(i.nama)+' x'+i.qty).join(', ')}</td><td><span class="harga">${rp(x.total)}</span></td></tr>`).join('')}</tbody></table></section>`).join('')
    ||'<p>Belum ada transaksi. Mulai dari halaman Kasir.</p>';
  $id('reset').addEventListener('click',()=>{
    if(confirm('Hapus semua data produk & transaksi?')){localStorage.removeItem(KP);localStorage.removeItem(KT);location.reload()}
  });
}

document.addEventListener('DOMContentLoaded',()=>{
  seed();
  const fn={dashboard:initDashboard,produk:initProduk,kasir:initKasir,laporan:initLaporan}[document.body.dataset.page];
  if(fn)fn();
});