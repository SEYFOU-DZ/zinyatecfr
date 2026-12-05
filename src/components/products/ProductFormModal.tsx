'use client';

import React, { useState, useEffect } from 'react';
import { X, Star, Upload, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_PRESETS, COLOR_PALETTE } from '@/lib/i18n';
import { apiFetch, Product, ProductColor } from '@/lib/api';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  defaultCategory?: string;
  onClose: () => void;
  onSaved: () => void;
}

interface SupplierOption {
  id: string;
  username: string;
  name: string;
}

export default function ProductFormModal({
  open,
  editingProduct,
  defaultCategory = 'clothing',
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const { user, t, lang } = useApp();
  const isSupplierOnly = Boolean(user?.isSupplier && !user?.isAdmin && !user?.isModerator);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [supplierId, setSupplierId] = useState('');
  const [supplierOptions, setSupplierOptions] = useState<SupplierOption[]>([]);
  const [supplierName, setSupplierName] = useState('');
  const [price, setPrice] = useState('');
  const [profitPercentage, setProfitPercentage] = useState('20');
  const [stock, setStock] = useState('10');
  const [adSpend, setAdSpend] = useState('0');
  const [sizes, setSizes] = useState<string[]>([]);
  const [customSize, setCustomSize] = useState('');
  const [colors, setColors] = useState<ProductColor[]>([]);
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#3B82F6');

  // Images: existing + newly selected files
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [removedPublicIds, setRemovedPublicIds] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<Product['images']>([]);
  const [mainImageIndex, setMainImageIndex] = useState(0);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNewFiles([]);
    setNewPreviews([]);
    setRemovedPublicIds([]);

    if (!isSupplierOnly) {
      apiFetch<{ success: boolean; suppliers: SupplierOption[] }>('/suppliers/options')
        .then((res) => setSupplierOptions(res.suppliers || []))
        .catch(() => {});
    }

    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description || '');
      setCategory(editingProduct.category);
      setSupplierId(editingProduct.supplier?._id || '');
      setSupplierName(editingProduct.supplierName || '');
      setPrice(String(editingProduct.price));
      setProfitPercentage(String(editingProduct.profitPercentage ?? 0));
      setStock(String(editingProduct.stock ?? 0));
      setAdSpend(String(editingProduct.adSpend ?? 0));
      setSizes(editingProduct.sizes || []);
      setColors(editingProduct.colors || []);
      setExistingImages(editingProduct.images || []);
      const mainIdx = editingProduct.images?.findIndex((i) => i.isMain) ?? 0;
      setMainImageIndex(mainIdx >= 0 ? mainIdx : 0);
    } else {
      const cat = defaultCategory === 'all' ? 'clothing' : defaultCategory;
      setName('');
      setDescription('');
      setCategory(cat);
      setSupplierId('');
      setSupplierName('');
      setPrice('');
      setProfitPercentage('20');
      setStock('10');
      setAdSpend('0');
      setSizes([]);
      setColors([]);
      setExistingImages([]);
      setMainImageIndex(0);
    }
  }, [open, editingProduct, defaultCategory, isSupplierOnly]);

  if (!open) return null;

  const presetSizes = CATEGORY_PRESETS[category] || CATEGORY_PRESETS.other;

  const toggleSize = (s: string) => {
    setSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const addCustomSize = () => {
    const val = customSize.trim();
    if (!val) return;
    if (!sizes.includes(val)) setSizes((prev) => [...prev, val]);
    setCustomSize('');
  };

  const toggleColor = (cName: string, hex: string) => {
    setColors((prev) => {
      const exists = prev.some((c) => c.name.toLowerCase() === cName.toLowerCase());
      if (exists) return prev.filter((c) => c.name.toLowerCase() !== cName.toLowerCase());
      return [...prev, { name: cName, hex }];
    });
  };

  const addCustomColor = () => {
    const val = customColorName.trim();
    if (!val) return;
    if (!colors.some((c) => c.name.toLowerCase() === val.toLowerCase())) {
      setColors((prev) => [...prev, { name: val, hex: customColorHex }]);
    }
    setCustomColorName('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setNewFiles((prev) => [...prev, ...files]);
    const urls = files.map((f) => URL.createObjectURL(f));
    setNewPreviews((prev) => [...prev, ...urls]);
  };

  const removeExistingImage = (idx: number) => {
    const target = existingImages[idx];
    if (target?.publicId) {
      setRemovedPublicIds((prev) => [...prev, target.publicId]);
    }
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
    setMainImageIndex(0);
  };

  const removeNewImage = (idx: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
    setMainImageIndex(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('price', price);
      formData.append('stock', stock || '0');
      if (!isSupplierOnly) {
        formData.append('supplierId', supplierId);
        formData.append('supplierName', supplierName.trim());
        formData.append('profitPercentage', profitPercentage);
        if (!editingProduct) {
          formData.append('adSpend', adSpend || '0');
        }
      }
      formData.append('sizes', JSON.stringify(sizes));
      formData.append('colors', JSON.stringify(colors));
      formData.append('mainImageIndex', String(mainImageIndex));
      if (removedPublicIds.length > 0) {
        formData.append('removedPublicIds', JSON.stringify(removedPublicIds));
      }
      newFiles.forEach((f) => formData.append('images', f));

      if (editingProduct) {
        await apiFetch(`/products/${editingProduct._id}`, {
          method: 'PUT',
          body: formData,
        });
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: formData,
        });
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const allPreviewImages = [
    ...existingImages.map((img, i) => ({ type: 'existing' as const, url: img.url, idx: i })),
    ...newPreviews.map((url, i) => ({ type: 'new' as const, url, idx: i })),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92vh] rounded-lg border border-[#252A3B] bg-[#151822] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#1E2230] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F3F4F6]">
            {editingProduct ? t.products.editProduct : t.products.addProduct}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.name} *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.category} *</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (!editingProduct) setSizes([]);
                }}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              >
                {Object.keys(CATEGORY_PRESETS).map((key) => (
                  <option key={key} value={key}>
                    {(t.categories as Record<string, string>)[key] || key}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.description}</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-[#252A3B] bg-[#0E1017] p-2.5 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.price} *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>

            {!isSupplierOnly && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.profitPct} *</label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  step="0.5"
                  value={profitPercentage}
                  onChange={(e) => setProfitPercentage(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-indigo-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.stock}</label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
              />
            </div>

            {!isSupplierOnly && !editingProduct && (
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.adSpend}</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={adSpend}
                  onChange={(e) => setAdSpend(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs font-num text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
          </div>

          {!isSupplierOnly && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.suppliers.selectSupplier}</label>
                <select
                  value={supplierId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSupplierId(id);
                    const found = supplierOptions.find((s) => s.id === id);
                    if (found) setSupplierName(found.name);
                  }}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                >
                  <option value="">{t.suppliers.noSupplierSelected}</option>
                  {supplierOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (@{s.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.supplier}</label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full h-9 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.sizes}</label>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(new Set([...presetSizes, ...sizes])).map((s) => {
                const active = sizes.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSize(s)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-500/15 border-indigo-500/50 text-indigo-300'
                        : 'bg-[#0E1017] border-[#252A3B] text-[#9CA3AF] hover:text-[#F3F4F6]'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSize();
                  }
                }}
                placeholder={t.products.customSizePlaceholder}
                className="flex-1 h-8 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={addCustomSize}
                className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.colors}</label>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PALETTE.map((c) => {
                const cName = c.name[lang];
                const active = colors.some((x) => x.name.toLowerCase() === cName.toLowerCase());
                return (
                  <button
                    key={c.hex + cName}
                    type="button"
                    onClick={() => toggleColor(cName, c.hex)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1C202E] border-indigo-500/60 text-[#F3F4F6]'
                        : 'bg-[#0E1017] border-[#252A3B] text-[#9CA3AF] hover:text-[#F3F4F6]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    {cName}
                  </button>
                );
              })}
              {colors
                .filter((c) => !COLOR_PALETTE.some((p) => p.name[lang].toLowerCase() === c.name.toLowerCase()))
                .map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => toggleColor(c.name, c.hex)}
                    className="px-2.5 py-1 rounded text-xs font-medium border bg-[#1C202E] border-indigo-500/60 text-[#F3F4F6] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
            </div>
            <div className="flex gap-2">
              <input
                type="color"
                value={customColorHex}
                onChange={(e) => setCustomColorHex(e.target.value)}
                className="w-8 h-8 rounded border border-[#252A3B] bg-[#0E1017] p-0.5 cursor-pointer"
              />
              <input
                type="text"
                value={customColorName}
                onChange={(e) => setCustomColorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomColor();
                  }
                }}
                placeholder={t.products.customColorPlaceholder}
                className="flex-1 h-8 rounded-md border border-[#252A3B] bg-[#0E1017] px-3 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={addCustomColor}
                className="h-8 px-3 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs text-[#F3F4F6] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-[#9CA3AF]">{t.products.images}</label>
            <label className="flex items-center justify-center gap-2 h-16 rounded-md border border-dashed border-[#2A3044] bg-[#0E1017] hover:border-indigo-500/50 cursor-pointer transition-colors px-4">
              <Upload className="w-4 h-4 text-[#9CA3AF]" />
              <span className="text-xs text-[#9CA3AF]">{t.products.uploadHint}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {allPreviewImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                {allPreviewImages.map((img, globalIdx) => {
                  const isMain = globalIdx === mainImageIndex;
                  return (
                    <div
                      key={`${img.type}-${img.idx}`}
                      className={`relative aspect-square rounded-md overflow-hidden border ${
                        isMain ? 'border-indigo-500' : 'border-[#252A3B]'
                      } bg-[#0E1017] group`}
                    >
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                      <div className="absolute inset-x-0 top-0 p-1 flex items-center justify-between bg-black/60">
                        <button
                          type="button"
                          onClick={() => setMainImageIndex(globalIdx)}
                          title={t.products.setMain}
                          className={`p-1 rounded cursor-pointer ${
                            isMain ? 'text-amber-400' : 'text-white/70 hover:text-white'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isMain ? 'fill-amber-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            img.type === 'existing'
                              ? removeExistingImage(img.idx)
                              : removeNewImage(img.idx)
                          }
                          className="p-1 rounded text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {isMain && (
                        <span className="absolute bottom-1 start-1 px-1.5 py-0.5 rounded bg-indigo-600/90 text-[10px] font-medium text-white">
                          {t.products.mainImage}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#1E2230] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border border-[#252A3B] bg-[#1C202E] hover:bg-[#23283A] text-xs font-medium text-[#9CA3AF] cursor-pointer"
            >
              {t.products.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? t.products.saving : t.products.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
