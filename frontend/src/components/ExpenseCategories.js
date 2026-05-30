import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ExpenseCategories = ({ categories, month, year, onExpenseAdded, onCategoriesChanged }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addExpenseDialogOpen, setAddExpenseDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [expenseAmount, setExpenseAmount] = useState("");

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Veuillez entrer un nom de catégorie");
      return;
    }

    try {
      await axios.post(`${API}/categories`, {
        name: newCategoryName,
        type: "need"
      });
      toast.success("Catégorie ajoutée");
      setNewCategoryName("");
      setDialogOpen(false);
      onCategoriesChanged();
    } catch (error) {
      console.error("Erreur lors de l'ajout:", error);
      toast.error("Erreur lors de l'ajout de la catégorie");
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    try {
      await axios.delete(`${API}/categories/${categoryId}`);
      toast.success("Catégorie supprimée");
      onCategoriesChanged();
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleAddExpense = async () => {
    if (!selectedCategory || !expenseAmount) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    try {
      await axios.post(`${API}/expenses`, {
        category_id: selectedCategory.id,
        category_name: selectedCategory.name,
        amount: parseFloat(expenseAmount),
        type: selectedCategory.type,
        month,
        year
      });
      toast.success("Dépense ajoutée");
      setExpenseAmount("");
      setSelectedCategory(null);
      setAddExpenseDialogOpen(false);
      onExpenseAdded();
    } catch (error) {
      console.error("Erreur lors de l'ajout:", error);
      toast.error("Erreur lors de l'ajout de la dépense");
    }
  };

  const defaultCategories = categories.filter(c => 
    ['loyer', 'assurance', 'courses', 'abonnements'].includes(c.id)
  );
  const customCategories = categories.filter(c => 
    !['loyer', 'assurance', 'courses', 'abonnements'].includes(c.id)
  );

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="expense-categories"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
          Catégories de Charges
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-category-btn"
              size="sm"
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#2A2A2A' }}>Ajouter une catégorie</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="category-name" style={{ color: '#2A2A2A' }}>Nom de la catégorie</Label>
                <Input
                  id="category-name"
                  data-testid="category-name-input"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ex: Transport"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <Button
                data-testid="save-category-btn"
                onClick={handleAddCategory}
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                className="w-full"
              >
                Ajouter
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {defaultCategories.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between p-3 rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
            style={{ backgroundColor: '#F2EFE9' }}
            onClick={() => {
              setSelectedCategory(category);
              setAddExpenseDialogOpen(true);
            }}
            data-testid={`category-${category.id}`}
          >
            <span style={{ color: '#2A2A2A' }}>{category.name}</span>
            <Plus className="h-4 w-4" style={{ color: '#2C5E4E' }} />
          </div>
        ))}

        {customCategories.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between p-3 rounded-lg"
            style={{ backgroundColor: '#F2EFE9' }}
            data-testid={`category-custom-${category.id}`}
          >
            <span
              className="flex-1 cursor-pointer"
              style={{ color: '#2A2A2A' }}
              onClick={() => {
                setSelectedCategory(category);
                setAddExpenseDialogOpen(true);
              }}
            >
              {category.name}
            </span>
            <Button
              data-testid={`delete-category-${category.id}`}
              size="sm"
              variant="ghost"
              onClick={() => handleDeleteCategory(category.id)}
              style={{ color: '#B91C1C' }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      {/* Add Expense Dialog */}
      <Dialog open={addExpenseDialogOpen} onOpenChange={setAddExpenseDialogOpen}>
        <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#2A2A2A' }}>
              Ajouter une dépense - {selectedCategory?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="expense-amount" style={{ color: '#2A2A2A' }}>Montant (€)</Label>
              <Input
                id="expense-amount"
                data-testid="expense-amount-input"
                type="number"
                step="0.01"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="0.00"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
              />
            </div>
            <Button
              data-testid="save-expense-btn"
              onClick={handleAddExpense}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              className="w-full"
            >
              Ajouter la dépense
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExpenseCategories;
