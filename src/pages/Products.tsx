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
import { ProductService } from '@/services/ProductService';
import { ProductSchema } from '@/lib/validation';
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

    const [showAddMenu, setShowAddMenu] = useState(false); // State drop-down

    // --- HANDLERS UTAMA ---
    const handleAddClick = () => {
        // Default behavior for Product tab
        if (activeTab === 'product') {
            setEditingId(null);
            setImageFile(null);
            setRecipe([]);
            setFormData({ name: '', category: '', price: 0, cost: 0, stock: 0, min_stock: 0, unit: 'pcs', image_url: '' });
            setIsDialogOpen(true);
        } else {
            // For Ingredient, toggle menu
            setShowAddMenu(!showAddMenu);
        }
    };

    // Handler for Manual Add (Ingredient)
    const handleManualAddIngredient = () => {
        setEditingId(null);
        setBulkIngredients([{ name: '', stock: 0, min_stock: 0, cost: 0, unit: 'kg' }]); // Reset default
        setIsDialogOpen(true);
        setShowAddMenu(false);
    };

    // Handler for triggering Scan
    const handleTriggerScan = () => {
        receiptInputRef.current?.click();
        setShowAddMenu(false);
    };

    const handleEditClick = async (item: any) => {
        setEditingId(item.id);
        setImageFile(null);
        setRecipe([]);

        setFormData({
            name: item.name, category: item.category, price: item.price || 0, cost: item.cost || 0,
            stock: item.stock, min_stock: item.min_stock, unit: item.unit || 'pcs', image_url: item.image_url || ''
        });

        if (activeTab === 'product') {
            await fetchRecipe(item.id);
        }

        setIsDialogOpen(true);
    };

    const addIngredientToRecipe = () => {
        if (!selectedIngredientId) return;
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
                amount: 1
            }]);
            setSelectedIngredientId("");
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

    const handleSave = async () => {
        try {
            // A. BULK INGREDIENT INSERT
            if (activeTab === 'ingredient' && !editingId) {
                const payload = bulkIngredients.map(item => ({
                    name: item.name,
                    category: 'Bahan',
                    stock: Number(item.stock),
                    min_stock: Number(item.min_stock),
                    cost: Number(item.cost),
                    unit: item.unit,
                    price: 0, // Default for ingredient
                    type: 'ingredient' as const
                }));
                await ProductService.bulkCreateIngredients(payload);
                showToast("Berhasil!", 'success'); fetchData(); setIsDialogOpen(false); return;
            }

            // B. IMAGE UPLOAD
            // Note: We validate BEFORE upload to save bandwidth, but since we need image URL for schema (optional), 
            // we can stick to checking non-image fields first.

            // Validation
            if (activeTab === 'product') {
                const valResult = ProductSchema.safeParse({
                    name: formData.name,
                    category: formData.category,
                    price: Number(formData.price),
                    stock: Number(formData.stock),
                    min_stock: Number(formData.min_stock),
                    type: 'product'
                });
                if (!valResult.success) {
                    // Safe access to Zod error
                    const zodError = valResult.error;
                    const firstMessage = zodError.errors?.[0]?.message || zodError.issues?.[0]?.message || 'Input tidak valid';
                    showToast(firstMessage, 'error');
                    return;
                }
            } else if (activeTab === 'ingredient' && editingId) {
                // Ingredient Single Edit Validation
                if (!formData.name) { showToast("Nama wajib diisi", 'error'); return; }
                if (Number(formData.stock) < 0) { showToast("Stok tidak boleh negatif", 'error'); return; }
            }

            let finalImageUrl = formData.image_url;
            if (imageFile) {
                const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`;
                const { error: upErr } = await supabase.storage.from('product-images').upload(fileName, imageFile);
                if (!upErr) {
                    const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
                    finalImageUrl = data.publicUrl;
                }
            }

            let productId = editingId;
            const payload: any = activeTab === 'product'
                ? { name: formData.name, category: formData.category || 'Makanan', price: Number(formData.price), stock: Number(formData.stock), min_stock: Number(formData.min_stock), image_url: finalImageUrl }
                : { name: formData.name, category: 'Bahan', cost: Number(formData.cost), stock: Number(formData.stock), min_stock: Number(formData.min_stock), unit: formData.unit };

            // Generate SKU for new products
            if (!editingId && activeTab === 'product') payload.sku = `SKU-${Date.now()}`;

            // C. SAVE (CREATE / UPDATE)
            if (editingId) {
                await ProductService.updateProduct(editingId, payload);
            } else {
                const result = await ProductService.createProduct(payload);
                if (activeTab === 'product') productId = result.id;
            }

            // D. SAVE RECIPE (If Product)
            if (activeTab === 'product' && productId) {
                // Determine if we need to update recipes. For simplicity, we can do it here or move to service.
                // Since recipe logic is tied to product_recipes table which wasn't fully in ProductService yet, let's keep it here or add to service.
                // Refactoring: Kept here for now to minimize risk securely, but using Supabase directly as ProductService didn't cover recipes yet.
                await supabase.from('product_recipes').delete().eq('product_id', productId);
                if (recipe.length > 0) {
                    const recipePayload = recipe.map(r => ({
                        product_id: productId,
                        ingredient_id: r.ingredient_id,
                        amount: r.amount
                    }));
                    await supabase.from('product_recipes').insert(recipePayload);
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

    const handleFileSelect = (e: any) => { if (e.target.files?.[0]) setImageFile(e.target.files[0]); };
    const handleDelete = async (id: string) => {
        if (!confirm("Hapus?")) return;
        try {
            await ProductService.deleteProduct(id);
            fetchData();
        } catch (error: any) {
            showToast("Gagal menghapus: " + error.message, 'error');
        }
    };
    const addBulkRow = () => setBulkIngredients([...bulkIngredients, { name: '', stock: 0, min_stock: 0, cost: 0, unit: 'kg' }]);
    const removeBulkRow = (i: number) => setBulkIngredients(bulkIngredients.filter((_, idx) => idx !== i));
    const updateBulkRow = (i: number, f: string, v: any) => { const n = [...bulkIngredients]; (n[i] as any)[f] = v; setBulkIngredients(n); };

    const handleReceiptScan = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsScanning(true);
        try {
            const data = await extractReceiptData(file);

            if (data.Items && Array.isArray(data.Items)) {
                const newIngredients = data.Items.map((item: any) => ({
                    name: item.name || 'Unknown',
                    category: 'Bahan',
                    stock: Number(item.qty) || 0,
                    min_stock: 5,
                    cost: Number(item.price) || 0,
                    unit: item.unit || 'pcs'
                }));

                setBulkIngredients(newIngredients);
                setEditingId(null);
                setFormData({ ...formData, name: '' });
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
        <div className="products-container" onClick={() => showAddMenu && setShowAddMenu(false)}>
            {/* HEADER & TABS */}
            <header className="products-header">
                <div className="header-title-wrapper">
                    <div className="header-icon-box">{activeTab === 'product' ? <ChefHat size={24} /> : <Box size={24} />}</div>
                    <div><h1 className="header-title">Manajemen Stok</h1></div>
                </div>

                {/* ACTION BUTTON (Split or Single) */}
                <div className="relative">
                    {activeTab === 'ingredient' ? (
                        <>
                            <button
                                onClick={(e) => { e.stopPropagation(); setShowAddMenu(!showAddMenu); }}
                                className="add-btn"
                            >
                                <Plus size={18} /> Tambah
                            </button>

                            {/* DROPDOWN MENU */}
                            {showAddMenu && (
                                <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                                    <button
                                        onClick={handleManualAddIngredient}
                                        className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-2"
                                    >
                                        <Edit size={16} className="text-blue-500" /> Input Manual
                                    </button>
                                    <button
                                        onClick={handleTriggerScan}
                                        disabled={isScanning}
                                        className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-2 border-t border-slate-50"
                                    >
                                        {isScanning ? <Loader2 size={16} className="animate-spin text-emerald-500" /> : <ScanLine size={16} className="text-emerald-500" />}
                                        Scan Nota AI
                                    </button>
                                </div>
                            )}

                            {/* Hidden Input for Scan */}
                            <input
                                type="file"
                                accept="image/*"
                                ref={receiptInputRef}
                                className="hidden"
                                onChange={handleReceiptScan}
                            />
                        </>
                    ) : (
                        <button onClick={handleAddClick} className="add-btn"><Plus size={18} /> Tambah</button>
                    )}
                </div>
            </header>

            <div className="products-content">
                {/* ... (Tabs & Search remain same) ... */}
                <div className="tabs-container">
                    <button onClick={() => setActiveTab('product')} className={`tab-btn ${activeTab === 'product' ? 'active' : ''}`}>Menu Jual</button>
                    <button onClick={() => setActiveTab('ingredient')} className={`tab-btn ${activeTab === 'ingredient' ? 'active' : ''}`}>Bahan Baku</button>
                </div>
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
                            {/* ... (Product Form remains same) ... */}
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

                            {/* --- FORM BAHAN BAKU (BULK) with STICKY HEADER --- */}
                            {activeTab === 'ingredient' && (
                                <div className="space-y-4">
                                    {isBulkMode ? (
                                        <div className="space-y-2">
                                            {/* STICKY HEADER */}
                                            <div className="grid grid-cols-12 gap-2 sticky top-0 bg-white z-10 py-2 border-b font-semibold text-xs text-slate-600">
                                                <div className="col-span-4">Nama Item</div>
                                                <div className="col-span-2 text-center">Stok</div>
                                                <div className="col-span-2 text-center">Satuan</div>
                                                <div className="col-span-3">Harga Beli</div>
                                                <div className="col-span-1"></div>
                                            </div>

                                            {/* ROWS */}
                                            {bulkIngredients.map((r, i) => (
                                                <div key={i} className="grid grid-cols-12 gap-2 items-center animate-in slide-in-from-left-2 duration-200">
                                                    <div className="col-span-4">
                                                        <Input
                                                            value={r.name}
                                                            onChange={e => updateBulkRow(i, 'name', e.target.value)}
                                                            placeholder="Nama"
                                                            className="h-9 text-sm"
                                                        />
                                                    </div>
                                                    <div className="col-span-2">
                                                        <Input
                                                            type="number"
                                                            value={r.stock}
                                                            onChange={e => updateBulkRow(i, 'stock', e.target.value)}
                                                            className="h-9 text-sm text-center"
                                                        />
                                                    </div>
                                                    <div className="col-span-2">
                                                        <select
                                                            value={r.unit}
                                                            onChange={e => updateBulkRow(i, 'unit', e.target.value)}
                                                            className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm"
                                                        >
                                                            <option value="kg">kg</option>
                                                            <option value="gr">gr</option>
                                                            <option value="pcs">pcs</option>
                                                            <option value="liter">liter</option>
                                                            <option value="pack">pack</option>
                                                            <option value="btl">btl</option>
                                                        </select>
                                                    </div>
                                                    <div className="col-span-3 relative">
                                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">Rp</span>
                                                        <Input
                                                            type="number"
                                                            value={r.cost}
                                                            onChange={e => updateBulkRow(i, 'cost', e.target.value)}
                                                            className="h-9 text-sm pl-6"
                                                        />
                                                    </div>
                                                    <div className="col-span-1 flex justify-center">
                                                        <button onClick={() => removeBulkRow(i)} className="text-slate-400 hover:text-red-500 transition-colors">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}

                                            <button onClick={addBulkRow} className="w-full py-2 mt-4 border-2 border-dashed border-slate-200 rounded-lg text-slate-500 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-all text-sm font-medium">
                                                + Tambah Baris Baru
                                            </button>
                                        </div>
                                    ) : (
                                        // SINGLE EDIT MODE (INGREDIENT)
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label>Nama Bahan</Label>
                                                <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Contoh: Tepung Terigu" />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label>Stok Saat Ini</Label>
                                                    <Input type="number" value={formData.stock} onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Satuan</Label>
                                                    <select
                                                        value={formData.unit}
                                                        onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3"
                                                    >
                                                        <option value="kg">kg</option>
                                                        <option value="gr">gr</option>
                                                        <option value="pcs">pcs</option>
                                                        <option value="liter">liter</option>
                                                        <option value="pack">pack</option>
                                                        <option value="btl">btl</option>
                                                    </select>
                                                </div>
                                                <div className="space-y-2 col-span-2">
                                                    <Label>Harga Beli (Per Satuan)</Label>
                                                    <div className="relative">
                                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">Rp</span>
                                                        <Input type="number" className="pl-8" value={formData.cost} onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="simple-modal-footer">
                            <button onClick={() => setIsDialogOpen(false)} className="cancel-btn">Batal</button>
                            <button onClick={handleSave} className="add-btn">
                                <Plus size={16} />
                                Simpan Data
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className={`custom-toast ${toast.type}`}><span>{toast.message}</span></div>}
        </div>
    );
}