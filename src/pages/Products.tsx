import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Plus, Search, Edit, Trash2, Loader2,
    ChefHat, Box, ScanLine, Scale
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { extractReceiptData } from '@/lib/gemini';
import './Products.css';

interface Product {
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number; // Stok produk jadi (opsional)
    min_stock: number;
    image_url?: string;
}

interface Ingredient {
    id: string;
    name: string;
    category: string;
    cost: number;
    stock: number;
    min_stock: number;
    unit: string;
}

interface RecipeItem {
    ingredient_id: string;
    ingredient_name: string; // Untuk tampilan saja
    unit: string; // Untuk tampilan
    amount: number;
}

const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export default function Products() {
    const [activeTab, setActiveTab] = useState<'product' | 'ingredient'>('product');
    const [items, setItems] = useState<(Product | Ingredient)[]>([]);
    const [allIngredients, setAllIngredients] = useState<Ingredient[]>([]); // Untuk dropdown resep
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // State Modal & Toast
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Form Data
    const [formData, setFormData] = useState({
        name: '', category: '', price: 0, cost: 0, stock: 0, min_stock: 0, unit: 'pcs', image_url: ''
    });

    // RESEP STATE (BARU)
    const [recipe, setRecipe] = useState<RecipeItem[]>([]);
    const [selectedIngredientId, setSelectedIngredientId] = useState<string>("");

    const [imageFile, setImageFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Bulk Data & AI
    const [bulkIngredients, setBulkIngredients] = useState([{ name: '', stock: 0, min_stock: 0, cost: 0, unit: 'kg' }]);
    const [isScanning, setIsScanning] = useState(false);
    const receiptInputRef = useRef<HTMLInputElement>(null);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // --- FETCH DATA UTAMA ---
    const fetchData = async () => {
        try {
            setLoading(true);
            const tableName = activeTab === 'product' ? 'products' : 'ingredients';
            const { data, error } = await supabase.from(tableName).select('*').order('created_at', { ascending: false });
            if (error) throw error;
            setItems(data || []);

            // Jika sedang di tab produk, ambil juga daftar semua bahan baku untuk dropdown resep
            if (activeTab === 'product') {
                const { data: ingr } = await supabase.from('ingredients').select('*');
                setAllIngredients(ingr || []);
            }
        } catch (error: any) {
            console.error("Error fetching:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setItems([]);
        fetchData();
    }, [activeTab]);

    // --- FETCH RESEP SAAT EDIT PRODUK ---
    const fetchRecipe = async (productId: string) => {
        const { data, error } = await supabase
            .from('product_recipes')
            .select('ingredient_id, amount, ingredients(name, unit)')
            .eq('product_id', productId);

        if (data) {
            const mappedRecipe = data.map((r: any) => ({
                ingredient_id: r.ingredient_id,
                ingredient_name: r.ingredients?.name,
                unit: r.ingredients?.unit,
                amount: r.amount
            }));
            setRecipe(mappedRecipe);
        }
    };

    // --- HANDLERS UTAMA ---
    const handleAddClick = () => {
        setEditingId(null);
        setImageFile(null);
        setRecipe([]); // Reset resep
        setFormData({ name: '', category: '', price: 0, cost: 0, stock: 0, min_stock: 0, unit: 'pcs', image_url: '' });
        setIsDialogOpen(true);
    };

    const handleEditClick = async (item: any) => {
        setEditingId(item.id);
        setImageFile(null);
        setRecipe([]); // Reset dulu

        // Isi Form
        setFormData({
            name: item.name, category: item.category, price: item.price || 0, cost: item.cost || 0,
            stock: item.stock, min_stock: item.min_stock, unit: item.unit || 'pcs', image_url: item.image_url || ''
        });

        // Ambil Resep jika Produk
        if (activeTab === 'product') {
            await fetchRecipe(item.id);
        }

        setIsDialogOpen(true);
    };

    // --- LOGIC TAMBAH BAHAN KE RESEP ---
    const addIngredientToRecipe = () => {
        if (!selectedIngredientId) return;

        // Cek duplikat
        if (recipe.find(r => r.ingredient_id === selectedIngredientId)) {
            showToast("Bahan sudah ada di resep", 'error');
            return;
        }

        const ingredientData = allIngredients.find(i => i.id === selectedIngredientId);
        if (ingredientData) {
            setRecipe([...recipe, {
                ingredient_id: selectedIngredientId,
                ingredient_name: ingredientData.name,
                unit: ingredientData.unit,
                amount: 1 // Default 1
            }]);
            setSelectedIngredientId(""); // Reset dropdown
        }
    };

    const removeRecipeItem = (index: number) => {
        const newRecipe = [...recipe];
        newRecipe.splice(index, 1);
        setRecipe(newRecipe);
    };

    const updateRecipeAmount = (index: number, val: number) => {
        const newRecipe = [...recipe];
        newRecipe[index].amount = val;
        setRecipe(newRecipe);
    };

    // --- SIMPAN DATA (SAVE) ---
    const handleSave = async () => {
        try {
            // ... Logic Bulk Insert Ingredients (Sama seperti sebelumnya) ...
            if (activeTab === 'ingredient' && !editingId) {
                /* Logic Bulk Insert sama */
                const payload = bulkIngredients.map(item => ({ name: item.name, category: 'Bahan', stock: Number(item.stock), min_stock: Number(item.min_stock), cost: Number(item.cost), unit: item.unit }));
                await supabase.from('ingredients').insert(payload);
                showToast("Berhasil!", 'success'); fetchData(); setIsDialogOpen(false); return;
            }

            if (!formData.name) { showToast("Nama wajib diisi!", 'error'); return; }

            // Upload Image Logic (Sama)
            let finalImageUrl = formData.image_url;
            if (imageFile) {
                const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`;
                const { error: upErr } = await supabase.storage.from('product-images').upload(fileName, imageFile);
                if (!upErr) {
                    const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
                    finalImageUrl = data.publicUrl;
                }
            }

            // Prepare Payload
            let productId = editingId;
            const tableName = activeTab === 'product' ? 'products' : 'ingredients';
            const payload: any = activeTab === 'product'
                ? { name: formData.name, category: formData.category || 'Makanan', price: Number(formData.price), stock: Number(formData.stock), min_stock: Number(formData.min_stock), image_url: finalImageUrl }
                : { name: formData.name, category: 'Bahan', cost: Number(formData.cost), stock: Number(formData.stock), min_stock: Number(formData.min_stock), unit: formData.unit };

            if (!editingId && activeTab === 'product') payload.sku = `SKU-${Date.now()}`;

            // 1. Simpan Produk/Bahan Utama
            if (editingId) {
                await supabase.from(tableName).update(payload).eq('id', editingId);
            } else {
                const { data, error } = await supabase.from(tableName).insert([payload]).select().single();
                if (error) throw error;
                if (activeTab === 'product') productId = data.id;
            }

            // 2. Simpan RESEP (Hanya jika Produk)
            if (activeTab === 'product' && productId) {
                // Hapus resep lama dulu biar bersih
                await supabase.from('product_recipes').delete().eq('product_id', productId);

                // Masukkan resep baru
                if (recipe.length > 0) {
                    const recipePayload = recipe.map(r => ({
                        product_id: productId,
                        ingredient_id: r.ingredient_id,
                        amount: r.amount
                    }));
                    const { error: recipeErr } = await supabase.from('product_recipes').insert(recipePayload);
                    if (recipeErr) throw recipeErr;
                }
            }

            showToast("Data tersimpan!", 'success');
            fetchData();
            setIsDialogOpen(false);

        } catch (error: any) {
            console.error(error);
            showToast("Gagal menyimpan: " + error.message, 'error');
        }
    };

    // ... Logic AI Scanner, File Select, Delete (Sama seperti sebelumnya) ...
    // (Agar kode tidak terlalu panjang, bagian AI scanner dan helper function lainnya dianggap ada/sama seperti kode sebelumnya)
    const handleFileSelect = (e: any) => { if (e.target.files?.[0]) setImageFile(e.target.files[0]); };
    const handleDelete = async (id: string) => { if (!confirm("Hapus?")) return; await supabase.from(activeTab === 'product' ? 'products' : 'ingredients').delete().eq('id', id); fetchData(); };
    const addBulkRow = () => setBulkIngredients([...bulkIngredients, { name: '', stock: 0, min_stock: 0, cost: 0, unit: 'kg' }]);
    const removeBulkRow = (i: number) => setBulkIngredients(bulkIngredients.filter((_, idx) => idx !== i));
    const updateBulkRow = (i: number, f: string, v: any) => { const n = [...bulkIngredients]; (n[i] as any)[f] = v; setBulkIngredients(n); };

    // AI SCANNER HANDLER
    const handleReceiptScan = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsScanning(true);
        try {
            const data = await extractReceiptData(file);

            if (data.Items && Array.isArray(data.Items)) {
                // Map AI result to Bulk Ingredients format
                const newIngredients = data.Items.map((item: any) => ({
                    name: item.name || 'Unknown',
                    category: 'Bahan',
                    stock: Number(item.qty) || 0,
                    min_stock: 5, // Default min stock
                    cost: Number(item.price) || 0,
                    unit: item.unit || 'pcs'
                }));

                setBulkIngredients(newIngredients);

                // Open Modal in Bulk Mode
                setEditingId(null);
                setFormData({ ...formData, name: '' }); // Reset single form
                setIsDialogOpen(true);
                showToast(`Berhasil scan nota! Ditemukan ${newIngredients.length} item.`, 'success');
            } else {
                showToast("Gagal membaca nota. Coba foto lebih jelas.", 'error');
            }
        } catch (error: any) {
            console.error("Scan Error:", error);
            showToast("Gagal memproses gambar.", 'error');
        } finally {
            setIsScanning(false);
            if (receiptInputRef.current) receiptInputRef.current.value = '';
        }
    };

    const filteredItems = items.filter((item: any) => item.name.toLowerCase().includes(search.toLowerCase()));
    const isBulkMode = activeTab === 'ingredient' && !editingId;

    return (
        <div className="products-container">
            {/* HEADER & TABS SAMA */}
            <header className="products-header">
                <div className="header-title-wrapper">
                    <div className="header-icon-box">{activeTab === 'product' ? <ChefHat size={24} /> : <Box size={24} />}</div>
                    <div><h1 className="header-title">Manajemen Stok</h1></div>
                </div>
                <div className="flex gap-2">
                    {/* BUTTON SCAN NOTA (khusus tab ingredient) */}
                    {activeTab === 'ingredient' && (
                        <>
                            <input
                                type="file"
                                accept="image/*"
                                ref={receiptInputRef}
                                className="hidden"
                                onChange={handleReceiptScan}
                            />
                            <button
                                onClick={() => receiptInputRef.current?.click()}
                                disabled={isScanning}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors disabled:opacity-50"
                            >
                                {isScanning ? <Loader2 className="animate-spin" size={18} /> : <ScanLine size={18} />}
                                Scan Nota AI
                            </button>
                        </>
                    )}
                    <button onClick={handleAddClick} className="add-btn"><Plus size={18} /> Tambah</button>
                </div>
            </header>

            <div className="products-content">
                <div className="tabs-container">
                    <button onClick={() => setActiveTab('product')} className={`tab-btn ${activeTab === 'product' ? 'active' : ''}`}>Menu Jual</button>
                    <button onClick={() => setActiveTab('ingredient')} className={`tab-btn ${activeTab === 'ingredient' ? 'active' : ''}`}>Bahan Baku</button>
                </div>

                {/* SEARCH & GRID SAMA */}
                <div className="search-section"><div className="search-input-box"><Search className="search-icon" /><input value={search} onChange={e => setSearch(e.target.value)} className="pos-search-input" placeholder="Cari..." /></div></div>

                {loading ? <div className="text-center p-10">Loading...</div> : (
                    <div className="products-grid">
                        {filteredItems.map((item: any) => (
                            <div key={item.id} className="product-manage-card group" onClick={() => handleEditClick(item)}>
                                {activeTab === 'product' && (
                                    <div className="card-img-wrapper">
                                        {item.image_url ? <img src={item.image_url} className="card-img" /> : <div className="no-img"><ChefHat size={32} /></div>}
                                        <div className="card-actions">
                                            <div className="action-btn" onClick={(e) => { e.stopPropagation(); handleEditClick(item) }}><Edit size={16} /></div>
                                            <div className="action-btn text-red-500" onClick={(e) => { e.stopPropagation(); handleDelete(item.id) }}><Trash2 size={16} /></div>
                                        </div>
                                    </div>
                                )}
                                <div className="card-details">
                                    <h3 className="detail-name">{item.name}</h3>
                                    <p className="detail-price">{activeTab === 'product' ? formatRupiah(item.price) : formatRupiah(item.cost)}</p>
                                    <p className="text-xs text-slate-500">Stok: {item.stock} {item.unit}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* MODAL EDIT/ADD */}
            {isDialogOpen && (
                <div className="simple-modal-overlay" onClick={(e) => e.target === e.currentTarget && setIsDialogOpen(false)}>
                    <div className={`simple-modal-content ${isBulkMode ? 'bulk-mode' : ''}`}>
                        <div className="simple-modal-header">
                            <h2 className="simple-modal-title">{editingId ? 'Edit' : 'Tambah'} Data</h2>
                        </div>

                        <div className="modal-body space-y-4">
                            {/* --- FORM PRODUK UTAMA --- */}
                            {activeTab === 'product' && !isBulkMode && (
                                <>
                                    <div className="space-y-2">
                                        <Label>Nama & Kategori</Label>
                                        <div className="flex gap-2">
                                            <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Nama Menu" className="flex-1" />
                                            <Input value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="Kategori" className="w-1/3" />
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <div className="flex-1"><Label>Harga Jual</Label><Input type="number" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} /></div>
                                        <div className="flex-1"><Label>Stok Jadi (Opsional)</Label><Input type="number" value={formData.stock} onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })} /></div>
                                    </div>
                                    <div className="file-upload-box" onClick={() => fileInputRef.current?.click()}>
                                        <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
                                        <span className="text-xs text-blue-600">Upload Foto</span>
                                    </div>

                                    {/* --- [BARU] BAGIAN RESEP / KOMPOSISI --- */}
                                    <div className="border-t pt-4 mt-2">
                                        <Label className="flex items-center gap-2 mb-2 text-slate-700">
                                            <Scale size={16} /> Resep / Komposisi (Potong Stok Bahan)
                                        </Label>

                                        {/* Dropdown Pilih Bahan */}
                                        <div className="flex gap-2 mb-3">
                                            <select
                                                className="flex-1 p-2 border rounded text-sm bg-white"
                                                value={selectedIngredientId}
                                                onChange={(e) => setSelectedIngredientId(e.target.value)}
                                            >
                                                <option value="">-- Pilih Bahan Baku --</option>
                                                {allIngredients.map(ing => (
                                                    <option key={ing.id} value={ing.id}>{ing.name} (Stok: {ing.stock} {ing.unit})</option>
                                                ))}
                                            </select>
                                            <Button size="sm" onClick={addIngredientToRecipe} disabled={!selectedIngredientId} className="bg-slate-800 text-white">
                                                <Plus size={14} />
                                            </Button>
                                        </div>

                                        {/* List Resep */}
                                        <div className="bg-slate-50 rounded-lg p-2 max-h-[150px] overflow-y-auto space-y-2">
                                            {recipe.length === 0 && <p className="text-xs text-slate-400 text-center py-2">Belum ada komposisi</p>}
                                            {recipe.map((r, idx) => (
                                                <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded border shadow-sm">
                                                    <span className="flex-1 text-sm font-medium">{r.ingredient_name}</span>
                                                    <Input
                                                        type="number"
                                                        className="w-20 h-8 text-right text-xs"
                                                        value={r.amount}
                                                        onChange={(e) => updateRecipeAmount(idx, Number(e.target.value))}
                                                    />
                                                    <span className="text-xs text-slate-500 w-10">{r.unit}</span>
                                                    <button onClick={() => removeRecipeItem(idx)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14} /></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* --- FORM BAHAN BAKU (BULK/SINGLE) --- */}
                            {activeTab === 'ingredient' && (
                                <div className="space-y-4">
                                    {/* Input Bahan Baku Biasa (Sama seperti sebelumnya) */}
                                    {isBulkMode ? (
                                        <div className="space-y-2">
                                            {bulkIngredients.map((r, i) => (
                                                <div key={i} className="flex gap-2"><Input value={r.name} onChange={e => updateBulkRow(i, 'name', e.target.value)} placeholder="Nama" /><Input className="w-20" type="number" value={r.stock} onChange={e => updateBulkRow(i, 'stock', e.target.value)} /><button onClick={() => removeBulkRow(i)}><Trash2 /></button></div>
                                            ))}
                                            <button onClick={addBulkRow} className="text-xs text-blue-600 font-bold">+ Tambah Baris</button>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Nama Bahan" />
                                            <div className="flex gap-2">
                                                <Input type="number" value={formData.stock} onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })} placeholder="Stok" />
                                                <Input value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} placeholder="Satuan" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="simple-modal-footer">
                            <button onClick={() => setIsDialogOpen(false)} className="cancel-btn">Batal</button>
                            <button onClick={handleSave} className="add-btn">Simpan</button>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className={`custom-toast ${toast.type}`}><span>{toast.message}</span></div>}
        </div>
    );
}