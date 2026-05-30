import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Trash2, ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChargesSection = ({ expenses, categories, month, year, onChanged }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");

  const charges = expenses.filter(e => e.type === "need");
  const totalCharges = charges.reduce((sum, e) => sum + e.amount, 0);

  const handleAdd = async () => {
    if (!name.trim() || !amount || !categoryId) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    const category = categories.find(c => c.id === categoryId);
    try {
      await axios.post(`${API}/expenses`, {
        name,
        category_id: categoryId,
        category_name: category?.name,
        amount: parseFloat(amount),
        type: "need",
        month,
        year
      });
      toast.success("Charge ajoutée");
      setName("");
      setAmount("");
      setCategoryId("");
      setDialogOpen(false);
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/expenses/${id}`);
      toast.success("Charge supprimée");
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Veuillez entrer un nom");
      return;
    }
    try {
      await axios.post(`${API}/categories`, {
        name: newCategoryName,
        type: "need"
      });
      toast.success("Catégorie ajoutée");
      setNewCategoryName("");
      setCategoryDialogOpen(false);
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await axios.delete(`${API}/categories/${catId}`);
      toast.success("Catégorie supprimée");
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const customCategories = categories.filter(c =>
    !['loyer', 'assurance', 'courses', 'abonnements'].includes(c.id)
  );

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="charges-section"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" style={{ color: '#D97757' }} />
          <div>
            <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
              Charges (Besoins)
            </div>
            <div className="mono-font text-2xl font-medium mt-1" style={{ color: '#D97757' }} data-testid="total-charges-value">
              {totalCharges.toFixed(2)} €
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="manage-categories-btn"
                size="sm"
                variant="outline"
                style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A', borderColor: '#E5E0D8' }}
              >
                Catégories
              </Button>
            </DialogTrigger>
            <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
              <DialogHeader>
                <DialogTitle style={{ color: '#2A2A2A' }}>Gérer les catégories</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
                    Catégories par défaut
                  </div>
                  {categories.filter(c => ['loyer', 'assurance', 'courses', 'abonnements'].includes(c.id)).map((cat) => (
                    <div key={cat.id} className="p-2 rounded text-sm" style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}>
                      {cat.name}
                    </div>
                  ))}
                  {customCategories.length > 0 && (
                    <>
                      <div className="text-xs uppercase tracking-wider font-medium mt-4" style={{ color: '#6B6A65' }}>
                        Catégories personnalisées
                      </div>
                      {customCategories.map((cat) => (
                        <div key={cat.id} className="flex items-center justify-between p-2 rounded" style={{ backgroundColor: '#F2EFE9' }}>
                          <span className="text-sm" style={{ color: '#2A2A2A' }}>{cat.name}</span>
                          <Button
                            data-testid={`delete-category-${cat.id}`}
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteCategory(cat.id)}
                            style={{ color: '#B91C1C' }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
                <div className="pt-4 border-t" style={{ borderColor: '#E5E0D8' }}>
                  <Label htmlFor="new-category-name" style={{ color: '#2A2A2A' }}>Nouvelle catégorie</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="new-category-name"
                      data-testid="new-category-name-input"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Ex: Transport"
                      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                    />
                    <Button
                      data-testid="add-category-btn"
                      onClick={handleAddCategory}
                      style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                    >
                      Ajouter
                    </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="add-charge-btn"
                size="sm"
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              >
                <Plus className="h-4 w-4 mr-1" /> Ajouter
              </Button>
            </DialogTrigger>
            <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
              <DialogHeader>
                <DialogTitle style={{ color: '#2A2A2A' }}>Ajouter une charge</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="charge-name" style={{ color: '#2A2A2A' }}>Nom de la charge</Label>
                  <Input
                    id="charge-name"
                    data-testid="charge-name-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Loyer studio Paris"
                    style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                  />
                </div>
                <div>
                  <Label htmlFor="charge-category" style={{ color: '#2A2A2A' }}>Catégorie</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger
                      id="charge-category"
                      data-testid="charge-category-select"
                      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                    >
                      <SelectValue placeholder="Sélectionnez une catégorie" />
                    </SelectTrigger>
                    <SelectContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="charge-amount" style={{ color: '#2A2A2A' }}>Montant (€)</Label>
                  <Input
                    id="charge-amount"
                    data-testid="charge-amount-input"
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                  />
                </div>
                <Button
                  data-testid="save-charge-btn"
                  onClick={handleAdd}
                  style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                  className="w-full"
                >
                  Enregistrer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {charges.length === 0 ? (
          <div className="text-center py-6 text-sm" style={{ color: '#6B6A65' }}>
            Aucune charge enregistrée pour ce mois.
          </div>
        ) : (
          charges.map((expense) => (
            <div
              key={expense.id}
              className="flex items-center justify-between p-3 rounded-lg"
              style={{ backgroundColor: '#F2EFE9' }}
              data-testid={`charge-${expense.id}`}
            >
              <div className="flex-1">
                <div style={{ color: '#2A2A2A', fontWeight: 500 }}>{expense.name}</div>
                <div className="text-xs" style={{ color: '#6B6A65' }}>
                  {expense.category_name}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="mono-font font-medium" style={{ color: '#D97757' }}>
                  {expense.amount.toFixed(2)} €
                </div>
                <Button
                  data-testid={`delete-charge-${expense.id}`}
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(expense.id)}
                  style={{ color: '#B91C1C' }}
                  className="hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChargesSection;
